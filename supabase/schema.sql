-- ============================================================================
-- BOSKING LUXURY PERFUMES - SUPABASE POSTGRESQL SCHEMA
-- Run this entire file in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (automatically created on Google Login or Email 6-Digit OTP)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  default_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email, 'User'), '@', 1))
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper function to check admin role
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 2. PRODUCTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  subtitle text not null,
  category text not null,
  concentration text not null default 'Eau de Parfum',
  description text not null,
  top_notes text[] not null default '{}',
  heart_notes text[] not null default '{}',
  base_notes text[] not null default '{}',
  longevity text not null default '8–10 Hours',
  occasion text not null default 'Evening & Signature',
  image_url text not null,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. PRODUCT VARIANTS (sizes, prices, live stock)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size_ml text not null,
  sku text unique not null,
  price_inr integer not null,
  compare_at_inr integer,
  stock integer not null default 50,
  created_at timestamptz not null default now()
);

-- 4. ORDERS (phone collected ONLY at checkout)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text not null,
  customer_name text not null,
  customer_phone text not null,
  shipping_address jsonb not null,
  payment_method text not null check (payment_method in ('razorpay', 'cashfree', 'cod')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'cod_pending')),
  payment_gateway_order_id text,
  payment_gateway_payment_id text,
  subtotal_inr integer not null,
  shipping_inr integer not null default 0,
  total_inr integer not null,
  tracking_status text not null default 'placed' check (
    tracking_status in ('placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  courier_name text,
  tracking_number text,
  tracking_url text,
  estimated_delivery text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. ORDER ITEMS
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size_ml text not null,
  quantity integer not null check (quantity > 0),
  unit_price_inr integer not null
);

-- 6. ORDER TRACKING EVENTS
create table if not exists public.order_tracking_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  title text not null,
  description text not null,
  location text,
  created_at timestamptz not null default now()
);

-- 7. PRODUCT BATCH AUTHENTICITY TRACKING
create table if not exists public.product_batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text unique not null,
  product_name text not null,
  size_ml text not null,
  manufactured_date date not null,
  expiry_date date not null,
  origin text not null default 'India',
  is_authentic boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_tracking_events enable row level security;
alter table public.product_batches enable row level security;

-- Profiles
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- Products & Variants (publicly readable)
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using (is_active = true or public.is_admin());

drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products" on public.products
  for all using (public.is_admin());

drop policy if exists "Public read variants" on public.product_variants;
create policy "Public read variants" on public.product_variants
  for select using (true);

drop policy if exists "Admin manage variants" on public.product_variants;
create policy "Admin manage variants" on public.product_variants
  for all using (public.is_admin());

-- Orders (users see own orders, admins see all; server service role creates orders)
drop policy if exists "Users read own orders" on public.orders;
create policy "Users read own orders" on public.orders
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admin manage orders" on public.orders;
create policy "Admin manage orders" on public.orders
  for all using (public.is_admin());

drop policy if exists "Users read own order items" on public.order_items;
create policy "Users read own order items" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "Admin manage order items" on public.order_items;
create policy "Admin manage order items" on public.order_items
  for all using (public.is_admin());

drop policy if exists "Users read own tracking events" on public.order_tracking_events;
create policy "Users read own tracking events" on public.order_tracking_events
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "Admin manage tracking events" on public.order_tracking_events;
create policy "Admin manage tracking events" on public.order_tracking_events
  for all using (public.is_admin());

-- Product batches (public read for authenticity verification)
drop policy if exists "Public read batches" on public.product_batches;
create policy "Public read batches" on public.product_batches
  for select using (true);

drop policy if exists "Admin manage batches" on public.product_batches;
create policy "Admin manage batches" on public.product_batches
  for all using (public.is_admin());

-- ============================================================================
-- SEED DATA FOR BOSKING PERFUMES
-- ============================================================================

insert into public.products (slug, name, subtitle, category, concentration, description, top_notes, heart_notes, base_notes, longevity, occasion, image_url, is_featured)
values
  (
    'bosking-sniper',
    'Bosking Sniper',
    'Pour Homme · Smoked Cedar & Gunpowder Spice',
    'Oud & Woody',
    'Eau de Parfum (25% Oil)',
    'Precision-crafted for bold presence. Opening with crisp black cardamom and bergamot before locking onto smoked cedarwood, vetiver, and dark leather-amber.',
    array['Black Cardamom', 'Calabrian Bergamot', 'Pink Pepper'],
    array['Smoked Cedar', 'Clary Sage', 'Lavender'],
    array['Dark Vetiver', 'Leather Amber', 'Oud Wood'],
    '10–12 Hours',
    'Signature, Evening & Nightlife',
    '/perfumes/bosking-sniper.jpg',
    true
  ),
  (
    'bosking-royal-oud',
    'Bosking Royal Oud',
    'Smoked Agarwood & Saffron Reserve',
    'Oud & Woody',
    'Extrait de Parfum (30% Oil)',
    'A commanding signature blending warm Kashmiri saffron with aged Assam agarwood and velvety amber resin. Crafted for unforgettable evenings.',
    array['Kashmiri Saffron', 'Black Pepper', 'Bergamot'],
    array['Aged Agarwood', 'Damask Rose', 'Incense'],
    array['Ambergris', 'Sandalwood', 'Dark Musk'],
    '10–12 Hours',
    'Evening, Weddings & Signature',
    '/perfumes/royal-oud.svg',
    true
  ),
  (
    'bosking-noir-bergamot',
    'Bosking Noir Bergamot',
    'Crisp Calabrian Citrus & Cedar',
    'Fresh & Citrus',
    'Eau de Parfum (22% Oil)',
    'Sparkling sun-ripened bergamot balanced against crushed juniper berries, smoked vetiver, and clean white cedar. Effortless daytime luxury.',
    array['Calabrian Bergamot', 'Grapefruit Zest', 'Pink Pepper'],
    array['Juniper Berry', 'Clary Sage', 'Cardamom'],
    array['Haitian Vetiver', 'White Cedar', 'Ambroxan'],
    '8–10 Hours',
    'Office, Daywear & All-Season',
    '/perfumes/noir-bergamot.svg',
    true
  ),
  (
    'bosking-velvet-rose',
    'Bosking Velvet Rose',
    'Crimson Rose & Spiced Praline',
    'Floral & Amber',
    'Eau de Parfum (25% Oil)',
    'An opulent modern floral anchored by velvety Turkish rose petals, warm nutmeg, and dark Madagascar vanilla.',
    array['Lychee', 'Mandarin', 'Nutmeg'],
    array['Turkish Rose', 'Peony', 'Roasted Praline'],
    array['Madagascar Vanilla', 'Cashmere Wood', 'Patchouli'],
    '9–11 Hours',
    'Date Night & Celebrations',
    '/perfumes/velvet-rose.svg',
    true
  ),
  (
    'bosking-saffron-mist',
    'Bosking Saffron Mist',
    'Golden Amber & White Suede',
    'Floral & Amber',
    'Extrait de Parfum (28% Oil)',
    'Luminous spun saffron draped over creamy white suede, jasmine sambac, and warm tonka bean. Intimate yet magnetic.',
    array['Saffron Thread', 'Bitter Almond', 'Pear'],
    array['Jasmine Sambac', 'White Suede', 'Orris'],
    array['Tonka Bean', 'Golden Amber', 'Cedarwood'],
    '10–12 Hours',
    'Signature & Gifting',
    '/perfumes/saffron-mist.svg',
    false
  ),
  (
    'bosking-discovery-set',
    'Bosking Discovery Vault',
    '4 × 5ml Travel Vial Collection',
    'Discovery Set',
    '4 Signature Fragrances',
    'Experience all four signature Bosking creations before choosing your full bottle. Includes a ₹499 redeemable voucher on your next 100ml order.',
    array['Royal Oud (5ml)', 'Noir Bergamot (5ml)'],
    array['Velvet Rose (5ml)', 'Saffron Mist (5ml)'],
    array['Includes ₹499 Bottle Voucher'],
    '60+ Sprays Total',
    'First-Time Buyers & Gifting',
    '/perfumes/discovery-set.svg',
    true
  )
on conflict (slug) do nothing;

-- Variants for seeded products
insert into public.product_variants (product_id, size_ml, sku, price_inr, compare_at_inr, stock)
select p.id, v.size_ml, v.sku, v.price_inr, v.compare_at_inr, v.stock
from public.products p
join (values
  ('bosking-sniper', '100ml', 'BK-SN-100', 2999, 3699, 65),
  ('bosking-sniper', '50ml', 'BK-SN-50', 1899, 2399, 80),
  ('bosking-royal-oud', '50ml', 'BK-RO-50', 2299, 2799, 45),
  ('bosking-royal-oud', '100ml', 'BK-RO-100', 3499, 4199, 32),
  ('bosking-noir-bergamot', '50ml', 'BK-NB-50', 1799, 2199, 60),
  ('bosking-noir-bergamot', '100ml', 'BK-NB-100', 2799, 3399, 40),
  ('bosking-velvet-rose', '50ml', 'BK-VR-50', 1999, 2499, 50),
  ('bosking-velvet-rose', '100ml', 'BK-VR-100', 2999, 3699, 28),
  ('bosking-saffron-mist', '50ml', 'BK-SM-50', 2199, 2699, 38),
  ('bosking-saffron-mist', '100ml', 'BK-SM-100', 3299, 3999, 24),
  ('bosking-discovery-set', '4 × 5ml', 'BK-DS-20', 699, 999, 120)
) as v(slug, size_ml, sku, price_inr, compare_at_inr, stock)
  on p.slug = v.slug
on conflict (sku) do nothing;

-- Sample authenticity batch codes
insert into public.product_batches (batch_code, product_name, size_ml, manufactured_date, expiry_date, origin, is_authentic)
values
  ('BK-2026-SN01', 'Bosking Sniper (Pour Homme)', '100ml', '2026-12-01', '2029-11-30', 'Mumbai, India', true),
  ('BK-2026-RO01', 'Bosking Royal Oud', '100ml', '2026-10-15', '2029-10-14', 'Mumbai, India', true),
  ('BK-2026-NB02', 'Bosking Noir Bergamot', '50ml', '2026-11-01', '2029-10-31', 'Mumbai, India', true),
  ('BK-2026-VR03', 'Bosking Velvet Rose', '100ml', '2026-11-20', '2029-11-19', 'Mumbai, India', true)
on conflict (batch_code) do nothing;

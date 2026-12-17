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
    'boskin-sniper',
    'Boskin Sniper',
    'Pour Homme · Smoked Oud & Tactical Spice',
    'Smoked Oud & Spice',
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
    'boskin-phantom',
    'Boskin Phantom',
    'Nocturnal Bergamot, Silver Iris & White Smoke',
    'Nocturnal Fresh',
    'Eau de Parfum (24% Oil)',
    'Cool, mysterious, and magnetic. Chilled juniper and crisp bergamot melt into powdery silver iris, salted driftwood, and clean white musk.',
    array['Iced Bergamot', 'Juniper Berry', 'Mint Leaf'],
    array['Silver Iris', 'Violet Leaf', 'Blue Lavender'],
    array['White Smoke', 'Driftwood', 'Ambroxan'],
    '9–11 Hours',
    'Office, All-Day & Date Night',
    '/perfumes/boskin-phantom.svg',
    true
  ),
  (
    'boskin-venom',
    'Boskin Venom',
    'Electric Saffron, Black Orchid & Dark Leather',
    'Dark Spice & Leather',
    'Extrait de Parfum (28% Oil)',
    'Intoxicating and unapologetic. Fiery Kashmiri saffron and green cardamom strike through dark orchid, smoked patchouli, and resinous leather.',
    array['Green Cardamom', 'Saffron Thread', 'Black Plum'],
    array['Black Orchid', 'Nutmeg', 'Cypriol'],
    array['Smoked Leather', 'Dark Patchouli', 'Tonka Bean'],
    '11–14 Hours',
    'Night Out, Parties & Statement',
    '/perfumes/boskin-venom.svg',
    true
  ),
  (
    'boskin-royal',
    'Boskin Royal',
    'Imperial Agarwood, Damask Rose & Molten Amber',
    'Royal Rose & Oud',
    'Extrait de Parfum (30% Oil)',
    'Our highest concentration crown jewel. Velvet Damask rose petals steeped in aged Assam agarwood, molten golden amber, and royal sandalwood.',
    array['Kashmiri Saffron', 'Pink Pepper', 'Mandarin'],
    array['Damask Rose', 'Aged Agarwood', 'Frankincense'],
    array['Molten Amber', 'Mysore Sandalwood', 'Royal Musk'],
    '12–16 Hours',
    'Weddings, Festive & Signature',
    '/perfumes/boskin-royal.svg',
    true
  ),
  (
    'boskin-trio-collection',
    'Boskin Trio Collection',
    'Pick Any 3 Perfumes Among 4 · 3 × 100ml',
    'Collection Bundle',
    '3 Full 100ml Bottles',
    'Curate your own signature wardrobe. Choose any 3 full-size 100ml bottles from Sniper, Phantom, Venom, and Royal at one limited-time bundle price with free shipping.',
    array['Any 3 of 4 Scents', 'Sniper · Phantom'],
    array['Venom · Royal', '25%–30% Pure Oil'],
    array['Free Express Shipping', 'Luxury Gift Box'],
    '10–16 Hours Each',
    'Full Wardrobe & Luxury Gifting',
    '/editorial/ingredients-flatlay.jpg',
    true
  )
on conflict (slug) do nothing;

-- Variants for seeded products
insert into public.product_variants (product_id, size_ml, sku, price_inr, compare_at_inr, stock)
select p.id, v.size_ml, v.sku, v.price_inr, v.compare_at_inr, v.stock
from public.products p
join (values
  ('boskin-sniper', '100ml', 'BSK-SN-100', 699, 4999, 65),
  ('boskin-phantom', '100ml', 'BSK-PH-100', 699, 4999, 52),
  ('boskin-venom', '100ml', 'BSK-VN-100', 699, 4999, 44),
  ('boskin-royal', '100ml', 'BSK-RY-100', 699, 4999, 36),
  ('boskin-trio-collection', '3 × 100ml', 'BSK-TRIO-300', 1499, 15999, 100)
) as v(slug, size_ml, sku, price_inr, compare_at_inr, stock)
  on p.slug = v.slug
on conflict (sku) do nothing;

-- Sample authenticity batch codes
insert into public.product_batches (batch_code, product_name, size_ml, manufactured_date, expiry_date, origin, is_authentic)
values
  ('BSK-2026-SN01', 'Boskin Sniper (Pour Homme)', '100ml', '2026-12-01', '2029-11-30', 'Mumbai, India', true),
  ('BSK-2026-PH02', 'Boskin Phantom', '100ml', '2026-12-05', '2029-12-04', 'Mumbai, India', true),
  ('BSK-2026-VN03', 'Boskin Venom', '100ml', '2026-12-08', '2029-12-07', 'Mumbai, India', true),
  ('BSK-2026-RY04', 'Boskin Royal', '100ml', '2026-12-10', '2029-12-09', 'Mumbai, India', true)
on conflict (batch_code) do nothing;

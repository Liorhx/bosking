-- ============================================================================
-- BOSKIN PERFUMES - SUPABASE POSTGRESQL SCHEMA
-- Run this entire file in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (automatically created & synced on Google Login or Email 6-Digit OTP)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  avatar_url text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  default_address jsonb,
  last_login_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Upgrade existing profiles table safely if it was created earlier
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists last_login_at timestamptz default now();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, avatar_url, last_login_at)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email, 'User'), '@', 1)),
    nullif(coalesce(new.phone, new.raw_user_meta_data->>'phone', new.raw_user_meta_data->>'phone_number', ''), ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
    now()
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        phone = coalesce(public.profiles.phone, excluded.phone),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        last_login_at = now(),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill any existing auth.users who signed up before this schema ran
insert into public.profiles (id, email, full_name, phone, avatar_url, last_login_at)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(coalesce(u.email, 'User'), '@', 1)),
  nullif(coalesce(u.phone, u.raw_user_meta_data->>'phone', u.raw_user_meta_data->>'phone_number', ''), ''),
  coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture'),
  coalesce(u.last_sign_in_at, now())
from auth.users u
on conflict (id) do update
  set email = excluded.email,
      full_name = coalesce(public.profiles.full_name, excluded.full_name),
      phone = coalesce(public.profiles.phone, excluded.phone),
      avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);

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
  longevity text not null default '48–72 Hours',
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
  payment_method text not null default 'razorpay' check (payment_method in ('razorpay', 'partial_cod')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed')),
  payment_gateway_order_id text,
  payment_gateway_payment_id text,
  advance_paid_inr integer not null default 0,
  cod_balance_inr integer not null default 0,
  subtotal_inr integer not null,
  discount_inr integer not null default 0,
  coupon_code text,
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

-- 7. PAYMENT TRANSACTIONS (stores Razorpay order, payment ID, signature & status)
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_number text not null,
  gateway text not null default 'razorpay',
  razorpay_order_id text not null,
  razorpay_payment_id text unique,
  razorpay_signature text,
  amount_paise integer not null,
  currency text not null default 'INR',
  status text not null default 'created' check (status in ('created', 'paid', 'failed')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 8. COUPONS (Admin-created discount codes)
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('percent', 'flat')),
  discount_value integer not null check (discount_value > 0),
  min_order_inr integer not null default 0,
  max_discount_inr integer,
  max_uses integer,
  expires_at timestamptz,
  is_active boolean not null default true,
  used_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.coupons add column if not exists max_uses integer;
alter table public.coupons add column if not exists expires_at timestamptz;
alter table public.orders add column if not exists discount_inr integer not null default 0;
alter table public.orders add column if not exists coupon_code text;
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('razorpay', 'partial_cod'));
alter table public.orders add column if not exists advance_paid_inr integer not null default 0;
alter table public.orders add column if not exists cod_balance_inr integer not null default 0;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_tracking_events enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.coupons enable row level security;

drop policy if exists "Admin manage coupons" on public.coupons;
create policy "Admin manage coupons" on public.coupons
  for all using (public.is_admin());

-- Ensure service_role and authenticated have schema & table privileges
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant select, insert, update, delete on table public.coupons to authenticated;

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

-- Orders (users see own orders by user_id or matching email, admins see all)
drop policy if exists "Users read own orders" on public.orders;
create policy "Users read own orders" on public.orders
  for select using (
    auth.uid() = user_id
    or lower(customer_email) = lower(coalesce(auth.jwt()->>'email', ''))
    or public.is_admin()
  );

drop policy if exists "Admin manage orders" on public.orders;
create policy "Admin manage orders" on public.orders
  for all using (public.is_admin());

drop policy if exists "Users read own order items" on public.order_items;
create policy "Users read own order items" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (
          o.user_id = auth.uid()
          or lower(o.customer_email) = lower(coalesce(auth.jwt()->>'email', ''))
          or public.is_admin()
        )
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
      where o.id = order_id
        and (
          o.user_id = auth.uid()
          or lower(o.customer_email) = lower(coalesce(auth.jwt()->>'email', ''))
          or public.is_admin()
        )
    )
  );

drop policy if exists "Admin manage tracking events" on public.order_tracking_events;
create policy "Admin manage tracking events" on public.order_tracking_events
  for all using (public.is_admin());

drop policy if exists "Users read own transactions" on public.payment_transactions;
create policy "Users read own transactions" on public.payment_transactions
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (
          o.user_id = auth.uid()
          or lower(o.customer_email) = lower(coalesce(auth.jwt()->>'email', ''))
          or public.is_admin()
        )
    )
  );

drop policy if exists "Admin manage transactions" on public.payment_transactions;
create policy "Admin manage transactions" on public.payment_transactions
  for all using (public.is_admin());

-- ============================================================================
-- SEED DATA FOR BOSKIN PERFUMES
-- ============================================================================

insert into public.products (slug, name, subtitle, category, concentration, description, top_notes, heart_notes, base_notes, longevity, occasion, image_url, is_featured)
values
  (
    'boskin-sniper',
    'Boskin Sniper',
    'Smoked Oud & Spice',
    'Smoked Oud & Spice',
    'Extrait de Parfum (32% Oil)',
    'Bold black cardamom and bergamot layered over smoked cedarwood, vetiver, and warm amber.',
    array['Black Cardamom', 'Calabrian Bergamot', 'Pink Pepper'],
    array['Smoked Cedar', 'Clary Sage', 'Lavender'],
    array['Dark Vetiver', 'Leather Amber', 'Oud Wood'],
    '48–72 Hours',
    'Signature, Evening & Nightlife',
    '/perfumes/boskin-sniper.webp',
    true
  ),
  (
    'boskin-phantom',
    'Boskin Phantom',
    'Fresh Bergamot & Iris',
    'Nocturnal Fresh',
    'Extrait de Parfum (30% Oil)',
    'Cool, mysterious, and magnetic. Chilled juniper and crisp bergamot melt into powdery silver iris, salted driftwood, and clean white musk.',
    array['Iced Bergamot', 'Juniper Berry', 'Mint Leaf'],
    array['Silver Iris', 'Violet Leaf', 'Blue Lavender'],
    array['White Smoke', 'Driftwood', 'Ambroxan'],
    '48–72 Hours',
    'Office, All-Day & Date Night',
    '/perfumes/boskin-phantom.webp',
    true
  ),
  (
    'boskin-venom',
    'Boskin Venom',
    'Saffron & Dark Leather',
    'Dark Spice & Leather',
    'Extrait de Parfum (36% Oil)',
    'Intoxicating and unapologetic. Fiery Kashmiri saffron and green cardamom strike through dark orchid, smoked patchouli, and resinous leather.',
    array['Green Cardamom', 'Saffron Thread', 'Black Plum'],
    array['Black Orchid', 'Nutmeg', 'Cypriol'],
    array['Smoked Leather', 'Dark Patchouli', 'Tonka Bean'],
    '48–72 Hours',
    'Night Out, Parties & Statement',
    '/perfumes/boskin-venom.webp',
    true
  ),
  (
    'boskin-royal',
    'Boskin Royal',
    'Damask Rose & Oud',
    'Royal Rose & Oud',
    'Extrait de Parfum (40% Oil)',
    'Rich Damask rose blended with aged agarwood, warm amber, and smooth sandalwood.',
    array['Kashmiri Saffron', 'Pink Pepper', 'Mandarin'],
    array['Damask Rose', 'Aged Agarwood', 'Frankincense'],
    array['Molten Amber', 'Mysore Sandalwood', 'Royal Musk'],
    '48–72 Hours',
    'Weddings, Festive & Signature',
    '/perfumes/boskin-royal.webp',
    true
  ),
  (
    'boskin-trio-collection',
    'Boskin Trio Collection',
    'Pick Any 3 Perfumes Among 4 · 3 × 50ml',
    'Collection Bundle',
    '3 Full 50ml Bottles',
    'Pick any 3 bottles (50ml each) from Sniper, Phantom, Venom, and Royal at one signature combo price.',
    array['Any 3 of 4 Scents', 'Sniper · Phantom'],
    array['Venom · Royal', '30%–40% Pure Oil'],
    array['Tracked Pan-India Dispatch', 'Luxury Gift Box'],
    '48–72 Hours Each',
    'Everyday & Gifting',
    '/editorial/ingredients-flatlay.jpg',
    true
  )
on conflict (slug) do update
  set name = excluded.name,
      subtitle = excluded.subtitle,
      concentration = excluded.concentration,
      description = excluded.description,
      longevity = excluded.longevity,
      image_url = excluded.image_url,
      base_notes = excluded.base_notes;

-- Remove legacy 100ml SKUs if re-running over an older seed
delete from public.product_variants
where sku in ('BSK-SN-100', 'BSK-PH-100', 'BSK-VN-100', 'BSK-RY-100', 'BSK-TRIO-300');

-- Variants for seeded products
insert into public.product_variants (product_id, size_ml, sku, price_inr, compare_at_inr, stock)
select p.id, v.size_ml, v.sku, v.price_inr, v.compare_at_inr, v.stock
from public.products p
join (values
  ('boskin-sniper', '50ml', 'BSK-SN-50', 799, 1999, 65),
  ('boskin-sniper', '30ml', 'BSK-SN-30', 599, 1499, 60),
  ('boskin-phantom', '50ml', 'BSK-PH-50', 799, 1999, 52),
  ('boskin-phantom', '30ml', 'BSK-PH-30', 599, 1499, 50),
  ('boskin-venom', '50ml', 'BSK-VN-50', 799, 1999, 44),
  ('boskin-venom', '30ml', 'BSK-VN-30', 599, 1499, 45),
  ('boskin-royal', '50ml', 'BSK-RY-50', 799, 1999, 36),
  ('boskin-royal', '30ml', 'BSK-RY-30', 599, 1499, 40),
  ('boskin-trio-collection', '3 × 50ml', 'BSK-TRIO-150', 1899, 5997, 100),
  ('boskin-trio-collection', '4 × 50ml', 'BSK-QUAD-200', 2099, 7996, 100),
  ('boskin-trio-collection', '3 × 30ml', 'BSK-TRIO-90', 1499, 4497, 100),
  ('boskin-trio-collection', '4 × 30ml', 'BSK-QUAD-120', 1799, 5996, 100)
) as v(slug, size_ml, sku, price_inr, compare_at_inr, stock)
  on p.slug = v.slug
on conflict (sku) do update
  set size_ml = excluded.size_ml,
      price_inr = excluded.price_inr,
      compare_at_inr = excluded.compare_at_inr;

-- 9. PRODUCT REVIEWS (Google / Email signed-in reviews with Cloudinary photos & videos)
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null,
  product_name text not null,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  author_email text not null,
  author_avatar_url text,
  rating integer not null check (rating >= 1 and rating <= 5),
  title text,
  comment text not null,
  media jsonb not null default '[]'::jsonb,
  is_verified_buyer boolean not null default false,
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_reviews_slug_created
  on public.product_reviews (product_slug, created_at desc);

alter table public.product_reviews enable row level security;

drop policy if exists "Public read approved reviews" on public.product_reviews;
create policy "Public read approved reviews" on public.product_reviews
  for select using (is_approved = true or auth.uid() = user_id or public.is_admin());

drop policy if exists "Authenticated insert own reviews" on public.product_reviews;
create policy "Authenticated insert own reviews" on public.product_reviews
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users or admin delete own reviews" on public.product_reviews;
create policy "Users or admin delete own reviews" on public.product_reviews
  for delete using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admin manage reviews" on public.product_reviews;
create policy "Admin manage reviews" on public.product_reviews
  for all using (public.is_admin());

grant all privileges on table public.product_reviews to service_role;
grant select, insert, delete on table public.product_reviews to authenticated;
grant select on table public.product_reviews to anon;

-- Force PostgREST API schema cache reload
notify pgrst, 'reload schema';

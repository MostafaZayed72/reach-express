-- Reach Express Production Schema for Supabase (PostgreSQL)
-- Run this SQL inside your Supabase SQL Editor

create extension if not exists "uuid-ossp";

-- 1. Profiles & User Roles (Super Admin, Staff, Merchant)
create table if not exists public.profiles (
  id uuid primary key default uuid_generate_v4(),
  email text unique not null,
  password_hash text not null,
  full_name text not null,
  phone text not null,
  role text not null check (role in ('super_admin', 'staff', 'merchant')),
  company_name text,
  governorate_id text default 'alexandria',
  balance numeric(12, 2) default 0,
  is_active boolean default true,
  permissions jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- 2. Packaging Materials Catalog (Admin managed)
create table if not exists public.packaging_materials (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  unit_price numeric(10, 2) not null default 0,
  stock_qty integer not null default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 3. Packaging Deductions from Merchant Balance
create table if not exists public.packaging_deductions (
  id uuid primary key default uuid_generate_v4(),
  merchant_id uuid references public.profiles(id) on delete cascade,
  material_id uuid references public.packaging_materials(id) on delete set null,
  material_name text not null,
  quantity integer not null default 1,
  unit_price numeric(10, 2) not null,
  total_cost numeric(12, 2) not null,
  note text,
  created_by text,
  created_at timestamptz default now()
);

-- 4. Shipments
create table if not exists public.shipments (
  id uuid primary key default uuid_generate_v4(),
  tracking_number text unique not null,
  external_waybill text,
  merchant_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  sender_phone text not null,
  recipient_name text not null,
  recipient_phone text not null,
  from_gov_id text not null default 'alexandria',
  to_gov_id text not null,
  address text not null,
  package_description text,
  weight_kg numeric(8, 2) default 1,
  service_type text default 'standard',
  cod_amount numeric(12, 2) default 0,
  shipping_fee numeric(10, 2) default 0,
  agent_cost numeric(10, 2) default 0,
  is_external_agent boolean default false,
  settlement_status text default 'pending' check (settlement_status in ('pending', 'settled')),
  return_fee numeric(10, 2) default 0,
  return_paid_by_recipient boolean default false,
  status text not null default 'created',
  status_note text,
  courier_name text,
  courier_phone text,
  pickup_date date not null default current_date,
  expected_delivery_date date,
  pickup_slot text default 'صباحي (9 ص - 1 م)',
  is_packed boolean default false,
  packed_at timestamptz,
  packed_by text,
  scan_count integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 5. Shipment Status Timeline Events
create table if not exists public.shipment_events (
  id uuid primary key default uuid_generate_v4(),
  shipment_id uuid references public.shipments(id) on delete cascade,
  status text not null,
  title text not null,
  location text not null,
  note text,
  created_by text,
  created_at timestamptz default now()
);

-- 6. QR / Laser Barcode Scan Logs (Duplicate Detection & Daily Packing Report)
create table if not exists public.shipment_scans (
  id uuid primary key default uuid_generate_v4(),
  shipment_id uuid references public.shipments(id) on delete cascade,
  tracking_number text not null,
  scanned_by text,
  is_duplicate boolean default false,
  scan_date date not null default current_date,
  created_at timestamptz default now()
);

-- 7. Customer Follow-ups
create table if not exists public.shipment_follow_ups (
  id uuid primary key default uuid_generate_v4(),
  shipment_id uuid references public.shipments(id) on delete cascade,
  note text not null,
  created_by text not null,
  created_at timestamptz default now()
);

create index if not exists idx_shipments_tracking on public.shipments(tracking_number);
create index if not exists idx_shipments_merchant on public.shipments(merchant_id);
create index if not exists idx_shipments_created on public.shipments(created_at);
create index if not exists idx_scans_date on public.shipment_scans(scan_date, tracking_number);

-- Enable Row Level Security (Server API uses Service Role Key)
alter table public.profiles enable row level security;
alter table public.packaging_materials enable row level security;
alter table public.packaging_deductions enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_events enable row level security;
alter table public.shipment_scans enable row level security;
alter table public.shipment_follow_ups enable row level security;

-- Grant full privileges to service_role (required for sb_secret_ keys)
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all routines in schema public to service_role;

-- Enable Realtime broadcast on shipments table for live multi-device sync
alter publication supabase_realtime add table public.shipments;

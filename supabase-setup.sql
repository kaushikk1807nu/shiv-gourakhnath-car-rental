-- Run this entire script in Supabase Dashboard > SQL Editor.
-- Creates public car listings and owner-only rental records/documents.
create extension if not exists pgcrypto;

create table if not exists public.cars (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price_per_day numeric(10,2) not null check (price_per_day >= 0),
  seats integer default 5,
  fuel text,
  transmission text,
  is_available boolean not null default true,
  photo_path text,
  photo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.rentals (
  id uuid primary key default gen_random_uuid(),
  car_id uuid references public.cars(id) on delete set null,
  customer_name text not null,
  customer_phone text,
  start_date date not null,
  end_date date not null,
  total_amount numeric(10,2) default 0,
  customer_photo_path text,
  agreement_path text,
  notes text,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  constraint valid_rental_dates check (end_date >= start_date)
);

alter table public.cars enable row level security;
alter table public.rentals enable row level security;

-- Anyone can read car listings; only signed-in owner can change them.
drop policy if exists "Public can read cars" on public.cars;
create policy "Public can read cars" on public.cars for select using (true);
drop policy if exists "Authenticated owner manages cars" on public.cars;
create policy "Authenticated owner manages cars" on public.cars for all to authenticated
using (true) with check (true);

-- Rental records are private to authenticated owner sessions.
drop policy if exists "Owner manages rentals" on public.rentals;
create policy "Owner manages rentals" on public.rentals for all to authenticated
using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('car-photos','car-photos',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=8388608;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private-documents','private-documents',false,8388608,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public=false, file_size_limit=8388608;

-- Public may view car photos; only authenticated owner may upload/update/delete.
drop policy if exists "Public reads car photos" on storage.objects;
create policy "Public reads car photos" on storage.objects for select using (bucket_id='car-photos');
drop policy if exists "Owner manages car photos" on storage.objects;
create policy "Owner manages car photos" on storage.objects for all to authenticated
using (bucket_id='car-photos') with check (bucket_id='car-photos');

-- Private documents: no public access. Authenticated owner can manage and read.
drop policy if exists "Owner manages private documents" on storage.objects;
create policy "Owner manages private documents" on storage.objects for all to authenticated
using (bucket_id='private-documents') with check (bucket_id='private-documents');

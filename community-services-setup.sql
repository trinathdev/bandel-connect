-- Bandel Connect Community Services: run once in Supabase SQL Editor.
create table if not exists public.community_service_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_type text not null check (service_type in ('ride','borrow','task')),
  title text not null check (char_length(title) between 3 and 90),
  details text not null check (char_length(details) between 3 and 1200),
  place text,
  needed_when text,
  status text not null default 'Open' check (status in ('Open','Completed')),
  created_at timestamptz not null default now()
);
create table if not exists public.community_service_interests (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.community_service_requests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(request_id,user_id)
);
create index if not exists community_service_requests_created_idx on public.community_service_requests(created_at desc);
create index if not exists community_service_requests_type_idx on public.community_service_requests(service_type);
create index if not exists community_service_interests_request_idx on public.community_service_interests(request_id);
alter table public.community_service_requests enable row level security;
alter table public.community_service_interests enable row level security;
drop policy if exists "Approved Bandel members read service requests" on public.community_service_requests;
create policy "Approved Bandel members read service requests" on public.community_service_requests for select to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved'));
drop policy if exists "Approved Bandel members create own service requests" on public.community_service_requests;
create policy "Approved Bandel members create own service requests" on public.community_service_requests for insert to authenticated with check (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved'));
drop policy if exists "Owners update own service requests" on public.community_service_requests;
create policy "Owners update own service requests" on public.community_service_requests for update to authenticated using (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')) with check (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved'));
drop policy if exists "Approved members express service interest" on public.community_service_interests;
create policy "Approved members express service interest" on public.community_service_interests for insert to authenticated with check (user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved') and exists(select 1 from public.community_service_requests r where r.id=request_id and r.status='Open'));
drop policy if exists "Users see own interests or request owner sees interest" on public.community_service_interests;
create policy "Users see own interests or request owner sees interest" on public.community_service_interests for select to authenticated using (user_id=auth.uid() or exists(select 1 from public.community_service_requests r where r.id=request_id and r.user_id=auth.uid()));

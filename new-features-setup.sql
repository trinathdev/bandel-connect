
-- Bandel Connect: Emergency Alert, Gaon Ka Voting Poll, Volunteer Team
-- Run this entire file once in Supabase SQL Editor. Safe to re-run.

create extension if not exists pgcrypto;

create table if not exists public.emergency_alerts (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 100),
  message text not null check (char_length(message) between 10 and 1500),
  category text not null default 'General',
  status text not null default 'Active' check (status in ('Active','Resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.community_polls (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 140),
  description text not null default '',
  options jsonb not null check (jsonb_typeof(options)='array' and jsonb_array_length(options) between 2 and 5),
  status text not null default 'Open' check (status in ('Open','Closed')),
  closes_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.community_poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.community_polls(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  option_index integer not null check (option_index between 0 and 4),
  created_at timestamptz not null default now(),
  unique(poll_id,user_id)
);

create table if not exists public.volunteer_opportunities (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 120),
  description text not null check (char_length(description) between 5 and 1200),
  category text not null default 'Community Work',
  slots integer check (slots is null or slots between 1 and 500),
  event_date timestamptz,
  status text not null default 'Open' check (status in ('Open','Completed','Cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.volunteer_signups (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.volunteer_opportunities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(opportunity_id,user_id)
);

create index if not exists emergency_alerts_created_idx on public.emergency_alerts(created_at desc);
create index if not exists community_polls_created_idx on public.community_polls(created_at desc);
create index if not exists community_poll_votes_poll_idx on public.community_poll_votes(poll_id);
create index if not exists volunteer_opportunities_created_idx on public.volunteer_opportunities(created_at desc);
create index if not exists volunteer_signups_opportunity_idx on public.volunteer_signups(opportunity_id);

alter table public.emergency_alerts enable row level security;
alter table public.community_polls enable row level security;
alter table public.community_poll_votes enable row level security;
alter table public.volunteer_opportunities enable row level security;
alter table public.volunteer_signups enable row level security;

-- All reads are limited to approved Bandel members.
drop policy if exists "Emergency alerts visible to approved Bandel" on public.emergency_alerts;
create policy "Emergency alerts visible to approved Bandel" on public.emergency_alerts
for select to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
);
drop policy if exists "Admins create emergency alerts" on public.emergency_alerts;
drop policy if exists "Approved members create emergency alerts" on public.emergency_alerts;
create policy "Approved members create emergency alerts" on public.emergency_alerts
for insert to authenticated with check (
 created_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
);
drop policy if exists "Admins update emergency alerts" on public.emergency_alerts;
create policy "Admins update emergency alerts" on public.emergency_alerts
for update to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,'')) in ('admin','sub_admin'))
) with check (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,'')) in ('admin','sub_admin'))
);

drop policy if exists "Polls visible to approved Bandel" on public.community_polls;
create policy "Polls visible to approved Bandel" on public.community_polls
for select to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
);
drop policy if exists "Admins create polls" on public.community_polls;
drop policy if exists "Approved members create polls" on public.community_polls;
create policy "Approved members create polls" on public.community_polls
for insert to authenticated with check (
 created_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
);
drop policy if exists "Admins update polls" on public.community_polls;
create policy "Admins update polls" on public.community_polls
for update to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,'')) in ('admin','sub_admin'))
) with check (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,'')) in ('admin','sub_admin'))
);

drop policy if exists "Poll votes visible to approved Bandel" on public.community_poll_votes;
drop policy if exists "Members see only their own poll vote" on public.community_poll_votes;
create policy "Members see only their own poll vote" on public.community_poll_votes
for select to authenticated using (
 user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
);

-- Aggregate results without exposing the identity of individual voters.
create or replace function public.bandel_poll_results(p_poll_ids uuid[])
returns table(poll_id uuid, option_index integer, vote_count bigint)
language sql stable security definer set search_path=public,pg_catalog as $$
 select v.poll_id,v.option_index,count(*)::bigint
 from public.community_poll_votes v
 where v.poll_id=any(p_poll_ids)
   and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
 group by v.poll_id,v.option_index;
$$;
revoke all on function public.bandel_poll_results(uuid[]) from public;
grant execute on function public.bandel_poll_results(uuid[]) to authenticated;
drop policy if exists "Approved members vote once" on public.community_poll_votes;
create policy "Approved members vote once" on public.community_poll_votes
for insert to authenticated with check (
 user_id=auth.uid()
 and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
 and exists(select 1 from public.community_polls q where q.id=poll_id and q.status='Open' and (q.closes_at is null or q.closes_at>now()))
 and option_index < (select jsonb_array_length(q.options) from public.community_polls q where q.id=poll_id)
);

drop policy if exists "Volunteer opportunities visible to approved Bandel" on public.volunteer_opportunities;
create policy "Volunteer opportunities visible to approved Bandel" on public.volunteer_opportunities
for select to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
);
drop policy if exists "Admins create volunteer opportunities" on public.volunteer_opportunities;
drop policy if exists "Approved members create volunteer opportunities" on public.volunteer_opportunities;
create policy "Approved members create volunteer opportunities" on public.volunteer_opportunities
for insert to authenticated with check (
 created_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
);
drop policy if exists "Admins update volunteer opportunities" on public.volunteer_opportunities;
create policy "Admins update volunteer opportunities" on public.volunteer_opportunities
for update to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,'')) in ('admin','sub_admin'))
) with check (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,'')) in ('admin','sub_admin'))
);

drop policy if exists "Volunteer signups visible to approved Bandel" on public.volunteer_signups;
create policy "Volunteer signups visible to approved Bandel" on public.volunteer_signups
for select to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
);
drop policy if exists "Approved members join volunteer work" on public.volunteer_signups;
create policy "Approved members join volunteer work" on public.volunteer_signups
for insert to authenticated with check (
 user_id=auth.uid()
 and exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved')
 and exists(select 1 from public.volunteer_opportunities v where v.id=opportunity_id and v.status='Open')
);

-- Notifications are created for every other approved Bandel member.
create or replace function public.bandel_new_emergency_alert_notice()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
declare r record; t text; m text;
begin
 for r in select id,language from public.profiles where village='Bandel' and account_status='approved' and id<>new.created_by loop
   if lower(coalesce(r.language,'')) in ('odia','or') then
     t:='ଜରୁରୀକାଳୀନ ସୂଚନା'; m:='ଜରୁରୀ ସୂଚନା: '||new.title;
   else
     t:='Emergency Alert'; m:=new.title||' — '||left(new.message,180);
   end if;
   insert into public.notifications(user_id,notification_type,title,message,url,related_id)
   values(r.id,'emergency_alert',t,m,'./emergency-alert.html',new.id);
   perform public.bandel_send_push(t,m,r.id,'./emergency-alert.html');
 end loop;
 return new;
end; $$;

create or replace function public.bandel_new_poll_notice()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
declare r record; t text; m text;
begin
 for r in select id,language from public.profiles where village='Bandel' and account_status='approved' and id<>new.created_by loop
   if lower(coalesce(r.language,'')) in ('odia','or') then t:='ନୂଆ ଭୋଟିଂ ପୋଲ୍'; m:='ନୂଆ ମତଦାନ: '||new.title;
   else t:='New Village Poll'; m:='Vote now: '||new.title; end if;
   insert into public.notifications(user_id,notification_type,title,message,url,related_id)
   values(r.id,'community_poll',t,m,'./village-poll.html',new.id);
   perform public.bandel_send_push(t,m,r.id,'./village-poll.html');
 end loop;
 return new;
end; $$;

create or replace function public.bandel_new_volunteer_notice()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
declare r record; t text; m text;
begin
 for r in select id,language from public.profiles where village='Bandel' and account_status='approved' and id<>new.created_by loop
   if lower(coalesce(r.language,'')) in ('odia','or') then t:='ନୂଆ ସ୍ୱେଚ୍ଛାସେବୀ କାର୍ଯ୍ୟ'; m:='ଯୋଗ ଦିଅନ୍ତୁ: '||new.title;
   else t:='New Volunteer Opportunity'; m:='Volunteers needed: '||new.title; end if;
   insert into public.notifications(user_id,notification_type,title,message,url,related_id)
   values(r.id,'volunteer_team',t,m,'./volunteer-team.html',new.id);
   perform public.bandel_send_push(t,m,r.id,'./volunteer-team.html');
 end loop;
 return new;
end; $$;

create or replace function public.bandel_volunteer_join_notice()
returns trigger language plpgsql security definer set search_path=public,pg_catalog as $$
declare owner_id uuid; helper_name text; owner_lang text; t text; m text;
begin
 select v.created_by,p.language into owner_id,owner_lang
 from public.volunteer_opportunities v join public.profiles p on p.id=v.created_by
 where v.id=new.opportunity_id;
 select full_name into helper_name from public.profiles where id=new.user_id;
 if owner_id is null or owner_id=new.user_id then return new; end if;
 if lower(coalesce(owner_lang,'')) in ('odia','or') then t:='ନୂଆ ସ୍ୱେଚ୍ଛାସେବୀ'; m:=coalesce(helper_name,'ଜଣେ ସଦସ୍ୟ')||' ଆପଣଙ୍କ କାର୍ଯ୍ୟରେ ଯୋଗ ଦେଲେ।';
 else t:='New Volunteer Joined'; m:=coalesce(helper_name,'A member')||' joined your volunteer activity.'; end if;
 insert into public.notifications(user_id,notification_type,title,message,url,related_id)
 values(owner_id,'volunteer_join',t,m,'./volunteer-team.html',new.opportunity_id);
 perform public.bandel_send_push(t,m,owner_id,'./volunteer-team.html');
 return new;
end; $$;

drop trigger if exists bandel_emergency_alert_notice on public.emergency_alerts;
create trigger bandel_emergency_alert_notice after insert on public.emergency_alerts
for each row execute function public.bandel_new_emergency_alert_notice();
drop trigger if exists bandel_community_poll_notice on public.community_polls;
create trigger bandel_community_poll_notice after insert on public.community_polls
for each row execute function public.bandel_new_poll_notice();
drop trigger if exists bandel_volunteer_notice on public.volunteer_opportunities;
create trigger bandel_volunteer_notice after insert on public.volunteer_opportunities
for each row execute function public.bandel_new_volunteer_notice();
drop trigger if exists bandel_volunteer_join_notice on public.volunteer_signups;
create trigger bandel_volunteer_join_notice after insert on public.volunteer_signups
for each row execute function public.bandel_volunteer_join_notice();

-- Only Main Admin can permanently delete these three feature records.
drop policy if exists "Main Admin delete emergency alerts" on public.emergency_alerts;
create policy "Main Admin delete emergency alerts" on public.emergency_alerts
for delete to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,''))='admin')
);
drop policy if exists "Main Admin delete community polls" on public.community_polls;
create policy "Main Admin delete community polls" on public.community_polls
for delete to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,''))='admin')
);
drop policy if exists "Main Admin delete volunteer opportunities" on public.volunteer_opportunities;
create policy "Main Admin delete volunteer opportunities" on public.volunteer_opportunities
for delete to authenticated using (
 exists(select 1 from public.profiles p where p.id=auth.uid() and p.village='Bandel' and p.account_status='approved' and lower(coalesce(p.role,''))='admin')
);

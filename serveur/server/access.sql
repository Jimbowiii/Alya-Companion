-- ALYA Companion, activation at release. Run within one transaction.
create schema alya_access;
revoke all on schema alya_access from public, anon, authenticated;
grant usage on schema alya_access to authenticated;
create table alya_access.accounts(
 id uuid primary key references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','active','banned','rejected')),
 reason text not null default '', since timestamptz not null default now(),
 cutoff timestamptz, revision integer not null default 0
);
create table alya_access.history(
 seq bigint generated always as identity primary key,
 actor uuid not null, subject uuid not null, actor_name text not null, subject_name text not null,
 decision text not null, reason text not null, recorded timestamptz not null default clock_timestamp()
);
alter table alya_access.accounts enable row level security;
alter table alya_access.history enable row level security;
revoke all on all tables in schema alya_access from public,anon,authenticated;
create function alya_access.register() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into alya_access.accounts(id) values(new.id) on conflict do nothing;
 return new;
end $$;
create trigger alya_register_access after insert on public.profiles for each row execute function alya_access.register();
insert into alya_access.accounts(id,status) select id,'active' from public.profiles;

create function alya_access.allowed() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from alya_access.accounts a where a.id=auth.uid() and a.status='active'
 and exists(select from auth.sessions s where s.user_id=a.id and s.id=(auth.jwt()->>'session_id')::uuid
 and (a.cutoff is null or s.created_at>a.cutoff) and (s.not_after is null or s.not_after>now())))
$$;
create function alya_access.mine() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('status',case when a.status='active' and not alya_access.allowed() then 'expired' else a.status end,
 'reason',a.reason,'role',p.role::text,
 'pending',case when p.role::text in ('DEV','Gourou') and alya_access.allowed()
 then (select count(*) from alya_access.accounts where status='pending') else 0 end)
 from alya_access.accounts a join public.profiles p on p.id=a.id where a.id=auth.uid()
$$;
create function public.alya_my_access() returns jsonb language sql stable security invoker set search_path='' as $$
 select alya_access.mine()
$$;
create function alya_access.roster() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not alya_access.allowed() or not exists(select from public.profiles where id=auth.uid() and role::text in ('DEV','Gourou')) then
  raise exception 'Accès réservé à la direction ALYA' using errcode='42501';
 end if;
 return jsonb_build_object('members',coalesce((
 select jsonb_agg(jsonb_build_object('id',p.id,'name',p.username,'role',p.role::text,'status',a.status,'since',a.since,'revision',a.revision,'reason',a.reason,
 'verified',u.email_confirmed_at is not null) order by (a.status='pending') desc,a.since desc)
 from alya_access.accounts a join public.profiles p using(id) join auth.users u using(id)),'[]'),
 'history',coalesce((select jsonb_agg(to_jsonb(h) order by h.seq desc) from alya_access.history h),'[]'));
end $$;
create function public.alya_access_roster() returns jsonb language sql stable security invoker set search_path='' as $$select alya_access.roster()$$;

create function alya_access.decide(target uuid,decision text,motive text,expected integer) returns void language plpgsql security definer set search_path='' as $$
declare staff public.profiles%rowtype; victim public.profiles%rowtype; prior alya_access.accounts%rowtype; next_status text;
begin
 if auth.uid() is null or target is null or auth.uid()=target then raise exception 'Cible interdite'; end if;
 perform 1 from public.profiles where id in (auth.uid(),target) order by id for update;
 select * into staff from public.profiles where id=auth.uid();
 select * into victim from public.profiles where id=target;
 if not alya_access.allowed() or coalesce(staff.role::text,'') not in ('DEV','Gourou')
   or coalesce(victim.role::text,'') not in ('user','Admin','Gourou')
   or (staff.role::text='Gourou' and victim.role::text='Gourou') then
   raise exception 'Action non autorisée' using errcode='42501';
 end if;
 select * into prior from alya_access.accounts where id=target for update;
 if not found or expected is distinct from prior.revision then raise exception 'Fiche modifiée. Actualise la liste.'; end if;
 next_status=case
 when decision='approve' and prior.status in ('pending','rejected') then 'active'
 when decision='reject' and prior.status='pending' then 'rejected'
 when decision='ban' and prior.status='active' then 'banned'
 when decision='unban' and prior.status='banned' then 'active' end;
 if next_status is null then raise exception 'Changement de statut impossible'; end if;
 if decision='approve' and not exists(select from auth.users where id=target and email_confirmed_at is not null)
 then raise exception 'Adresse e-mail non confirmée'; end if;
 motive=btrim(coalesce(motive,''));
 if length(motive)>240 or (next_status<>'active' and length(motive)<3) then raise exception 'Motif de 3 à 240 caractères requis';end if;
 update alya_access.accounts set status=next_status,reason=case when next_status='active' then '' else motive end,
 since=clock_timestamp(),revision=revision+1,cutoff=case when next_status in ('banned','rejected') or prior.status in ('rejected','banned') then clock_timestamp() else cutoff end where id=target;
 insert into alya_access.history(actor,subject,actor_name,subject_name,decision,reason)
 values(staff.id,victim.id,staff.username,victim.username,decision,motive);
end $$;
create function public.alya_decide_access(target uuid,decision text,motive text,expected integer) returns void language sql security invoker set search_path='' as $$
 select alya_access.decide(target,decision,motive,expected)
$$;
revoke all on all functions in schema alya_access from public,anon,authenticated;
grant execute on function alya_access.allowed(),alya_access.mine(),alya_access.roster(),alya_access.decide(uuid,text,text,integer) to authenticated;
revoke all on function public.alya_my_access(),public.alya_access_roster(),public.alya_decide_access(uuid,text,text,integer) from public,anon;
grant execute on function public.alya_my_access(),public.alya_access_roster(),public.alya_decide_access(uuid,text,text,integer) to authenticated;

-- Keep existing owner/role policies, add a second mandatory access check.
do $do$
declare rel text;
begin
 foreach rel in array array['public.profiles','public.alya_badges','public.profile_badges','public.shiny_war_documents',
 'public.alya_dashboard_events','public.alya_cross_device_state','public.alya_shiny_war_reviews','public.alya_shiny_war_extra',
 'public.alya_poker_views','public.alya_poker_results','public.alya_poker_lobby','storage.objects'] loop
 execute format('create policy alya_access_guard on %s as restrictive for all to authenticated using ((select alya_access.allowed())) with check ((select alya_access.allowed()))',rel::regclass);
 end loop;
end $do$;
create policy alya_new_role on public.profiles as restrictive for insert to authenticated with check (role::text='user');
-- Staff-only operations already check these helpers.
create or replace function public.alya_current_user_is_dev() returns boolean language sql stable security definer set search_path='' as $$
 select alya_access.allowed() and exists(select from public.profiles where id=auth.uid() and role::text in ('DEV','Gourou'))
$$;
create or replace function public.alya_current_user_can_manage_events() returns boolean language sql stable security definer set search_path='' as $$
 select public.alya_current_user_is_dev()
$$;
-- Preserve the existing role-assignment rules and check access before the privileged call.
alter function public.set_alya_user_role(uuid,text) set schema alya_access;
revoke all on function alya_access.set_alya_user_role(uuid,text) from public,anon,authenticated;
create function alya_access.assign_role(target_user_id uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.profiles where id in (auth.uid(),target_user_id) order by id for update;
 if not public.alya_current_user_is_dev() or not exists(select from alya_access.accounts where id=target_user_id and status='active')
 then raise exception 'Rôle réservé aux comptes actifs'; end if;
 perform alya_access.set_alya_user_role(target_user_id,new_role);
end$$;
create function public.set_alya_user_role(target_user_id uuid,new_role text) returns void language sql security invoker set search_path='' as $$
 select alya_access.assign_role(target_user_id,new_role)
$$;
revoke all on function alya_access.assign_role(uuid,text), public.set_alya_user_role(uuid,text) from public,anon;
grant execute on function alya_access.assign_role(uuid,text),public.set_alya_user_role(uuid,text) to authenticated;

-- Per-player target rows are independent of legacy item and breeder arrays.
create table public.alya_targets(
 user_id uuid primary key references auth.users(id) on delete cascade,
 entries jsonb not null default '[]' check(jsonb_typeof(entries)='array' and pg_column_size(entries)<524288),
 updated_at timestamptz not null default now()
);
alter table public.alya_targets enable row level security;
revoke all on public.alya_targets from public,anon,authenticated;
grant select,insert,update on public.alya_targets to authenticated;
create policy target_read on public.alya_targets for select to authenticated using(
 (select alya_access.allowed()) and (user_id=(select auth.uid()) or exists(select from public.profiles where id=(select auth.uid()) and role::text in ('Admin','DEV','Gourou'))));
create policy target_add on public.alya_targets for insert to authenticated with check(
 (select alya_access.allowed()) and user_id=(select auth.uid()));
create policy target_edit on public.alya_targets for update to authenticated using(
 (select alya_access.allowed()) and user_id=(select auth.uid())) with check(
 (select alya_access.allowed()) and user_id=(select auth.uid()));

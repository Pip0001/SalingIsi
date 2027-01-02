-- Apply once in a dedicated Supabase project. No client gets direct table access.
begin;
create schema if not exists si_ux;
revoke all on schema si_ux from public, anon, authenticated;
create table si_ux.admins (email text primary key);
create table si_ux.sessions (
  id uuid primary key,
  deletion_code uuid not null unique default gen_random_uuid(),
  received timestamptz not null default now(),
  payload jsonb not null
);
create index ux_received on si_ux.sessions(received);
alter table si_ux.sessions enable row level security;
alter table si_ux.admins enable row level security;
revoke all on all tables in schema si_ux from public, anon, authenticated;

create function si_ux.si_ux_submit(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  item jsonb;
  session_id uuid;
  receipt uuid;
begin
  if p is null or octet_length(p::text)>6000 or jsonb_typeof(p)<>'object'
    or not (p ?& array['id','consent','version','device','group','experience','tasks','ratings','feedback'])
    or p - array['id','consent','version','device','group','experience','tasks','ratings','feedback'] <> '{}'
    or p->'consent' <> 'true' or p->'version' <> '"1.5.0"'
    or coalesce(p->>'device','') not in ('Ponsel','Tablet','Komputer')
    or coalesce(p->>'group','') not in ('PCR','Kampus lain','Umum','Tidak menjawab')
    or coalesce(p->>'experience','') not in ('Pernah','Belum','Tidak menjawab')
    or jsonb_typeof(p->'feedback') <> 'string' or length(p->>'feedback')>500
    or jsonb_typeof(p->'tasks') <> 'array' or jsonb_array_length(p->'tasks')<>5
    or jsonb_typeof(p->'ratings') <> 'array' or jsonb_array_length(p->'ratings')<>10
    or coalesce(p->>'id','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$'
  then raise exception 'invalid session'; end if;
  for item in select value from jsonb_array_elements(p->'ratings') loop
    if item::text !~ '^[1-5]$' then raise exception 'invalid rating'; end if;
  end loop;
  for item in select value from jsonb_array_elements(p->'tasks') loop
    if jsonb_typeof(item)<>'object' or not (item ?& array['status','help','seconds','seq'])
      or item - array['status','help','seconds','seq'] <> '{}'
      or coalesce(item->>'status','') not in ('Berhasil','Menyerah','Dilewati')
      or jsonb_typeof(item->'help') <> 'boolean'
      or jsonb_typeof(item->'seconds') <> 'number' or (item->>'seconds')::numeric not between 0 and 86400
      or (item->'seq')::text !~ '^[1-7]$'
    then raise exception 'invalid task'; end if;
  end loop;
  if not exists(select 1 from jsonb_array_elements(p->'tasks') t where t->>'status'<>'Dilewati')
    then raise exception 'no attempts'; end if;
  session_id := (p->>'id')::uuid;
  perform pg_advisory_xact_lock(15001500);
  select deletion_code into receipt from si_ux.sessions where id=session_id and payload=p;
  if found then return receipt; end if;
  if (select count(*) from si_ux.sessions where received>now()-interval '1 minute') >= 30
    or (select count(*) from si_ux.sessions where received>now()-interval '1 day') >= 500
    then raise exception 'rate limit' using errcode='PT429'; end if;
  delete from si_ux.sessions where received < now()-interval '30 days';
  insert into si_ux.sessions(id,payload) values(session_id,p) returning deletion_code into receipt;
  return receipt;
end $$;
revoke all on function si_ux.si_ux_submit(jsonb) from public, anon, authenticated;
grant execute on function si_ux.si_ux_submit(jsonb) to anon;

create function si_ux.si_ux_report() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from si_ux.admins a join auth.users u on lower(u.email)=a.email
    where u.id=auth.uid() and u.email_confirmed_at is not null) then
    raise exception 'access denied' using errcode='42501';
  end if;
  return coalesce((select jsonb_agg(payload order by received desc) from si_ux.sessions
    where received >= now()-interval '30 days'), '[]'::jsonb);
end $$;
revoke all on function si_ux.si_ux_report() from public, anon, authenticated;
grant execute on function si_ux.si_ux_report() to authenticated;
create function si_ux.si_ux_delete(code uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from si_ux.sessions where deletion_code=code;
  return found;
end $$;
revoke all on function si_ux.si_ux_delete(uuid) from public, anon, authenticated;
grant execute on function si_ux.si_ux_delete(uuid) to anon;
grant usage on schema si_ux to anon, authenticated;

-- Expose only invoker entry points in public. Private helpers own the tables.
create function public.si_ux_submit(p jsonb) returns uuid language sql security invoker
  set search_path = '' as $$select si_ux.si_ux_submit(p)$$;
create function public.si_ux_delete(code uuid) returns boolean language sql security invoker
  set search_path = '' as $$select si_ux.si_ux_delete(code)$$;
create function public.si_ux_report() returns jsonb language sql security invoker
  set search_path = '' as $$select si_ux.si_ux_report()$$;
revoke all on function public.si_ux_submit(jsonb),public.si_ux_delete(uuid),public.si_ux_report() from public,anon,authenticated;
grant execute on function public.si_ux_submit(jsonb),public.si_ux_delete(uuid) to anon;
grant execute on function public.si_ux_report() to authenticated;
notify pgrst,'reload schema';
commit;

begin;
-- Only the verified owner of an allowlisted account can read or delete sessions.
create function si_ux.require_admin() returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists(select 1 from si_ux.admins a join auth.users u on lower(u.email)=a.email
    where u.id=auth.uid() and u.email_confirmed_at is not null) then
    raise exception 'access denied' using errcode='42501';
  end if;
end $$;
revoke all on function si_ux.require_admin() from public, anon, authenticated;

create or replace function si_ux.si_ux_report() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform si_ux.require_admin();
  return coalesce((select jsonb_agg(payload || jsonb_build_object('received',received)
    order by received desc, id) from si_ux.sessions
    where received >= now()-interval '30 days'), '[]'::jsonb);
end $$;

create function si_ux.remove_session(session_id uuid, sent_at timestamptz) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform si_ux.require_admin();
  delete from si_ux.sessions where id=session_id and received=sent_at
    and received >= now()-interval '30 days';
  return found;
end $$;
create function public.si_ux_admin_delete(session_id uuid, sent_at timestamptz)
returns boolean language sql security invoker set search_path = ''
as $$select si_ux.remove_session(session_id,sent_at)$$;
revoke all on function si_ux.remove_session(uuid,timestamptz),
  public.si_ux_admin_delete(uuid,timestamptz) from public, anon, authenticated;
grant execute on function si_ux.remove_session(uuid,timestamptz),
  public.si_ux_admin_delete(uuid,timestamptz) to authenticated;
notify pgrst,'reload schema';
commit;

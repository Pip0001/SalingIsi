begin;
create function si_ux.remove_sessions(targets jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  removed integer;
begin
  perform si_ux.require_admin();
  if targets is null or jsonb_typeof(targets) <> 'array'
     or jsonb_array_length(targets) not between 1 and 100 then
    raise exception 'invalid selection';
  end if;
  -- A stale, missing or duplicate target rolls back the entire deletion.
  begin
    delete from si_ux.sessions s
    using jsonb_to_recordset(targets) as t(session_id uuid, sent_at timestamptz)
    where s.id=t.session_id and s.received=t.sent_at
      and s.received >= now()-interval '30 days';
    get diagnostics removed = row_count;
    if removed <> jsonb_array_length(targets) then
      raise exception 'selection changed' using errcode='P1501';
    end if;
  exception when sqlstate 'P1501' then
    return false;
  end;
  return true;
end $$;
create function public.si_ux_admin_delete_many(targets jsonb)
returns boolean language sql security invoker set search_path = ''
as $$select si_ux.remove_sessions(targets)$$;
revoke all on function si_ux.remove_sessions(jsonb),public.si_ux_admin_delete_many(jsonb)
  from public,anon,authenticated;
grant execute on function si_ux.remove_sessions(jsonb),public.si_ux_admin_delete_many(jsonb)
  to authenticated;
notify pgrst,'reload schema';
commit;

create extension if not exists pg_cron;
select cron.schedule('si-ux-cleanup','15 * * * *',
  $$delete from si_ux.sessions where received < now()-interval '30 days'$$);

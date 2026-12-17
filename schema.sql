-- Run once in a dedicated Supabase project's SQL editor.
begin;
create table public.forma_log (
  owner uuid not null references auth.users(id) on delete cascade,
  record_key text not null check (length(record_key) between 1 and 160),
  ts bigint not null check (ts between 1 and 9007199254740991),
  payload jsonb not null check (octet_length(payload::text) <= 131072),
  primary key(owner,record_key)
);
alter table public.forma_log enable row level security;
revoke all on public.forma_log from public, anon, authenticated;
grant select,insert,update on public.forma_log to authenticated;
create policy forma_owner on public.forma_log for all to authenticated
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);

-- Atomic conditional upserts prevent a stale phone from reverting a newer record.
-- A JSON null payload carries deletions to other devices.
create function public.forma_sync(known jsonb, edits jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  caller uuid := auth.uid();
  changes jsonb;
begin
  if caller is null or jsonb_typeof(known) <> 'object'
     or jsonb_typeof(edits) <> 'array' or jsonb_array_length(edits) > 16
     or octet_length(edits::text) > 2097152 then
    raise exception 'Invalid batch';
  end if;

  insert into public.forma_log as current_log(owner,record_key,ts,payload)
    select caller, e->>'key', (e->>'ts')::bigint, e->'value'
    from jsonb_array_elements(edits) as incoming(e)
  on conflict (owner,record_key) do update
    set ts = excluded.ts, payload = excluded.payload
    where current_log.ts < excluded.ts;

  select coalesce(jsonb_object_agg(record_key,jsonb_build_object('ts',ts,'value',payload)), '{}'::jsonb)
    into changes
    from (select record_key, ts, payload from public.forma_log
      where owner = caller and ts > coalesce((known->>record_key)::bigint,0)
      order by record_key limit 32) as delta;
  return changes;
end;
$$;
revoke all on function public.forma_sync(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.forma_sync(jsonb,jsonb) to authenticated;
commit;

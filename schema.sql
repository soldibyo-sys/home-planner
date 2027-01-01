-- 가족 앱 저장소. 가족용 공용 계정(app_metadata.family = 'home')만 읽고 쓴다.
-- app_metadata는 사용자가 스스로 바꿀 수 없으므로, 다른 사람이 가입해도 볼 수 없다.
create table public.family_plan (
  id int primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.family_state (
  kind text not null check (kind in ('checks', 'notes')),
  key text not null check (char_length(key) <= 200),
  value jsonb not null check (
    (kind = 'checks' and jsonb_typeof(value) = 'boolean') or
    (kind = 'notes' and jsonb_typeof(value) = 'string' and char_length(value #>> '{}') <= 5000)),
  updated_at timestamptz not null default now(),
  primary key (kind, key)
);
alter table public.family_plan enable row level security;
alter table public.family_state enable row level security;
revoke all on public.family_plan, public.family_state from anon, authenticated;
grant select on public.family_plan to authenticated;
grant select, insert, update on public.family_state to authenticated;

create policy "family reads plan" on public.family_plan for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'family') = 'home');
create policy "family reads state" on public.family_state for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'family') = 'home');
create policy "family adds state" on public.family_state for insert to authenticated
  with check ((select auth.jwt() -> 'app_metadata' ->> 'family') = 'home');
create policy "family changes state" on public.family_state for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'family') = 'home')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'family') = 'home');

create function public.family_touch() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); return new; end $$;
create trigger family_touch before update on public.family_state
  for each row execute function public.family_touch();

alter publication supabase_realtime add table public.family_state;

-- 게임 내용. 공개하지 않으므로 저장소에는 올리지 않고 여기에만 둔다. name은 app.js의 PLAY와 같다.
create table public.family_games (
  name text primary key check (name in ('game', 'door', 'pull')),
  html text not null,
  updated_at timestamptz not null default now()
);
alter table public.family_games enable row level security;
revoke all on public.family_games from anon, authenticated;
grant select on public.family_games to authenticated;
create policy "family reads games" on public.family_games for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'family') = 'home');

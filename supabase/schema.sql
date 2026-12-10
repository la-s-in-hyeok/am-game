-- =====================================================================
--  AM 임원 게임 — am-attendance Supabase 프로젝트에 '따로' 더하는 표·함수
--  이름이 모두 game_ 로 시작하고, 출석부(am_) 표·함수는 건드리지 않아요.
--  SQL Editor 에 통째로 넣고 Run 하면 돼요 (여러 번 넣어도 괜찮아요).
-- =====================================================================

create table if not exists public.game_players (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(name) between 1 and 12),
  created_at timestamptz not null default now()
);

create table if not exists public.game_events (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 40),
  game       text not null check (game in ('ten', 'reaction', 'order', 'center')),
  created_by uuid references public.game_players(id),
  created_at timestamptz not null default now(),
  done_at    timestamptz
);

create table if not exists public.game_tasks (
  id        uuid primary key default gen_random_uuid(),
  event_id  uuid not null references public.game_events(id) on delete cascade,
  ord       integer not null,
  title     text not null check (char_length(title) between 1 and 40),
  assignee  uuid references public.game_players(id),
  picked_at timestamptz
);
create index if not exists game_tasks_event_idx on public.game_tasks(event_id);

create table if not exists public.game_scores (
  event_id   uuid not null references public.game_events(id) on delete cascade,
  player_id  uuid not null references public.game_players(id),
  score      double precision not null check (score >= 0 and score < 10000000),
  detail     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default clock_timestamp(),
  primary key (event_id, player_id)
);

alter table public.game_players enable row level security;
alter table public.game_events  enable row level security;
alter table public.game_tasks   enable row level security;
alter table public.game_scores  enable row level security;

-- 표는 직접 못 읽고 못 써요. 아래 game_ 함수로만 다뤄요.
revoke all on table public.game_players, public.game_events, public.game_tasks, public.game_scores
  from public, anon, authenticated;

-- ---------------------------------------------------------------------
--  내부 도우미
-- ---------------------------------------------------------------------

-- 임원 수 (한 행사에서 이만큼 게임을 해야 순위가 나와요)
create or replace function public.game__members()
returns integer language sql immutable as $$ select 5 $$;

create or replace function public.game__player_ok(p_me uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_me is null or not exists (select 1 from game_players where id = p_me) then
    raise exception 'GAME_WHO' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.game__clean_title(p_title text)
returns text language plpgsql immutable as $$
declare v text := btrim(coalesce(p_title, ''));
begin
  if char_length(v) < 1 or char_length(v) > 40 then
    raise exception 'GAME_TITLE' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

create or replace function public.game__clean_tasks(p_tasks text[])
returns text[] language plpgsql immutable as $$
declare
  v_out text[] := '{}';
  v     text;
begin
  foreach v in array coalesce(p_tasks, '{}'::text[]) loop
    v := btrim(coalesce(v, ''));
    if v <> '' then
      if char_length(v) > 40 then
        raise exception 'GAME_TASK_LONG' using errcode = 'P0001';
      end if;
      v_out := v_out || v;
    end if;
  end loop;
  if cardinality(v_out) < 1 or cardinality(v_out) > public.game__members() then
    raise exception 'GAME_TASK_COUNT' using errcode = 'P0001';
  end if;
  return v_out;
end;
$$;

-- 지금 할 일을 고를 사람 (없으면 null)
--  순위: 점수 낮은 순, 같으면 먼저 끝낸 순
--  할 일이 k 개면 아래쪽 k 명이 맡고, 그중 순위 높은 사람부터 골라요
create or replace function public.game__next_picker(p_event uuid)
returns uuid language sql stable security definer set search_path = public as $$
  with r as (
    select s.player_id, row_number() over (order by s.score, s.created_at) as rn
      from game_scores s where s.event_id = p_event
  ), k as (
    select count(*) as n from game_tasks where event_id = p_event
  )
  select r.player_id
    from r, k
   where (select count(*) from r) >= public.game__members()
     and r.rn > public.game__members() - k.n
     and not exists (select 1 from game_tasks t where t.event_id = p_event and t.assignee = r.player_id)
     and exists (select 1 from game_tasks t where t.event_id = p_event and t.assignee is null)
   order by r.rn
   limit 1
$$;

-- 남은 할 일이 하나면 마지막 사람에게 주고, 다 나눠지면 끝 표시
create or replace function public.game__advance(p_event uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_left integer;
  v_next uuid;
begin
  if (select count(*) from game_scores where event_id = p_event) < public.game__members() then
    return;
  end if;
  select count(*) into v_left from game_tasks where event_id = p_event and assignee is null;
  if v_left = 1 then
    v_next := public.game__next_picker(p_event);
    if v_next is not null then
      update game_tasks set assignee = v_next, picked_at = clock_timestamp()
       where event_id = p_event and assignee is null;
      v_left := 0;
    end if;
  end if;
  if v_left = 0 then
    update game_events set done_at = coalesce(done_at, clock_timestamp()) where id = p_event;
  end if;
end;
$$;

create or replace function public.game__event_json(e public.game_events, p_me uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_n integer;
begin
  select count(*) into v_n from game_scores where event_id = e.id;
  return jsonb_build_object(
    'id', e.id,
    'title', e.title,
    'game', e.game,
    'created_by', e.created_by,
    'created_at', e.created_at,
    'done_at', e.done_at,
    'tasks', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'assignee', t.assignee) order by t.ord), '[]'::jsonb)
                from game_tasks t where t.event_id = e.id),
    'played', (select coalesce(jsonb_agg(s.player_id order by s.created_at), '[]'::jsonb)
                 from game_scores s where s.event_id = e.id),
    -- 모두 끝나기 전에는 내 점수만 보여요. 다 끝나면 순위 순서로 전부
    'scores', (select coalesce(jsonb_agg(jsonb_build_object('player', s.player_id, 'score', s.score, 'detail', s.detail)
                                         order by s.score, s.created_at), '[]'::jsonb)
                 from game_scores s
                where s.event_id = e.id and (v_n >= public.game__members() or s.player_id = p_me)),
    'next', case when v_n >= public.game__members() and e.done_at is null then public.game__next_picker(e.id) end
  );
end;
$$;

-- ---------------------------------------------------------------------
--  앱에서 부르는 함수
-- ---------------------------------------------------------------------

create or replace function public.game_state(p_me uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'members', public.game__members(),
    'players', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.created_at), '[]'::jsonb)
                  from game_players p),
    'events', (select coalesce(jsonb_agg(public.game__event_json(e, p_me) order by e.created_at desc), '[]'::jsonb)
                 from game_events e)
  )
$$;

-- 새 닉네임 (이미 있는 이름이면 그 사람으로)
create or replace function public.game_join(p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_id   uuid;
begin
  if char_length(v_name) < 1 or char_length(v_name) > 12 then
    raise exception 'GAME_NAME' using errcode = 'P0001';
  end if;
  lock table game_players in share row exclusive mode;
  select id into v_id from game_players where name = v_name;
  if found then
    return v_id;
  end if;
  if (select count(*) from game_players) >= public.game__members() then
    raise exception 'GAME_PLAYERS_FULL' using errcode = 'P0001';
  end if;
  insert into game_players(name) values (v_name) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.game_create_event(p_me uuid, p_title text, p_tasks text[])
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_title text;
  v_tasks text[];
  v_id    uuid;
  v_games text[] := array['ten', 'reaction', 'order', 'center'];
begin
  perform public.game__player_ok(p_me);
  v_title := public.game__clean_title(p_title);
  v_tasks := public.game__clean_tasks(p_tasks);
  insert into game_events(title, game, created_by)
  values (v_title, v_games[1 + floor(random() * cardinality(v_games))::int], p_me)
  returning id into v_id;
  insert into game_tasks(event_id, ord, title)
  select v_id, t.ord, t.title from unnest(v_tasks) with ordinality as t(title, ord);
  return v_id;
end;
$$;

-- 아무도 게임을 안 했을 때만 고칠 수 있어요
create or replace function public.game_update_event(p_me uuid, p_event uuid, p_title text, p_tasks text[])
returns void language plpgsql security definer set search_path = public as $$
declare
  v_title text;
  v_tasks text[];
begin
  perform public.game__player_ok(p_me);
  v_title := public.game__clean_title(p_title);
  v_tasks := public.game__clean_tasks(p_tasks);
  perform 1 from game_events where id = p_event for update;
  if not found then
    raise exception 'GAME_NO_EVENT' using errcode = 'P0001';
  end if;
  if exists (select 1 from game_scores where event_id = p_event) then
    raise exception 'GAME_STARTED' using errcode = 'P0001';
  end if;
  update game_events set title = v_title where id = p_event;
  delete from game_tasks where event_id = p_event;
  insert into game_tasks(event_id, ord, title)
  select p_event, t.ord, t.title from unnest(v_tasks) with ordinality as t(title, ord);
end;
$$;

create or replace function public.game_delete_event(p_me uuid, p_event uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.game__player_ok(p_me);
  perform 1 from game_events where id = p_event for update;
  if not found then
    return;
  end if;
  if exists (select 1 from game_scores where event_id = p_event) then
    raise exception 'GAME_STARTED' using errcode = 'P0001';
  end if;
  delete from game_events where id = p_event;
end;
$$;

-- 게임 결과 (한 사람당 한 번)
create or replace function public.game_submit(p_me uuid, p_event uuid, p_score double precision, p_detail jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.game__player_ok(p_me);
  if p_score is null or p_score < 0 or p_score >= 10000000 or p_score <> p_score then
    raise exception 'GAME_SCORE' using errcode = 'P0001';
  end if;
  if p_detail is null or jsonb_typeof(p_detail) <> 'object' or octet_length(p_detail::text) > 1000 then
    raise exception 'GAME_SCORE' using errcode = 'P0001';
  end if;
  perform 1 from game_events where id = p_event for update;
  if not found then
    raise exception 'GAME_NO_EVENT' using errcode = 'P0001';
  end if;
  if exists (select 1 from game_scores where event_id = p_event and player_id = p_me) then
    raise exception 'GAME_ALREADY' using errcode = 'P0001';
  end if;
  if (select count(*) from game_scores where event_id = p_event) >= public.game__members() then
    raise exception 'GAME_EVENT_FULL' using errcode = 'P0001';
  end if;
  insert into game_scores(event_id, player_id, score, detail) values (p_event, p_me, p_score, p_detail);
  perform public.game__advance(p_event);
end;
$$;

-- 할 일 고르기 (내 차례일 때만)
create or replace function public.game_pick(p_me uuid, p_event uuid, p_task uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.game__player_ok(p_me);
  perform 1 from game_events where id = p_event for update;
  if not found then
    raise exception 'GAME_NO_EVENT' using errcode = 'P0001';
  end if;
  if public.game__next_picker(p_event) is distinct from p_me then
    raise exception 'GAME_NOT_TURN' using errcode = 'P0001';
  end if;
  update game_tasks set assignee = p_me, picked_at = clock_timestamp()
   where id = p_task and event_id = p_event and assignee is null;
  if not found then
    raise exception 'GAME_TASK_TAKEN' using errcode = 'P0001';
  end if;
  perform public.game__advance(p_event);
end;
$$;

-- ---------------------------------------------------------------------
--  권한: 앱(anon)에게는 game_ 함수만 열어 줘요
-- ---------------------------------------------------------------------
revoke all on function public.game__members()                              from public, anon, authenticated;
revoke all on function public.game__player_ok(uuid)                        from public, anon, authenticated;
revoke all on function public.game__clean_title(text)                      from public, anon, authenticated;
revoke all on function public.game__clean_tasks(text[])                    from public, anon, authenticated;
revoke all on function public.game__next_picker(uuid)                      from public, anon, authenticated;
revoke all on function public.game__advance(uuid)                          from public, anon, authenticated;
revoke all on function public.game__event_json(public.game_events, uuid)   from public, anon, authenticated;

revoke all on function public.game_state(uuid)                                       from public, anon, authenticated;
revoke all on function public.game_join(text)                                        from public, anon, authenticated;
revoke all on function public.game_create_event(uuid, text, text[])                  from public, anon, authenticated;
revoke all on function public.game_update_event(uuid, uuid, text, text[])            from public, anon, authenticated;
revoke all on function public.game_delete_event(uuid, uuid)                          from public, anon, authenticated;
revoke all on function public.game_submit(uuid, uuid, double precision, jsonb)       from public, anon, authenticated;
revoke all on function public.game_pick(uuid, uuid, uuid)                            from public, anon, authenticated;

grant execute on function public.game_state(uuid)                                    to anon, authenticated;
grant execute on function public.game_join(text)                                     to anon, authenticated;
grant execute on function public.game_create_event(uuid, text, text[])               to anon, authenticated;
grant execute on function public.game_update_event(uuid, uuid, text, text[])         to anon, authenticated;
grant execute on function public.game_delete_event(uuid, uuid)                       to anon, authenticated;
grant execute on function public.game_submit(uuid, uuid, double precision, jsonb)    to anon, authenticated;
grant execute on function public.game_pick(uuid, uuid, uuid)                         to anon, authenticated;

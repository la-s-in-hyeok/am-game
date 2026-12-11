# 임원 게임

AM청년회 임원 5명이 행사 할 일을 미니게임 순위로 나누는 페이지.

- 주소: https://la-s-in-hyeok.github.io/am-game/
- 서버: Supabase `am-attendance` 프로젝트의 `game_` 표·함수 (`supabase/schema.sql`). 출석부 표와 따로.
- 게임은 행사를 만드는 사람이 4개 중에서 고른다.

## 고치기·배포

```bash
npm install
npm run build   # .env 에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (출석부와 같은 anon 키)
```

`dist` 를 `gh-pages` 브랜치에 올린다. 서버를 바꿨으면 `supabase/schema.sql` 을 SQL Editor 에서 다시 Run.

## 이름 (SQL Editor)

임원 5명 이름은 서버에 직접 넣어 둔다(저장소에는 없음). 페이지에서는 이름을 누르기만 한다.

```sql
insert into public.game_players(name, created_at) values
  ('이름1', now()), ('이름2', now() + interval '1 second'), ('이름3', now() + interval '2 seconds'),
  ('이름4', now() + interval '3 seconds'), ('이름5', now() + interval '4 seconds');
```

임원이 바뀌면 이름만 바꾼다(기록은 그대로 그 자리에 남음):

```sql
update public.game_players set name = '새이름' where name = '옛이름';
```

## 기록 전부 지우기 (이름은 남김)

```sql
delete from public.game_events;   -- 할 일·점수도 같이 지워짐
```

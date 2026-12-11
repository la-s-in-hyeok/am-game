# 임원 게임

AM청년회 임원 5명이 행사 할 일을 미니게임 순위로 나누는 페이지.

- 주소: https://la-s-in-hyeok.github.io/am-game/
- 서버: Supabase `am-attendance` 프로젝트의 `game_` 표·함수 (`supabase/schema.sql`). 출석부 표와 따로.

## 고치기·배포

```bash
npm install
npm run build   # .env 에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (출석부와 같은 anon 키)
```

`dist` 를 `gh-pages` 브랜치에 올린다. 서버를 바꿨으면 `supabase/schema.sql` 을 SQL Editor 에서 다시 Run.

## 닉네임을 잘못 만들었을 때 (SQL Editor)

닉네임은 5개까지만 만들 수 있다. 오타 닉네임을 지우려면 (그 이름으로 게임하거나 행사를 만든 적이 없을 때):

```sql
delete from public.game_players where name = '잘못된이름';
```

이름만 바꾸려면:

```sql
update public.game_players set name = '새이름' where name = '옛이름';
```

## 기록 전부 지우기 (순서 지킬 것)

```sql
delete from public.game_events;   -- 할 일·점수도 같이 지워짐
delete from public.game_players;
```

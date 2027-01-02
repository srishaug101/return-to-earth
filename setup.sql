-- Return to Earth: paste this whole file into the Supabase SQL Editor and press Run.
-- It is safe to run again.
--
-- Players never touch the tables directly. Row level security is on with no
-- policies, so the public key can only call the functions below.

create table if not exists rte_rooms (
  code text primary key,
  seed bigint not null,
  minutes int not null check (minutes between 5 and 60),
  crew_count int not null check (crew_count between 1 and 20),
  started_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists rte_crews (
  code text not null references rte_rooms on delete cascade,
  number int not null,
  stage int not null default 0,
  penalty int not null default 0,
  hints int not null default 0,
  misses int not null default 0,
  choice int,
  finished_at timestamptz,
  primary key (code, number)
);

-- Added later: crew names, and the second at which each stage was solved.
alter table rte_crews add column if not exists name text;
alter table rte_crews add column if not exists splits int[] not null default '{}';
alter table rte_crews add column if not exists hints_used int not null default 0;

-- Added later: everyone waits together in crew 0 until the host sorts them out.
-- mode: hall (waiting), split (host shuffled people), pick (people choose their Teams room)
alter table rte_rooms add column if not exists mode text not null default 'hall';
alter table rte_rooms drop constraint if exists rte_rooms_crew_count_check;
alter table rte_rooms add constraint rte_rooms_crew_count_check check (crew_count between 0 and 100);

-- Anyone with an account can host. Players never need one.
-- One set of rooms serves every game on the site; this says which game a room is for.
alter table rte_rooms add column if not exists game text not null default 'return-to-earth';
alter table rte_rooms add column if not exists owner uuid references auth.users on delete cascade;
alter table rte_rooms add column if not exists closed boolean not null default false;
alter table rte_rooms drop column if exists host_key;

create table if not exists rte_players (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  crew int not null,
  seat int not null,
  name text not null,
  away boolean not null default false,
  vote int,
  unique (code, crew, seat),
  foreign key (code, crew) references rte_crews (code, number) on delete cascade
);

create table if not exists rte_log (
  id bigint generated always as identity primary key,
  code text not null,
  crew int not null,
  name text not null,
  kind text not null,
  body text not null,
  foreign key (code, crew) references rte_crews (code, number) on delete cascade
);
create index if not exists rte_log_crew on rte_log (code, crew, id desc);

alter table rte_rooms enable row level security;
alter table rte_crews enable row level security;
alter table rte_players enable row level security;
alter table rte_log enable row level security;

-- Older versions of these took a crew number or a host key.
drop function if exists rte_start(text, uuid);
drop function if exists rte_reset_crews(text, uuid, text, int);
drop function if exists rte_split(text, uuid, int);
drop function if exists rte_open_rooms(text, uuid, int);
drop function if exists rte_move(text, uuid, int, int, int);
drop function if exists rte_roster(text, uuid);
drop function if exists rte_create(int, int);
drop function if exists rte_create(int);
drop function if exists rte_join(text, int, text);

create or replace function rte_need_organizer() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Log in to host'; end if;
  if not exists (select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null) then
    raise exception 'Confirm your email first. Check your inbox for the link';
  end if;
end $$;

-- Which game is this room code for? Lets one join box serve every game.
create or replace function rte_find(p_code text) returns text
language plpgsql stable security definer set search_path = public as $$
declare g text;
begin
  select game into g from rte_rooms where code = p_code and not closed;
  if g is null then raise exception 'There is no open room with that code'; end if;
  return g;
end $$;

-- Host: the room this organizer has open, if any, so they can return to it on any device.
create or replace function rte_my_room() returns text
language plpgsql stable security definer set search_path = public as $$
begin
  perform rte_need_organizer();
  return (select code from rte_rooms where owner = auth.uid() and not closed
    and created_at > now() - interval '12 hours' order by created_at desc limit 1);
end $$;

create or replace function rte_close(p_code text) returns void
language sql security definer set search_path = public as $$
  update rte_rooms set closed = true where code = p_code and owner = auth.uid();
$$;

-- Host: open a room. Rooms older than two days are cleared out here.
create or replace function rte_create(p_minutes int, p_game text default 'return-to-earth') returns json
language plpgsql security definer set search_path = public as $$
declare r rte_rooms; letters text := 'BCDFGHJKLMNPQRSTVWXZ'; c text;
begin
  perform rte_need_organizer();
  if (select count(*) from rte_rooms where owner = auth.uid() and created_at > now() - interval '1 day') >= 30 then
    raise exception 'You have opened a lot of rooms today. Try again tomorrow';
  end if;
  delete from rte_rooms where created_at < now() - interval '2 days';
  loop
    c := '';
    for i in 1..5 loop c := c || substr(letters, 1 + floor(random() * 20)::int, 1); end loop;
    exit when not exists (select 1 from rte_rooms where code = c);
  end loop;
  insert into rte_rooms (code, seed, minutes, crew_count, owner, game)
    values (c, floor(random() * 4294967295)::bigint, p_minutes, 0, auth.uid(), left(p_game, 40)) returning * into r;
  insert into rte_crews (code, number) values (c, 0);
  return json_build_object('code', r.code);
end $$;

create or replace function rte_start(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from rte_players where code = p_code and crew > 0) then
    raise exception 'Put people into crews first';
  end if;
  update rte_rooms set started_at = now()
    where code = p_code and owner = auth.uid() and started_at is null;
end $$;

-- Next free seat in a crew. The caller holds the room lock.
create or replace function rte_free_seat(p_code text, p_crew int) returns int
language plpgsql security definer set search_path = public as $$
declare n int; top int;
begin
  if not exists (select 1 from rte_crews where code = p_code and number = p_crew) then
    raise exception 'There is no crew with that number';
  end if;
  select count(*), coalesce(max(seat), -1) into n, top from rte_players where code = p_code and crew = p_crew;
  if p_crew > 0 and n >= 10 then raise exception 'That crew is full. Crews hold 10 people'; end if;
  if n >= 300 then raise exception 'This room is full'; end if;
  return top + 1;
end $$;

-- Everyone joins the same way. Latecomers go straight to the smallest crew.
create or replace function rte_join(p_code text, p_name text) returns json
language plpgsql security definer set search_path = public as $$
declare r rte_rooms; c int := 0; new_id uuid; n text := left(trim(p_name), 24);
begin
  if n = '' then raise exception 'Enter your name'; end if;
  select * into r from rte_rooms where code = p_code for update;
  if not found or r.closed then raise exception 'There is no open room with that code'; end if;
  if r.mode = 'split' then
    select k.number into c from rte_crews k left join rte_players p on p.code = k.code and p.crew = k.number
      where k.code = p_code and k.number > 0 and k.finished_at is null
      group by k.number having count(p.id) < 10 order by count(p.id), k.number limit 1;
    if c is null then raise exception 'Every crew is full. Ask your host to make room'; end if;
  end if;
  insert into rte_players (code, crew, seat, name) values (p_code, c, rte_free_seat(p_code, c), n) returning id into new_id;
  return json_build_object('id', new_id);
end $$;

-- Send everyone back to the waiting room and set out fresh, empty crews.
create or replace function rte_reset_crews(p_code text, p_mode text, p_count int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from rte_rooms where code = p_code and owner = auth.uid() and started_at is null for update;
  if not found then raise exception 'Crews can only be changed by the host, before the mission starts'; end if;
  if p_count not between 1 and 100 then raise exception 'That makes too many crews. The most is 100'; end if;
  -- Two steps, so no two people hold the same seat along the way.
  update rte_players p set crew = 0, seat = -1000000 - o.n, vote = null, away = false
    from (select id, row_number() over (order by random()) n from rte_players where code = p_code) o where p.id = o.id;
  update rte_players set seat = -seat - 1000001 where code = p_code;
  delete from rte_crews where code = p_code and number > 0;
  insert into rte_crews (code, number) select p_code, k from generate_series(1, p_count) k;
  update rte_rooms set mode = p_mode, crew_count = p_count where code = p_code;
end $$;

-- Host: shuffle everyone into even crews of about p_size.
create or replace function rte_split(p_code text, p_size int) returns void
language plpgsql security definer set search_path = public as $$
declare n int; k int;
begin
  perform 1 from rte_rooms where code = p_code for update;
  select count(*) into n from rte_players where code = p_code;
  if n = 0 then raise exception 'Nobody has joined yet'; end if;
  k := least(ceil(n::numeric / greatest(2, least(10, p_size)))::int, greatest(1, n / 2));
  perform rte_reset_crews(p_code, 'split', k);
  update rte_players set crew = seat % k + 1, seat = seat / k where code = p_code;
end $$;

-- Host: Teams already split people up, so let them say which room they are in.
create or replace function rte_open_rooms(p_code text, p_count int) returns void
language plpgsql security definer set search_path = public as $$
begin perform rte_reset_crews(p_code, 'pick', p_count); end $$;

create or replace function rte_pick(p_id uuid, p_crew int) returns void
language plpgsql security definer set search_path = public as $$
declare p rte_players;
begin
  select * into p from rte_players where id = p_id;
  perform 1 from rte_rooms where code = p.code and mode = 'pick' for update;
  if not found or p.crew = p_crew or p_crew < 1 then return; end if;
  update rte_players set crew = p_crew, seat = rte_free_seat(p.code, p_crew), vote = null where id = p_id;
end $$;

-- Host: move one person to another crew.
create or replace function rte_move(p_code text, p_from int, p_seat int, p_to int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from rte_rooms where code = p_code and owner = auth.uid() for update;
  if not found or p_from = p_to or p_to < 1 then return; end if;
  update rte_players set crew = p_to, seat = rte_free_seat(p_code, p_to), vote = null, away = false
    where code = p_code and crew = p_from and seat = p_seat;
end $$;

-- Host: who is in which crew.
create or replace function rte_roster(p_code text) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('crew', p.crew, 'seat', p.seat, 'name', p.name) order by p.crew, p.seat), '[]'::json)
  from rte_players p join rte_rooms r on r.code = p.code where r.code = p_code and r.owner = auth.uid();
$$;

-- Everything a screen needs. p_crew is null for the host.
create or replace function rte_state(p_code text, p_crew int) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'code', r.code, 'seed', r.seed, 'minutes', r.minutes, 'mode', r.mode,
    'waiting', (select count(*) from rte_players w where w.code = r.code and w.crew = 0),
    'elapsed', extract(epoch from now() - r.started_at),
    'race', coalesce((select json_agg(json_build_object(
        'number', c.number, 'name', c.name, 'splits', c.splits, 'stage', c.stage, 'penalty', c.penalty, 'misses', c.misses,
        'hints', c.hints, 'hints_used', c.hints_used + c.hints, 'choice', c.choice,
        'finished', extract(epoch from c.finished_at - r.started_at),
        'size', (select count(*) from rte_players p where p.code = c.code and p.crew = c.number)
      ) order by c.number) from rte_crews c where c.code = r.code and c.number > 0), '[]'::json),
    'players', coalesce((select json_agg(json_build_object(
        'seat', seat, 'name', name, 'away', away, 'vote', vote) order by seat)
      -- A full waiting room is long, so it sends only the newest arrivals. 'waiting' has the total.
      from (select seat, name, away, vote from rte_players where code = r.code and crew = p_crew order by seat desc limit 60) q), '[]'::json),
    'log', coalesce((select json_agg(l order by l.id) from (
        select id, name, kind, body from rte_log
        where code = r.code and crew = p_crew order by id desc limit 60) l), '[]'::json)
  ) from rte_rooms r where r.code = p_code;
$$;

-- What one player sees, including which crew they are in now.
create or replace function rte_view(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select (rte_state(p.code, p.crew)::jsonb || jsonb_build_object('me', jsonb_build_object('crew', p.crew, 'seat', p.seat)))::json
  from rte_players p where p.id = p_id;
$$;

-- Is this crew still flying? Locks the crew so two answers cannot collide.
create or replace function rte_active(p rte_players) returns rte_crews
language plpgsql security definer set search_path = public as $$
declare c rte_crews; r rte_rooms;
begin
  select * into c from rte_crews where code = p.code and number = p.crew for update;
  select * into r from rte_rooms where code = p.code;
  if p.crew = 0 or r.started_at is null or c.finished_at is not null
    or extract(epoch from now() - r.started_at) + c.penalty >= r.minutes * 60 then return null; end if;
  return c;
end $$;

create or replace function rte_say(p_id uuid, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare p rte_players;
begin
  select * into p from rte_players where id = p_id;
  if p.id is null or trim(p_body) = '' then return; end if;
  insert into rte_log (code, crew, name, kind, body) values (p.code, p.crew, p.name, 'say', left(trim(p_body), 280));
end $$;

-- Anyone aboard can name or rename the crew.
create or replace function rte_name(p_id uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare p rte_players; n text := left(trim(p_name), 24);
begin
  select * into p from rte_players where id = p_id;
  if p.id is null or p.crew = 0 or n = '' then return; end if;
  update rte_crews set name = n where code = p.code and number = p.crew and name is distinct from n;
  if found then
    insert into rte_log (code, crew, name, kind, body) values (p.code, p.crew, p.name, 'note', 'named the crew ' || n || '.');
  end if;
end $$;

create or replace function rte_answer(p_id uuid, p_stage int, p_ok boolean, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare p rte_players; c rte_crews;
begin
  select * into p from rte_players where id = p_id;
  c := rte_active(p);
  if c.code is null or c.stage <> p_stage or p_stage > 2 then return; end if;
  if p_ok then
    update rte_crews set stage = stage + 1, hints = 0, hints_used = hints_used + hints,
      splits = splits || (select extract(epoch from now() - started_at)::int from rte_rooms where code = p.code)
      where code = p.code and number = p.crew;
  else
    update rte_crews set penalty = penalty + 45, misses = misses + 1 where code = p.code and number = p.crew;
  end if;
  insert into rte_log (code, crew, name, kind, body)
    values (p.code, p.crew, p.name, case when p_ok then 'right' else 'wrong' end, left(p_body, 280));
end $$;

create or replace function rte_hint(p_id uuid, p_stage int, p_seen int) returns void
language plpgsql security definer set search_path = public as $$
declare p rte_players; c rte_crews;
begin
  select * into p from rte_players where id = p_id;
  c := rte_active(p);
  if c.code is null or c.stage <> p_stage or c.hints <> p_seen then return; end if;
  update rte_crews set hints = hints + 1, penalty = penalty + 60 where code = p.code and number = p.crew;
  insert into rte_log (code, crew, name, kind, body) values (p.code, p.crew, p.name, 'hint', 'asked for a hint. That cost 1 minute.');
end $$;

-- If more than half of the people still playing agree on a site, it locks for good.
create or replace function rte_tally(p rte_players) returns void
language plpgsql security definer set search_path = public as $$
declare winner int;
begin
  select vote into winner from rte_players
    where code = p.code and crew = p.crew and not away and vote is not null
    group by vote
    having count(*) * 2 > (select count(*) from rte_players where code = p.code and crew = p.crew and not away);
  if winner is not null then
    update rte_crews set choice = winner, finished_at = now(), stage = 4 where code = p.code and number = p.crew;
  end if;
end $$;

create or replace function rte_vote(p_id uuid, p_site int) returns void
language plpgsql security definer set search_path = public as $$
declare p rte_players; c rte_crews;
begin
  select * into p from rte_players where id = p_id;
  c := rte_active(p);
  if c.code is null or c.stage <> 3 or p_site not between 0 and 20 then return; end if;
  update rte_players set vote = p_site where id = p_id;
  perform rte_tally(p);
end $$;

-- Someone dropped off the call: their cards are dealt to everyone else.
create or replace function rte_away(p_id uuid, p_seat int, p_away boolean) returns void
language plpgsql security definer set search_path = public as $$
declare p rte_players; c rte_crews;
begin
  select * into p from rte_players where id = p_id;
  if p.id is null or (p_away and p.seat = p_seat) then return; end if;
  c := rte_active(p);
  update rte_players set away = p_away where code = p.code and crew = p.crew and seat = p_seat;
  if c.code is not null and c.stage = 3 then perform rte_tally(p); end if;
end $$;

-- Internal helpers are not callable from the website.
revoke execute on function rte_active(rte_players) from public;
revoke execute on function rte_tally(rte_players) from public;
revoke execute on function rte_free_seat(text, int) from public;
revoke execute on function rte_reset_crews(text, text, int) from public;
do $$ begin
  revoke execute on function rte_active(rte_players) from anon, authenticated;
  revoke execute on function rte_tally(rte_players) from anon, authenticated;
  revoke execute on function rte_free_seat(text, int) from anon, authenticated;
  revoke execute on function rte_reset_crews(text, text, int) from anon, authenticated;
  revoke execute on function rte_need_organizer() from anon, authenticated;
  -- Hosting needs a login.
  revoke execute on function rte_create(int, text), rte_my_room(), rte_close(text), rte_start(text), rte_split(text, int),
    rte_open_rooms(text, int), rte_move(text, int, int, int), rte_roster(text) from public, anon;
  grant execute on function rte_create(int, text), rte_my_room(), rte_close(text), rte_start(text), rte_split(text, int),
    rte_open_rooms(text, int), rte_move(text, int, int, int), rte_roster(text) to authenticated;
  -- Players only need a room code.
  grant execute on function rte_find(text), rte_join(text, text), rte_pick(uuid, int), rte_view(uuid), rte_state(text, int),
    rte_say(uuid, text), rte_name(uuid, text), rte_answer(uuid, int, boolean, text), rte_hint(uuid, int, int),
    rte_vote(uuid, int), rte_away(uuid, int, boolean) to anon, authenticated;
end $$;
revoke execute on function rte_need_organizer() from public;

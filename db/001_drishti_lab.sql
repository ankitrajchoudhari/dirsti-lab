-- DRISHTI Lab: isolated schema inside CyberRaksha. Touches nothing outside drishti_lab + one public RPC.
create schema if not exists drishti_lab;
revoke all on schema drishti_lab from public, anon, authenticated;

create table drishti_lab.config(
  id int primary key default 1 check (id = 1),
  pin_hash text not null
);
create table drishti_lab.hosts(
  token_hash text primary key,
  expires timestamptz not null
);
create table drishti_lab.rooms(
  id uuid primary key default gen_random_uuid(),
  code text not null,
  status text not null default 'open' check (status in ('open','ended')),
  locked boolean not null default false,
  live int not null default -1,
  created timestamptz not null default now(),
  ended timestamptz
);
create unique index rooms_open_code on drishti_lab.rooms(code) where status = 'open';
create table drishti_lab.seats(
  room_id uuid not null references drishti_lab.rooms(id) on delete cascade,
  roll int not null check (roll between 1 and 40),
  name text not null,
  name_key text not null,
  device text not null,
  key text not null,
  plan jsonb not null,
  done int[] not null default '{}',
  tries int not null default 0,
  activity int not null default -1,
  reading text not null default '',
  stamp_id text,
  stamp_date text,
  joined timestamptz not null default now(),
  seen timestamptz not null default now(),
  last_nonce text,
  last_result jsonb,
  primary key (room_id, roll)
);
create table drishti_lab.fails(
  who text not null,
  at timestamptz not null default now()
);
create index fails_who_at on drishti_lab.fails(who, at);
create table drishti_lab.answer_key(
  lesson int not null,
  q int not null,
  correct int not null,
  primary key (lesson, q)
);

alter table drishti_lab.config enable row level security;
alter table drishti_lab.hosts enable row level security;
alter table drishti_lab.rooms enable row level security;
alter table drishti_lab.seats enable row level security;
alter table drishti_lab.fails enable row level security;
alter table drishti_lab.answer_key enable row level security;
revoke all on all tables in schema drishti_lab from public, anon, authenticated;

-- Correct option = index in the ORIGINAL (unshuffled) option list. Texts live in the client; answers only here.
insert into drishti_lab.answer_key(lesson,q,correct) values
 (0,0,1),(0,1,0),(0,2,1),(0,3,1),(0,4,0),(0,5,1),(0,6,1),(0,7,0),
 (1,0,2),(1,1,0),(1,2,0),
 (2,0,0),(2,1,0),(2,2,1),
 (3,0,1),(3,1,0),(3,2,0),
 (4,0,2),(4,1,0),(4,2,0),
 (5,0,0),(5,1,1),(5,2,0);

create function drishti_lab._perm(n int) returns jsonb language sql volatile set search_path = '' as $$
  select jsonb_agg(x order by random()) from generate_series(0, n - 1) x
$$;

-- Random plan per student: goals + which questions + option order.
create function drishti_lab._plan() returns jsonb language plpgsql volatile set search_path = '' as $$
declare qs jsonb := '[]'; first jsonb;
begin
  select jsonb_agg(jsonb_build_array(x, drishti_lab._perm(3))) into first
    from (select x from generate_series(0, 7) x order by random() limit 3) s;
  qs := jsonb_build_array(first);
  for i in 1..5 loop
    qs := qs || jsonb_build_array(jsonb_build_array(jsonb_build_array(floor(random() * 3)::int, drishti_lab._perm(3))));
  end loop;
  return jsonb_build_object(
    'g', jsonb_build_array(
      (array[1.5, 2, 2.5, 3, 3.5, 4])[1 + floor(random() * 6)::int],
      0,
      1 + floor(random() * 3)::int,
      0,
      2 + floor(random() * 4)::int,
      6 + floor(random() * 5)::int),
    'q', qs);
end $$;

create function drishti_lab._grade(i int, v jsonb, g jsonb) returns boolean language plpgsql immutable set search_path = '' as $$
declare a numeric; b numeric; c numeric; d numeric; goal numeric := (g ->> i)::numeric;
begin
  if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) < 3 or jsonb_array_length(v) > 6 then return false; end if;
  begin
    a := (v ->> 0)::numeric; b := (v ->> 1)::numeric; c := (v ->> 2)::numeric; d := (v ->> 3)::numeric;
  exception when others then return false;
  end;
  if a is null or b is null or c is null then return false; end if;
  case i
    when 0 then return a = 7 and b = goal and abs(c - goal) <= 0.06 and d = 1;
    when 1 then return a > 0 and a <= 20 and b > 0 and b <= 100 and c = 1;
    when 2 then return a = goal and b between 1 and 5 and abs(c - (b - a * a / 4)) <= 0.101 and c between 0.45 and 0.85;
    when 3 then return a = 7 and b between 70 and 100 and c = 2;
    when 4 then return a = goal and b between 1 and 8 and b = trunc(b) and c = floor((180 - 18 * a) / 20) and b = c;
    when 5 then return a = goal and b = a and c = 1;
    else return false;
  end case;
end $$;

create function drishti_lab._seat_json(s drishti_lab.seats) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('no', s.roll, 'name', s.name, 'done', to_jsonb(s.done), 'tries', s.tries,
    'activity', s.activity, 'id', s.stamp_id, 'date', s.stamp_date, 'plan', s.plan)
$$;

create function drishti_lab._new_code() returns text language plpgsql volatile set search_path = '' as $$
declare c text;
begin
  loop
    c := (100000 + floor(random() * 900000)::int)::text;
    exit when not exists (select 1 from drishti_lab.rooms where code = c and status = 'open');
  end loop;
  return c;
end $$;

create function drishti_lab._host_ok(tok text) returns boolean language sql stable set search_path = '' as $$
  select tok is not null and length(tok) between 20 and 100 and exists(
    select 1 from drishti_lab.hosts
    where token_hash = encode(extensions.digest(tok, 'sha256'), 'hex') and expires > now())
$$;

create function drishti_lab._board() returns jsonb language plpgsql volatile set search_path = '' as $$
declare r drishti_lab.rooms;
begin
  select * into r from drishti_lab.rooms where status = 'open' order by created desc limit 1;
  if r.id is null then
    insert into drishti_lab.rooms(code) values (drishti_lab._new_code()) returning * into r;
  end if;
  return jsonb_build_object('ok', true, 'now', (extract(epoch from now()) * 1000)::bigint,
    'room', jsonb_build_object('id', r.id, 'code', r.code, 'locked', r.locked, 'live', r.live, 'created', r.created),
    'seats', coalesce((select jsonb_agg(jsonb_build_object('no', roll, 'name', name, 'done', to_jsonb(done),
        'tries', tries, 'activity', activity, 'reading', reading, 'id', stamp_id, 'date', stamp_date,
        'joined', (extract(epoch from joined) * 1000)::bigint,
        'idle', (extract(epoch from (now() - seen)) * 1000)::bigint) order by roll)
      from drishti_lab.seats where room_id = r.id), '[]'));
end $$;

-- Single entry point. Every outcome is a JSON object: {ok:true,...} or {ok:false,error:'code',...}.
create function public.drishti_lab(op text, a jsonb default '{}') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  r drishti_lab.rooms; s drishti_lab.seats;
  dev text := left(coalesce(nullif(a ->> 'device', ''), 'unknown'), 64);
  v_code text; v_roll int; v_name text; v_key text; tok text; n int; i int;
  wrong jsonb; res jsonb; entry jsonb; pick int; orig int;
begin
  if op is null or a is null or jsonb_typeof(a) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'bad_request');
  end if;
  if random() < 0.02 then
    delete from drishti_lab.fails where at < now() - interval '15 minutes';
    delete from drishti_lab.hosts where expires < now();
  end if;

  -- ---------- instructor ----------
  if op = 'host_login' then
    select count(*) into n from drishti_lab.fails where who in ('host:' || dev, 'host:*') and at > now() - interval '10 minutes';
    if n >= 40 then return jsonb_build_object('ok', false, 'error', 'slow_down', 'wait', 600); end if;
    if not exists (select 1 from drishti_lab.config where pin_hash = extensions.crypt(coalesce(a ->> 'pin', ''), pin_hash)) then
      insert into drishti_lab.fails(who) values ('host:' || dev), ('host:*');
      return jsonb_build_object('ok', false, 'error', 'bad_pin');
    end if;
    tok := encode(extensions.gen_random_bytes(24), 'hex');
    insert into drishti_lab.hosts values (encode(extensions.digest(tok, 'sha256'), 'hex'), now() + interval '14 hours');
    return drishti_lab._board() || jsonb_build_object('token', tok);
  end if;

  if op like 'host%' then
    if not drishti_lab._host_ok(a ->> 'token') then
      return jsonb_build_object('ok', false, 'error', 'host_expired');
    end if;
    if op = 'host_board' then return drishti_lab._board(); end if;
    if op = 'host_action' then
      perform drishti_lab._board();  -- guarantees an open room exists
      select * into r from drishti_lab.rooms where status = 'open' order by created desc limit 1 for update;
      case a ->> 'act'
        when 'lock' then update drishti_lab.rooms set locked = not locked where id = r.id;
        when 'focus' then
          i := coalesce((a ->> 'i')::int, -1);
          update drishti_lab.rooms set live = greatest(-1, least(5, i)) where id = r.id;
        when 'release' then delete from drishti_lab.seats where room_id = r.id and roll = (a ->> 'roll')::int;
        when 'end' then
          update drishti_lab.rooms set status = 'ended', ended = now() where id = r.id;
        when 'pin' then
          if length(coalesce(a ->> 'new_pin', '')) < 6 then return jsonb_build_object('ok', false, 'error', 'pin_short'); end if;
          update drishti_lab.config set pin_hash = extensions.crypt(a ->> 'new_pin', extensions.gen_salt('bf', 8));
        else return jsonb_build_object('ok', false, 'error', 'bad_request');
      end case;
      return drishti_lab._board();
    end if;
    if op = 'host_history' then
      return jsonb_build_object('ok', true, 'rooms', coalesce((select jsonb_agg(x order by x ->> 'created' desc) from (
        select jsonb_build_object('id', ro.id, 'code', ro.code, 'status', ro.status, 'created', ro.created, 'ended', ro.ended,
          'seats', coalesce((select jsonb_agg(jsonb_build_object('no', roll, 'name', name, 'done', to_jsonb(done), 'tries', tries,
             'id', stamp_id, 'date', stamp_date) order by roll) from drishti_lab.seats where room_id = ro.id), '[]')) x
        from drishti_lab.rooms ro order by ro.created desc limit 15) t), '[]'));
    end if;
    return jsonb_build_object('ok', false, 'error', 'bad_request');
  end if;

  -- ---------- student join / resume ----------
  if op = 'join' then
    select count(*) into n from drishti_lab.fails where who = 'join:' || dev and at > now() - interval '1 minute';
    if n >= 15 then return jsonb_build_object('ok', false, 'error', 'slow_down', 'wait', 60); end if;
    v_code := regexp_replace(coalesce(a ->> 'code', ''), '\D', '', 'g');
    v_name := btrim(regexp_replace(regexp_replace(coalesce(a ->> 'name', ''), '[[:cntrl:]<>"]', '', 'g'), '\s+', ' ', 'g'));
    begin v_roll := regexp_replace(coalesce(a ->> 'roll', ''), '\D', '', 'g')::int;
    exception when others then v_roll := null; end;
    if char_length(v_name) < 2 or char_length(v_name) > 36 then return jsonb_build_object('ok', false, 'error', 'bad_name'); end if;
    if v_roll is null or v_roll < 1 or v_roll > 40 then return jsonb_build_object('ok', false, 'error', 'bad_roll'); end if;
    if length(v_code) <> 6 then return jsonb_build_object('ok', false, 'error', 'bad_code'); end if;
    select * into r from drishti_lab.rooms where code = v_code and status = 'open';
    if r.id is null then
      insert into drishti_lab.fails(who) values ('join:' || dev);
      if exists (select 1 from drishti_lab.rooms where code = v_code and status = 'ended') then
        return jsonb_build_object('ok', false, 'error', 'room_ended');
      end if;
      return jsonb_build_object('ok', false, 'error', 'bad_code');
    end if;

    select * into s from drishti_lab.seats where room_id = r.id and roll = v_roll for update;
    if s.room_id is null then
      if r.locked then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
      insert into drishti_lab.seats(room_id, roll, name, name_key, device, key, plan)
        values (r.id, v_roll, v_name, lower(v_name), dev, encode(extensions.gen_random_bytes(18), 'hex'), drishti_lab._plan())
        on conflict (room_id, roll) do nothing;
      select * into s from drishti_lab.seats where room_id = r.id and roll = v_roll for update;
    end if;
    -- Resume rule: same device OR same name (case/space-insensitive) gets the same seat back with progress.
    if s.device = dev or s.name_key = lower(v_name) then
      update drishti_lab.seats set seen = now(), device = case when dev = 'unknown' then device else dev end
        where room_id = r.id and roll = v_roll returning * into s;
      return jsonb_build_object('ok', true, 'room', r.id, 'code', r.code, 'key', s.key, 'live', r.live,
        'p', drishti_lab._seat_json(s), 'resumed', s.joined < now() - interval '3 seconds');
    end if;
    insert into drishti_lab.fails(who) values ('join:' || dev);
    return jsonb_build_object('ok', false, 'error', 'seat_taken', 'hint', left(s.name, 1));
  end if;

  -- ---------- seated student ops ----------
  begin v_roll := (a ->> 'roll')::int; exception when others then v_roll := null; end;
  v_key := a ->> 'key';
  begin
    select * into s from drishti_lab.seats where room_id = (a ->> 'room')::uuid and roll = v_roll and key = v_key for update;
  exception when others then s := null;
  end;
  if s.room_id is null then
    if exists (select 1 from drishti_lab.rooms where id::text = a ->> 'room' and status = 'ended') then
      return jsonb_build_object('ok', false, 'error', 'room_ended');
    end if;
    return jsonb_build_object('ok', false, 'error', 'seat_cleared');
  end if;
  select * into r from drishti_lab.rooms where id = s.room_id;
  if r.status = 'ended' and op <> 'ping' then
    return jsonb_build_object('ok', false, 'error', 'room_ended', 'p', drishti_lab._seat_json(s));
  end if;

  if op = 'ping' then
    if r.status = 'open' then update drishti_lab.seats set seen = now() where room_id = s.room_id and roll = s.roll; end if;
    return jsonb_build_object('ok', true, 'live', r.live, 'ended', r.status = 'ended', 'p', drishti_lab._seat_json(s));
  end if;

  if op = 'leave' then
    delete from drishti_lab.seats where room_id = s.room_id and roll = s.roll;
    return jsonb_build_object('ok', true);
  end if;

  i := (a ->> 'i')::int;
  if i is null or i < 0 or i > 5 then return jsonb_build_object('ok', false, 'error', 'bad_request'); end if;

  if op = 'activity' then
    update drishti_lab.seats set activity = i, reading = left(coalesce(a ->> 'reading', ''), 80), seen = now()
      where room_id = s.room_id and roll = s.roll;
    return jsonb_build_object('ok', true, 'live', r.live);
  end if;

  if op = 'submit' then
    -- Same request retried after a network drop: return the stored answer, do not count twice.
    if a ->> 'nonce' is not null and s.last_nonce = a ->> 'nonce' and s.last_result is not null then
      return s.last_result;
    end if;
    update drishti_lab.seats set activity = i, reading = left(coalesce(a ->> 'reading', ''), 80), seen = now()
      where room_id = s.room_id and roll = s.roll;
    if not drishti_lab._grade(i, a -> 'v', s.plan -> 'g') then
      res := jsonb_build_object('ok', false, 'error', 'action');
    else
      wrong := '[]';
      n := jsonb_array_length(s.plan -> 'q' -> i);
      if jsonb_typeof(a -> 'ans') <> 'array' or jsonb_array_length(a -> 'ans') <> n then
        return jsonb_build_object('ok', false, 'error', 'bad_request');
      end if;
      for k in 0 .. n - 1 loop
        entry := s.plan -> 'q' -> i -> k;
        begin pick := (a -> 'ans' ->> k)::int; exception when others then pick := -1; end;
        orig := case when pick between 0 and 2 then (entry -> 1 ->> pick)::int else -1 end;
        if orig is null or orig <> (select correct from drishti_lab.answer_key where lesson = i and q = (entry ->> 0)::int) then
          wrong := wrong || to_jsonb(k);
        end if;
      end loop;
      if jsonb_array_length(wrong) > 0 then
        update drishti_lab.seats set tries = tries + 1 where room_id = s.room_id and roll = s.roll;
        res := jsonb_build_object('ok', false, 'error', 'answer', 'wrong', wrong);
      else
        update drishti_lab.seats set done = case when i = any(done) then done else done || i end
          where room_id = s.room_id and roll = s.roll returning * into s;
        if cardinality(s.done) >= 6 and s.stamp_id is null then
          update drishti_lab.seats set stamp_id = 'DR-' || upper(encode(extensions.gen_random_bytes(6), 'hex')),
            stamp_date = to_char(now() at time zone 'Asia/Kolkata', 'DD Mon YYYY')
            where room_id = s.room_id and roll = s.roll returning * into s;
        end if;
        select * into s from drishti_lab.seats where room_id = s.room_id and roll = s.roll;
        res := jsonb_build_object('ok', true, 'live', r.live, 'p', drishti_lab._seat_json(s));
      end if;
    end if;
    update drishti_lab.seats set last_nonce = a ->> 'nonce', last_result = res where room_id = s.room_id and roll = s.roll;
    return res;
  end if;

  return jsonb_build_object('ok', false, 'error', 'bad_request');
end $$;

revoke all on function public.drishti_lab(text, jsonb) from public;
grant execute on function public.drishti_lab(text, jsonb) to anon, authenticated;
revoke all on all functions in schema drishti_lab from public, anon, authenticated;

alter table drishti_lab.seats drop constraint if exists seats_roll_check;
alter table drishti_lab.seats alter column roll type text using roll::text;
alter table drishti_lab.seats add constraint seats_roll_format check (roll ~ '^[A-Z0-9]{3,12}$' and roll ~ '[0-9]' and roll ~ '[A-Z].*[A-Z]');

create or replace function public.drishti_lab(op text, a jsonb default '{}') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  r drishti_lab.rooms; s drishti_lab.seats;
  dev text := left(coalesce(nullif(a ->> 'device', ''), 'unknown'), 64);
  v_code text; v_roll text; v_name text; v_key text; tok text; n int; i int;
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
        when 'release' then delete from drishti_lab.seats where room_id = r.id and roll = upper(a ->> 'roll');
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
    v_roll := upper(regexp_replace(coalesce(a ->> 'roll', ''), '[^A-Za-z0-9]', '', 'g'));
    if char_length(v_name) < 2 or char_length(v_name) > 36 then return jsonb_build_object('ok', false, 'error', 'bad_name'); end if;
    if not (v_roll ~ '^[A-Z0-9]{3,12}$' and v_roll ~ '[0-9]' and v_roll ~ '[A-Z].*[A-Z]') then return jsonb_build_object('ok', false, 'error', 'bad_roll'); end if;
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
      if (select count(*) from drishti_lab.seats where room_id = r.id) >= 80 then return jsonb_build_object('ok', false, 'error', 'room_full'); end if;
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
  v_roll := upper(coalesce(a ->> 'roll', ''));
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

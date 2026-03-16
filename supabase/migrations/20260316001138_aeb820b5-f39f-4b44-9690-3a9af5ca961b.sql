-- Ensure every profile gets a wallet automatically
create or replace function public.create_wallet_for_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_wallets (user_id)
  values (new.user_id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_profile_created_create_wallet on public.profiles;
create trigger on_profile_created_create_wallet
after insert on public.profiles
for each row
execute function public.create_wallet_for_profile();

-- Backfill missing wallets
insert into public.user_wallets (user_id)
select p.user_id
from public.profiles p
left join public.user_wallets w on w.user_id = p.user_id
where w.user_id is null;

-- Track uploaded songs ownership for artist payouts
alter table public.songs
add column if not exists uploader_user_id uuid;

create index if not exists idx_songs_uploader_user_id on public.songs (uploader_user_id);

-- Artist upload records
create table if not exists public.user_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  song_id uuid,
  title text not null,
  album_name text,
  genre text,
  audio_url text not null,
  cover_url text,
  status text not null default 'live',
  stream_count integer not null default 0,
  earnings_cents integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_uploads enable row level security;

create index if not exists idx_user_uploads_user_id on public.user_uploads (user_id);
create index if not exists idx_user_uploads_song_id on public.user_uploads (song_id);

alter table public.user_uploads
add constraint user_uploads_status_check
check (status in ('draft', 'live', 'hidden'));

create policy "Users can view their own uploads"
on public.user_uploads
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can create their own uploads"
on public.user_uploads
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own uploads"
on public.user_uploads
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create or replace function public.touch_user_uploads_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_uploads_touch_updated_at on public.user_uploads;
create trigger user_uploads_touch_updated_at
before update on public.user_uploads
for each row
execute function public.touch_user_uploads_updated_at();

-- Public activity feed for community section
create table if not exists public.activity_feed (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  username text,
  song_id uuid,
  song_title text not null,
  artist_name text,
  album_art_url text,
  activity_type text not null default 'listen',
  created_at timestamptz not null default now()
);

alter table public.activity_feed enable row level security;
create index if not exists idx_activity_feed_created_at on public.activity_feed (created_at desc);
create index if not exists idx_activity_feed_user_id on public.activity_feed (user_id);

create policy "Anyone can view activity feed"
on public.activity_feed
for select
to public
using (true);

-- Reward listeners and uploaded-song artists on qualifying streams
create or replace function public.process_listening_rewards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uploader uuid;
  v_listener_reward integer := greatest(1, ceil(new.play_duration_seconds / 60.0)::int);
  v_artist_reward integer := greatest(2, ceil(new.play_duration_seconds / 30.0)::int);
  v_song_title text;
  v_artist_name text;
  v_album_art text;
  v_username text;
begin
  -- Listener reward
  insert into public.earnings_log (user_id, amount_cents, song_id, type)
  values (new.user_id, v_listener_reward, new.song_id, 'listen');

  insert into public.user_wallets (user_id, balance_cents)
  values (new.user_id, v_listener_reward)
  on conflict (user_id)
  do update set
    balance_cents = public.user_wallets.balance_cents + excluded.balance_cents,
    updated_at = now();

  -- Artist reward when song was uploaded by a user
  select s.uploader_user_id, s.title, a.name, s.album_art_url
  into v_uploader, v_song_title, v_artist_name, v_album_art
  from public.songs s
  left join public.artists a on a.id = s.artist_id
  where s.id = new.song_id;

  if v_uploader is not null and v_uploader <> new.user_id then
    insert into public.earnings_log (user_id, amount_cents, song_id, type)
    values (v_uploader, v_artist_reward, new.song_id, 'stream');

    insert into public.user_wallets (user_id, balance_cents)
    values (v_uploader, v_artist_reward)
    on conflict (user_id)
    do update set
      balance_cents = public.user_wallets.balance_cents + excluded.balance_cents,
      updated_at = now();

    update public.user_uploads
    set
      stream_count = stream_count + 1,
      earnings_cents = earnings_cents + v_artist_reward,
      updated_at = now()
    where song_id = new.song_id;
  end if;

  -- Public activity feed entry
  select p.username into v_username
  from public.profiles p
  where p.user_id = new.user_id
  limit 1;

  insert into public.activity_feed (user_id, username, song_id, song_title, artist_name, album_art_url, activity_type, created_at)
  values (
    new.user_id,
    coalesce(v_username, 'Listener'),
    new.song_id,
    coalesce(v_song_title, 'Unknown song'),
    coalesce(v_artist_name, 'Unknown artist'),
    v_album_art,
    'listen',
    new.played_at
  );

  return new;
end;
$$;

drop trigger if exists listening_history_process_rewards on public.listening_history;
create trigger listening_history_process_rewards
after insert on public.listening_history
for each row
when (new.play_duration_seconds >= 30)
execute function public.process_listening_rewards();
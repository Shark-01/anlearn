-- AnLearn foundation schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Learner',
  avatar_url text,
  timezone text not null default 'Asia/Ho_Chi_Minh',
  created_at timestamptz not null default now()
);

create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'AnLearn Study Group',
  owner_id uuid not null references auth.users(id) on delete restrict,
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(8),'hex'),1,10)),
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  primary key (group_id,user_id)
);

-- Automatically enroll the creator as the group's owner.
create or replace function public.add_group_owner() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.group_members(group_id,user_id,role) values(new.id,new.owner_id,'owner') on conflict do nothing;
  return new;
end; $$;
drop trigger if exists on_group_created_add_owner on public.study_groups;
create trigger on_group_created_add_owner after insert on public.study_groups for each row execute procedure public.add_group_owner();

create table if not exists public.vocabulary (
  id uuid primary key default gen_random_uuid(),
  language text not null check (language in ('zh','ja')),
  level text not null,
  headword text not null,
  pronunciation text,
  part_of_speech text,
  meaning_vi text not null,
  example text,
  example_vi text,
  source_name text,
  source_page integer,
  created_at timestamptz not null default now(),
  unique(language,level,headword,pronunciation,meaning_vi)
);

create table if not exists public.user_word_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  vocabulary_id uuid not null references public.vocabulary(id) on delete cascade,
  status text not null default 'new' check (status in ('new','learning','known','review','favorite')),
  ease_factor numeric(4,2) not null default 2.50,
  interval_days integer not null default 0,
  due_at timestamptz,
  repetitions integer not null default 0,
  last_rating text check (last_rating in ('forgot','hard','remembered','easy')),
  updated_at timestamptz not null default now(),
  primary key(user_id,vocabulary_id)
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  group_id uuid references public.study_groups(id) on delete set null,
  language text check (language in ('zh','ja')),
  activity_type text not null,
  duration_seconds integer not null default 0 check(duration_seconds >= 0),
  completed boolean not null default false,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.study_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  language text check (language in ('zh','ja')),
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.study_room_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check(length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- Profile bootstrap
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,display_name) values(new.id, coalesce(new.raw_user_meta_data->>'display_name','Learner')) on conflict(id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- RLS: user-owned records are private; group chat requires membership.
alter table public.profiles enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.vocabulary enable row level security;
alter table public.user_word_progress enable row level security;
alter table public.study_sessions enable row level security;
alter table public.study_notes enable row level security;
alter table public.study_room_messages enable row level security;

create policy "profiles read self" on public.profiles for select using (id = auth.uid());
create policy "profiles update self" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "members read own memberships" on public.group_members for select using (user_id = auth.uid());
create policy "group members see their groups" on public.study_groups for select using (exists(select 1 from public.group_members gm where gm.group_id=id and gm.user_id=auth.uid()));
create policy "owner creates group" on public.study_groups for insert with check (owner_id=auth.uid());
create policy "owner updates group" on public.study_groups for update using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create policy "members read vocabulary" on public.vocabulary for select using (auth.uid() is not null);
create policy "owner manages vocabulary" on public.vocabulary for all using (exists(select 1 from public.study_groups g join public.group_members gm on gm.group_id=g.id where g.owner_id=auth.uid() and gm.user_id=auth.uid() and gm.role='owner')) with check (exists(select 1 from public.study_groups g join public.group_members gm on gm.group_id=g.id where g.owner_id=auth.uid() and gm.user_id=auth.uid() and gm.role='owner'));
create policy "progress private" on public.user_word_progress for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "sessions private" on public.study_sessions for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "notes private" on public.study_notes for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "group members read messages" on public.study_room_messages for select using (exists(select 1 from public.group_members gm where gm.group_id=study_room_messages.group_id and gm.user_id=auth.uid()));
create policy "members send messages" on public.study_room_messages for insert with check (user_id=auth.uid() and exists(select 1 from public.group_members gm where gm.group_id=study_room_messages.group_id and gm.user_id=auth.uid()));

create index if not exists idx_vocab_level on public.vocabulary(language,level);
create index if not exists idx_progress_due on public.user_word_progress(user_id,due_at);
create index if not exists idx_sessions_user_date on public.study_sessions(user_id,started_at desc);
create index if not exists idx_messages_group_date on public.study_room_messages(group_id,created_at desc);

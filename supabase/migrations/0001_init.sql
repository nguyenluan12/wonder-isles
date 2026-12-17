-- Quần Đảo Tri Thức — đồng bộ tiến trình (chạy một lần trên project Supabase).
-- Mọi bảng thuộc về một phụ huynh (owner = auth.uid()); RLS chặn truy cập chéo.

create table if not exists public.profiles (
  id text primary key,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.progress (
  profile_id text primary key references public.profiles (id) on delete cascade,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  profile_id text primary key references public.profiles (id) on delete cascade,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Mỗi thiết bị một dòng/ngày → cộng dồn đúng khi chơi trên nhiều máy.
create table if not exists public.playtime (
  profile_id text not null references public.profiles (id) on delete cascade,
  date text not null,
  device_id text not null,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  seconds integer not null check (seconds >= 0),
  updated_at timestamptz not null default now(),
  primary key (profile_id, date, device_id)
);

-- Bộ câu hỏi tự soạn: một dòng cho mỗi phụ huynh.
create table if not exists public.custom_questions (
  owner uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['profiles', 'progress', 'settings', 'playtime', 'custom_questions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "owner can do everything" on public.%I', t);
    execute format(
      'create policy "owner can do everything" on public.%I for all to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()))',
      t
    );
  end loop;
end $$;

create index if not exists profiles_owner_idx on public.profiles (owner);
create index if not exists progress_owner_idx on public.progress (owner);
create index if not exists settings_owner_idx on public.settings (owner);
create index if not exists playtime_owner_idx on public.playtime (owner);

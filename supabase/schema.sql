-- Chạy script này trong Supabase Dashboard -> SQL Editor

create table if not exists public.study_sets (
  id text primary key,
  title text not null,
  description text default '',
  cards jsonb not null default '[]'::jsonb,
  owner_id uuid references auth.users(id) on delete set null,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  set_id text not null,
  mastered_ids jsonb not null default '[]'::jsonb,
  starred_ids jsonb not null default '[]'::jsonb,
  session jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, set_id)
);

-- Bật Row Level Security (RLS)
alter table public.study_sets enable row level security;
alter table public.user_progress enable row level security;

-- Chính sách cho study_sets:
-- 1. Mọi thiết bị đều xem được các bộ công khai (is_public = true) hoặc bộ của chính mình
create policy "Public sets are readable by everyone"
  on public.study_sets for select
  using (is_public = true or auth.uid() = owner_id);

-- 2. Người dùng đã đăng nhập có thể tạo, sửa, xóa bộ thẻ của mình
create policy "Authenticated users can insert sets"
  on public.study_sets for insert
  to authenticated
  with check (auth.uid() = owner_id);

create policy "Owners can update their sets"
  on public.study_sets for update
  to authenticated
  using (auth.uid() = owner_id);

create policy "Owners can delete their sets"
  on public.study_sets for delete
  to authenticated
  using (auth.uid() = owner_id);

-- (Mở sẵn cho phép tạo/sửa/xóa bộ thẻ công khai không cần đăng nhập)
drop policy if exists "Anyone can insert public sets" on public.study_sets;
create policy "Anyone can insert public sets"
  on public.study_sets for insert
  with check (is_public = true);

drop policy if exists "Anyone can update public sets" on public.study_sets;
create policy "Anyone can update public sets"
  on public.study_sets for update
  using (owner_id is null or auth.uid() = owner_id);

drop policy if exists "Anyone can delete public sets" on public.study_sets;
create policy "Anyone can delete public sets"
  on public.study_sets for delete
  using (owner_id is null or auth.uid() = owner_id);

-- Chính sách cho user_progress: mỗi người dùng tự quản lý tiến độ của mình
create policy "Users can read own progress"
  on public.user_progress for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own progress"
  on public.user_progress for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own progress"
  on public.user_progress for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can delete own progress"
  on public.user_progress for delete
  to authenticated
  using (auth.uid() = user_id);

-- Cấp quyền truy cập bảng cho role anon và authenticated
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.study_sets to anon, authenticated;
grant select, insert, update, delete on public.user_progress to authenticated;

-- Bảng đồng bộ tiến độ bằng Mã đồng bộ (không cần đăng nhập)
create table if not exists public.sync_progress (
  sync_code text not null,
  set_id text not null,
  mastered_ids jsonb not null default '[]'::jsonb,
  starred_ids jsonb not null default '[]'::jsonb,
  session jsonb,
  updated_at timestamptz not null default now(),
  primary key (sync_code, set_id)
);

alter table public.sync_progress enable row level security;

drop policy if exists "Anyone can read sync_progress" on public.sync_progress;
create policy "Anyone can read sync_progress"
  on public.sync_progress for select
  using (true);

drop policy if exists "Anyone can insert sync_progress" on public.sync_progress;
create policy "Anyone can insert sync_progress"
  on public.sync_progress for insert
  with check (true);

drop policy if exists "Anyone can update sync_progress" on public.sync_progress;
create policy "Anyone can update sync_progress"
  on public.sync_progress for update
  using (true);

drop policy if exists "Anyone can delete sync_progress" on public.sync_progress;
create policy "Anyone can delete sync_progress"
  on public.sync_progress for delete
  using (true);

grant select, insert, update, delete on public.sync_progress to anon, authenticated;

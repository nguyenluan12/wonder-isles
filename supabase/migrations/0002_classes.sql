-- Quần Đảo Tri Thức — lớp học qua mạng (chạy một lần trong Supabase SQL Editor, sau 0001_init.sql).
--
-- Giáo viên (đã đăng nhập) tạo lớp và có một mã 6 ký tự. Phụ huynh nhập mã cho hồ sơ của con: máy tạo một mã
-- thành viên + một chuỗi bí mật, rồi gửi bản tóm tắt tiến độ qua các hàm RPC dưới đây — KHÔNG cần tài khoản.
-- Giáo viên chỉ đọc/xóa được thành viên của lớp mình; thành viên chỉ sửa được dòng của chính mình (nhờ bí mật).

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  name text not null check (char_length(name) between 1 and 60),
  -- Bài giao cho cả lớp: { "regionId": "...", "note": "..." } hoặc null.
  assignment jsonb,
  -- Bộ đề tự soạn chia sẻ cho lớp (mảng câu hỏi, cùng dạng với custom_questions.data).
  sets jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.classes add column if not exists sets jsonb not null default '[]'::jsonb;
-- Thầy cô cho phép cả lớp tham quan nhà nhau (chỉ xem; nhà nào được phụ huynh đồng ý mới hiện).
alter table public.classes add column if not exists visits boolean not null default false;
-- Lớp đang nhận bạn mới (thầy cô khóa lại khi đủ lớp, phòng khi mã bị lộ).
alter table public.classes add column if not exists open boolean not null default true;
alter table public.classes drop constraint if exists classes_sets_size;
alter table public.classes add constraint classes_sets_size check (jsonb_typeof(sets) = 'array' and pg_column_size(sets) < 500000);

create table if not exists public.class_members (
  id text primary key check (char_length(id) between 8 and 64),
  class_id uuid not null references public.classes (id) on delete cascade,
  secret_hash text not null,
  name text not null check (char_length(name) between 1 and 40),
  -- Tóm tắt tiến độ do máy của bé gửi lên (xem src/platform/remote/classes.ts).
  report jsonb,
  -- Bản chụp ngôi nhà (core/snapshot.ts: biệt danh, không tên thật) — chỉ khi phụ huynh đồng ý; null = không chia sẻ.
  home jsonb,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.class_members add column if not exists home jsonb;

create index if not exists classes_owner_idx on public.classes (owner);
create index if not exists class_members_class_idx on public.class_members (class_id);

alter table public.classes enable row level security;
alter table public.class_members enable row level security;

drop policy if exists "teacher owns class" on public.classes;
create policy "teacher owns class" on public.classes for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

-- Giáo viên xem và xóa thành viên lớp mình. Không có chính sách thêm/sửa: chỉ đi qua các hàm bên dưới.
drop policy if exists "teacher reads members" on public.class_members;
create policy "teacher reads members" on public.class_members for select to authenticated
  using (exists (select 1 from public.classes c where c.id = class_id and c.owner = (select auth.uid())));
drop policy if exists "teacher removes members" on public.class_members;
create policy "teacher removes members" on public.class_members for delete to authenticated
  using (exists (select 1 from public.classes c where c.id = class_id and c.owner = (select auth.uid())));

create or replace function public.qdtt_hash(p_secret text) returns text
  language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
$$;

-- Vào lớp bằng mã. Trả về tên lớp + bài giao + bộ đề chia sẻ, {closed: true} nếu lớp đang khóa, hoặc null nếu sai mã. Gọi lại với cùng mã thành viên + bí mật thì chỉ đổi tên.
create or replace function public.join_class(p_code text, p_member text, p_secret text, p_name text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare c public.classes;
begin
  if char_length(coalesce(p_secret, '')) < 16 then return null; end if;
  select * into c from public.classes where code = upper(trim(p_code));
  if not found then return null; end if;
  -- Lớp đã khóa: chỉ bé đã ở trong lớp này (đúng bí mật) được vào lại.
  if not c.open and not exists (
    select 1 from public.class_members m where m.id = p_member and m.class_id = c.id and m.secret_hash = public.qdtt_hash(p_secret)
  ) then
    return jsonb_build_object('closed', true);
  end if;
  insert into public.class_members (id, class_id, secret_hash, name)
    values (p_member, c.id, public.qdtt_hash(p_secret), left(trim(p_name), 40))
  on conflict (id) do update set name = excluded.name, class_id = excluded.class_id, updated_at = now()
    where public.class_members.secret_hash = excluded.secret_hash;
  if not exists (select 1 from public.class_members m where m.id = p_member and m.secret_hash = public.qdtt_hash(p_secret)) then
    return null;
  end if;
  return jsonb_build_object('className', c.name, 'assignment', c.assignment, 'sets', c.sets, 'visits', c.visits);
end $$;

-- Gửi tóm tắt tiến độ (+ bản chụp nhà nếu phụ huynh đồng ý; null = thôi chia sẻ).
-- Trả về tên lớp + bài giao + bộ đề + lớp có cho tham quan không, hoặc null nếu không còn trong lớp.
drop function if exists public.report_to_class(text, text, jsonb);
create or replace function public.report_to_class(p_member text, p_secret text, p_report jsonb, p_home jsonb default null) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  -- Quá lớn: báo lỗi (không trả null — null nghĩa là "không còn trong lớp", máy bé sẽ rời lớp).
  if pg_column_size(p_report) > 60000 or pg_column_size(p_home) > 20000 then
    raise exception 'report too large' using errcode = '22023';
  end if;
  update public.class_members m set report = p_report, home = p_home, updated_at = now()
    where m.id = p_member and m.secret_hash = public.qdtt_hash(p_secret);
  if not found then return null; end if;
  select jsonb_build_object('className', c.name, 'assignment', c.assignment, 'sets', c.sets, 'visits', c.visits) into r
    from public.class_members m join public.classes c on c.id = m.class_id where m.id = p_member;
  return r;
end $$;

-- Nhà của các bạn cùng lớp (trừ chính mình) — chỉ khi thầy cô bật tham quan. Khóa là mã băm, không lộ mã thành viên.
create or replace function public.class_homes(p_member text, p_secret text) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('key', md5(o.id), 'home', o.home) order by o.joined_at), '[]'::jsonb)
  from public.class_members me
  join public.classes c on c.id = me.class_id and c.visits
  join public.class_members o on o.class_id = me.class_id and o.id <> me.id and o.home is not null
  where me.id = p_member and me.secret_hash = public.qdtt_hash(p_secret)
$$;

create or replace function public.leave_class(p_member text, p_secret text) returns void
  language sql security definer set search_path = '' as $$
  delete from public.class_members where id = p_member and secret_hash = public.qdtt_hash(p_secret)
$$;

revoke all on function public.join_class(text, text, text, text) from public;
revoke all on function public.report_to_class(text, text, jsonb, jsonb) from public;
revoke all on function public.class_homes(text, text) from public;
revoke all on function public.leave_class(text, text) from public;
grant execute on function public.join_class(text, text, text, text) to anon, authenticated;
grant execute on function public.report_to_class(text, text, jsonb, jsonb) to anon, authenticated;
grant execute on function public.class_homes(text, text) to anon, authenticated;
grant execute on function public.leave_class(text, text) to anon, authenticated;

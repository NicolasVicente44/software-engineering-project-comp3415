-- each student's own course list (us-01, us-02)
-- creates the base table that later migrations add columns to, so a fresh
-- project can be set up from these files alone; it is safe to run more than once
do $$
begin
    if not exists (select 1 from pg_type where typname = 'course_status') then
        create type public.course_status as enum ('completed', 'in_progress', 'dropped', 'failed');
    end if;
end $$;

create table if not exists public.student_courses (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    course_name text not null,
    course_code text not null,
    credits numeric not null check (credits > 0),
    status public.course_status not null,
    created_at timestamptz not null default now()
);

create index if not exists student_courses_user_id_idx
    on public.student_courses (user_id);

alter table public.student_courses enable row level security;

-- students can only read and change their own courses
drop policy if exists "Students can read their own courses" on public.student_courses;
create policy "Students can read their own courses"
    on public.student_courses for select
    using (auth.uid() = user_id);

drop policy if exists "Students can add their own courses" on public.student_courses;
create policy "Students can add their own courses"
    on public.student_courses for insert
    with check (auth.uid() = user_id);

drop policy if exists "Students can update their own courses" on public.student_courses;
create policy "Students can update their own courses"
    on public.student_courses for update
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

drop policy if exists "Students can delete their own courses" on public.student_courses;
create policy "Students can delete their own courses"
    on public.student_courses for delete
    using (auth.uid() = user_id);

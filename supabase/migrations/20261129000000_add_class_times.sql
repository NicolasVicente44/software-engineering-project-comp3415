-- weekly class days and times on courses (issue #34)
-- run this in the Supabase SQL editor before using class times;
-- it is safe to run more than once
alter table public.student_courses
    add column if not exists class_days text[],
    add column if not exists class_start time,
    add column if not exists class_end time;

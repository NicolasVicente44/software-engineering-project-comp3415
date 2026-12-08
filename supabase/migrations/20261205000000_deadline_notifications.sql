-- deadline reminder on / off setting (us-07)
-- the profile page and settings action read and save this column;
-- it is off by default and safe to run more than once
alter table public.student_settings
    add column if not exists deadline_notifications_enabled boolean not null default false;

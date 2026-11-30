-- GradPath P4 demo data
--
-- 1. Sign up a demo account in the app (e.g. gradpath.demo@<your-domain>).
-- 2. Put that email on the line marked EMAIL below.
-- 3. Make sure supabase/migrations/20261129000000_add_class_times.sql has run.
-- 4. Run this whole file in the Supabase SQL editor.
-- 5. Log in, open My Plan and click "Generate Plan" so a saved plan exists.
--
-- Running it again RESETS the demo account: it deletes that one account's
-- courses, profile, settings and saved plan, then re-inserts the data below.
-- No other account is touched. Every row here could also be entered through
-- the app's own forms.
--
-- What the generated plan looks like (credit limit 2.5, 0.5 credits each).
-- In-progress courses finish this term, so they are not planned:
--   Term 1: COMP-3413 (retake), COMP-3415, PHIL-1100
--   Term 2: COMP-4411
--
-- Demo script ideas:
--   US-05 AC1  mark COMP-2477 Software Development as failed: it is added to
--              term 1, COMP-3415 moves to term 2 and COMP-4411 to term 3
--   US-05 AC2  mark PHIL-1100 Introduction to Philosophy as in progress or
--              completed: it leaves the plan
--   US-06/11   lower the credit limit on Profile to 1.0: My Plan warns the
--              plan is out of date; regenerate and every term is <= 1.0
--   US-11      dashboard shows 8.0 of 20 credits (40%) toward graduation
--   US-09      rename COMP-3415 and COMP-4411's prerequisite follows; try to
--              delete COMP-3413 and get the dependents warning
--   US-03      add a course as in progress with prerequisite COMP-4411:
--              it is blocked with "Missing prerequisites"
--   US-10      Calendar page shows this term's classes (Mon-Thu) and the
--              saved plan; export the .ics file with weekly class events

do $$
declare
    demo_email text := 'gradpath.demo@example.com';  -- EMAIL: change this
    demo_id uuid;
begin
    select id into demo_id from auth.users where email = demo_email;
    if demo_id is null then
        raise exception 'No user with email %. Sign up in the app first.', demo_email;
    end if;

    delete from public.student_courses where user_id = demo_id;
    delete from public.student_settings where user_id = demo_id;

    insert into public.student_courses (user_id, course_name, course_code, credits, status, prerequisites) values
        -- completed: first and second year (16 courses, 8.0 credits)
        (demo_id, 'Introduction to Programming',   'COMP-1411', 0.5, 'completed',   '{}'),
        (demo_id, 'Programming II',                'COMP-1412', 0.5, 'completed',   '{COMP-1411}'),
        (demo_id, 'Discrete Mathematics',          'MATH-1271', 0.5, 'completed',   '{}'),
        (demo_id, 'Calculus I',                    'MATH-1171', 0.5, 'completed',   '{}'),
        (demo_id, 'Calculus II',                   'MATH-1172', 0.5, 'completed',   '{MATH-1171}'),
        (demo_id, 'Academic Writing',              'ENGL-1012', 0.5, 'completed',   '{}'),
        (demo_id, 'Literature and Film',           'ENGL-1100', 0.5, 'completed',   '{}'),
        (demo_id, 'Introduction to Psychology',    'PSYC-1100', 0.5, 'completed',   '{}'),
        (demo_id, 'Introduction to Sociology',     'SOCI-1100', 0.5, 'completed',   '{}'),
        (demo_id, 'Principles of Microeconomics',  'ECON-1100', 0.5, 'completed',   '{}'),
        (demo_id, 'Introductory Statistics',       'STAT-1250', 0.5, 'completed',   '{}'),
        (demo_id, 'Web Programming',               'COMP-2130', 0.5, 'completed',   '{COMP-1411}'),
        (demo_id, 'Software Tools',                'COMP-2211', 0.5, 'completed',   '{COMP-1412}'),
        (demo_id, 'Computer Organization',         'COMP-2230', 0.5, 'completed',   '{COMP-1412}'),
        (demo_id, 'Data Structures',               'COMP-2412', 0.5, 'completed',   '{COMP-1412}'),
        (demo_id, 'Linear Algebra',                'MATH-2111', 0.5, 'completed',   '{}'),

        -- in progress: current term (every prerequisite is completed)
        (demo_id, 'Software Development',          'COMP-2477', 0.5, 'in_progress', '{COMP-1412}'),
        (demo_id, 'Operating Systems',             'COMP-3411', 0.5, 'in_progress', '{COMP-2230,COMP-2412}'),
        (demo_id, 'Database Systems',              'COMP-3473', 0.5, 'in_progress', '{COMP-2412}'),
        (demo_id, 'Probability',                   'MATH-2281', 0.5, 'in_progress', '{MATH-1172}'),

        -- failed last term, must be retaken (shows a "Retake" in the plan)
        (demo_id, 'Algorithms',                    'COMP-3413', 0.5, 'failed',      '{COMP-2412,MATH-1271}'),

        -- dropped, still to be taken: builds the chain
        -- COMP-2477 -> COMP-3415 -> COMP-4411 used in the US-05 cascade demo
        (demo_id, 'Software Engineering',          'COMP-3415', 0.5, 'dropped',     '{COMP-2477}'),
        (demo_id, 'Capstone Project',              'COMP-4411', 0.5, 'dropped',     '{COMP-3415,COMP-3413}'),
        (demo_id, 'Introduction to Philosophy',    'PHIL-1100', 0.5, 'dropped',     '{}');

    -- weekly class times for the in-progress courses (calendar "This term" and .ics)
    update public.student_courses as c
    set class_days = v.days, class_start = v.starts, class_end = v.ends
    from (values
        ('COMP-2477', '{MON,WED}'::text[], time '10:00', time '11:30'),
        ('COMP-3411', '{TUE,THU}'::text[], time '13:00', time '14:30'),
        ('COMP-3473', '{MON,WED}'::text[], time '14:30', time '16:00'),
        ('MATH-2281', '{TUE,THU}'::text[], time '10:00', time '11:30')
    ) as v(code, days, starts, ends)
    where c.user_id = demo_id and c.course_code = v.code;

    -- profile and planning settings (us-06, us-11); saved_plan stays empty
    -- until "Generate Plan" is clicked
    insert into public.student_settings (user_id, credit_limit, full_name, school, program, credits_to_graduate) values
        (demo_id, 2.5, 'Alex Morgan', 'Lakehead University', 'Honours Bachelor of Computer Science', 20);
end $$;

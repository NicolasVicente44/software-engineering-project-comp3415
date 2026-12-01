-- GradPath demo data (final release)
--
-- 1. Sign-ups are turned off, so create the demo account in Supabase:
--    Authentication -> Users -> Add user -> Create new user, tick
--    "Auto Confirm User" (e.g. gradpath.demo@example.com).
-- 2. Put that email on the line marked EMAIL below.
-- 3. Make sure every file in supabase/migrations has been run.
-- 4. Run this whole file in the Supabase SQL editor.
--
-- Running it again RESETS the demo account: it deletes that one account's
-- courses, profile, settings and saved plan, then re-inserts the data below.
-- No other account is touched. Every row here could also be entered through
-- the app's own forms, and the saved plan is exactly what "Generate Plan"
-- builds from these courses, so the demo works straight after seeding.
--
-- The student: Alex Morgan, third-year Honours Computer Science at Lakehead.
--   40 courses: 19 completed, 6 in progress, 2 failed, 13 still to take
--   Dashboard: 9.75 of 20 credits completed (49%)
--   Credit values: mostly 0.5, plus a 0.25 seminar and two 1.0 full-year
--   courses (the team project and the honours thesis)
--
-- Saved plan (credit limit 2.5; in-progress courses finish this term so they
-- are not planned; failed and dropped courses still have to be taken):
--   Term 1 Winter 2027  COMP-3413 (retake), COMP-3415, COMP-3451, COMP-3475, PHIL-1100   2.5
--   Term 2 Fall 2027    COMP-3431, COMP-3476, COMP-4411 (1.0), COMP-4415                 2.5
--   Term 3 Winter 2028  COMP-4431, COMP-4476, ECON-1200, MATH-3271 (retake), PHIL-2701   2.5
--   Term 4 Fall 2028    COMP-4433
-- Term 4 exists because of the longest chain:
--   COMP-3413 -> COMP-3431 -> COMP-4431 -> COMP-4433
-- Winter 2027 uses Lakehead's official dates; later terms are marked as
-- approximate on the calendar. (Term labels assume the demo runs before
-- Jan 4 2027; after that every term shifts one later.)
--
-- Demo script, one feature at a time:
--   Sign in   sign out from the sidebar account menu; forgot password
--             sends a reset email
--   US-01/02  Courses page: filter tabs show 6 / 19 / 2 / 13; search
--             "learning" finds Machine Learning, Deep Learning and
--             Indigenous Learning; sort by Credits puts the 1.0 courses
--             first, Recently added puts the planned courses first.
--             Submit the Add form with a bad code like COMP34: the error
--             shows and the form keeps everything typed
--   US-03     Courses -> Add: try COMP-4499 "Topics" as In Progress with
--             prerequisite COMP-4411: blocked with "Missing prerequisites".
--             Try prerequisite COMP-9999: "Prerequisite courses not found"
--   US-04     My Plan shows the 4 terms above, the term cards and the
--             prerequisite map
--   US-05 AC1 edit COMP-2477 Software Development -> Failed: it is added to
--             term 1, COMP-3415 and COMP-3475 move to term 2, COMP-4411 and
--             COMP-4415 move to term 4. My Plan explains what moved
--   US-05 AC2 edit PHIL-1100 -> Completed: it leaves term 1, nothing moves.
--             Dashboard goes up to 10.25 credits
--   US-05     edit COMP-3471 Computer Networks -> Dropped: it joins term 2
--             and COMP-3476 Computer Security moves to term 4
--   US-06/11  Profile: lower the credit limit to 1.0: My Plan warns the plan
--             is out of date; regenerate: 8 terms, none over 1.0.
--             Lower it to 0.75 and regenerate: COMP-4411 (1.0) gets a term
--             of its own and the plan warns it is over the limit.
--             Set it back to 2.5 and regenerate to restore the demo plan
--   US-09     rename COMP-3415 to COMP-3416: COMP-4415's and COMP-4411's
--             prerequisites follow. Try to delete COMP-3413 Algorithms: the
--             dependents warning lists COMP-3431 and COMP-4411
--   US-10     Calendar "This term" (Fall 2026) shows a full Mon-Fri week,
--             including a 3-hour Friday lab; INDI-1100 is online and has no
--             class times. The plan terms show their dates. Export the .ics
--             file: weekly class events plus the planned terms
--   US-11     Profile shows name, school, program and 20 credits to graduate;
--             change the email or password from the same page

do $$
declare
    demo_email text := 'gradpath.demo@example.com';  -- EMAIL: change this
    demo_id uuid;
begin
    select id into demo_id from auth.users where email = demo_email;
    if demo_id is null then
        raise exception 'No user with email %. Create it in Authentication -> Users first.', demo_email;
    end if;

    delete from public.student_courses where user_id = demo_id;
    delete from public.student_settings where user_id = demo_id;

    -- days_ago sets created_at so "Recently added" sorts in a believable order
    insert into public.student_courses (user_id, course_name, course_code, credits, status, prerequisites, created_at)
    select demo_id, v.name, v.code, v.credits, v.status::public.course_status, v.prereqs, now() - make_interval(days => v.days_ago)
    from (values
        -- completed: first and second year (19 courses, 9.75 credits)
        ('Introduction to Programming',        'COMP-1411', 0.5,  'completed',   '{}'::text[],                90),
        ('Programming II',                     'COMP-1412', 0.5,  'completed',   '{COMP-1411}',               90),
        ('First-Year Computer Science Seminar','COMP-1015', 0.25, 'completed',   '{}',                        90),
        ('Discrete Mathematics',               'MATH-1271', 0.5,  'completed',   '{}',                        90),
        ('Calculus I',                         'MATH-1171', 0.5,  'completed',   '{}',                        90),
        ('Calculus II',                        'MATH-1172', 0.5,  'completed',   '{MATH-1171}',               90),
        ('Academic Writing',                   'ENGL-1012', 0.5,  'completed',   '{}',                        90),
        ('Literature and Film',                'ENGL-1100', 0.5,  'completed',   '{}',                        90),
        ('Introduction to Psychology',         'PSYC-1100', 0.5,  'completed',   '{}',                        90),
        ('Introduction to Sociology',          'SOCI-1100', 0.5,  'completed',   '{}',                        90),
        ('Principles of Microeconomics',       'ECON-1100', 0.5,  'completed',   '{}',                        90),
        ('Introductory Statistics',            'STAT-1250', 0.5,  'completed',   '{}',                        90),
        ('Web Programming',                    'COMP-2130', 0.5,  'completed',   '{COMP-1411}',               89),
        ('Software Tools',                     'COMP-2211', 0.5,  'completed',   '{COMP-1412}',               89),
        ('Object-Oriented Programming',        'COMP-2215', 0.5,  'completed',   '{COMP-1412}',               89),
        ('Computer Organization',              'COMP-2230', 0.5,  'completed',   '{COMP-1412}',               89),
        ('Data Structures',                    'COMP-2412', 0.5,  'completed',   '{COMP-1412}',               89),
        ('Linear Algebra',                     'MATH-2111', 0.5,  'completed',   '{}',                        89),
        ('Second-Year Team Project',           'COMP-2910', 1.0,  'completed',   '{COMP-2130,COMP-2215}',     89),

        -- in progress: Fall 2026 (every prerequisite is completed)
        ('Software Development',               'COMP-2477', 0.5,  'in_progress', '{COMP-1412}',               85),
        ('Operating Systems',                  'COMP-3411', 0.5,  'in_progress', '{COMP-2230,COMP-2412}',     85),
        ('Database Systems',                   'COMP-3473', 0.5,  'in_progress', '{COMP-2412}',               85),
        ('Computer Networks',                  'COMP-3471', 0.5,  'in_progress', '{COMP-2230}',               85),
        ('Probability',                        'MATH-2281', 0.5,  'in_progress', '{MATH-1172}',               85),
        ('Indigenous Learning',                'INDI-1100', 0.5,  'in_progress', '{}',                        84),

        -- failed last term, must be retaken (show as "Retake" in the plan)
        ('Algorithms',                         'COMP-3413', 0.5,  'failed',      '{COMP-2412,MATH-1271}',     30),
        ('Numerical Methods',                  'MATH-3271', 0.5,  'failed',      '{MATH-2111,COMP-1412}',     30),

        -- still to take (dropped = not finished yet); third and fourth year
        ('Software Engineering',               'COMP-3415', 0.5,  'dropped',     '{COMP-2477}',               7),
        ('Software Quality and Testing',       'COMP-4415', 0.5,  'dropped',     '{COMP-3415}',               7),
        ('Honours Thesis',                     'COMP-4411', 1.0,  'dropped',     '{COMP-3415,COMP-3413}',     7),
        ('Artificial Intelligence',            'COMP-3431', 0.5,  'dropped',     '{COMP-3413,MATH-2281}',     6),
        ('Machine Learning',                   'COMP-4431', 0.5,  'dropped',     '{COMP-3431,MATH-2111}',     6),
        ('Deep Learning',                      'COMP-4433', 0.5,  'dropped',     '{COMP-4431}',               6),
        ('Computer Security',                  'COMP-3476', 0.5,  'dropped',     '{COMP-3471,COMP-3411}',     5),
        ('Cloud Computing',                    'COMP-4476', 0.5,  'dropped',     '{COMP-3473,COMP-3471}',     5),
        ('Human-Computer Interaction',         'COMP-3451', 0.5,  'dropped',     '{COMP-2130}',               4),
        ('Mobile App Development',             'COMP-3475', 0.5,  'dropped',     '{COMP-2130,COMP-2477}',     4),
        ('Introduction to Philosophy',         'PHIL-1100', 0.5,  'dropped',     '{}',                        2),
        ('Ethics in Technology',               'PHIL-2701', 0.5,  'dropped',     '{PHIL-1100}',               2),
        ('Principles of Macroeconomics',       'ECON-1200', 0.5,  'dropped',     '{}',                        1)
    ) as v(name, code, credits, status, prereqs, days_ago);

    -- weekly class times for this term's courses (calendar "This term" and
    -- .ics). INDI-1100 is online, so it has no class times
    update public.student_courses as c
    set class_days = v.days, class_start = v.starts, class_end = v.ends
    from (values
        ('COMP-2477', '{MON,WED}'::text[], time '10:00', time '11:30'),
        ('COMP-3473', '{MON,WED}'::text[], time '14:30', time '16:00'),
        ('MATH-2281', '{TUE,THU}'::text[], time '10:00', time '11:30'),
        ('COMP-3411', '{TUE,THU}'::text[], time '13:00', time '14:30'),
        ('COMP-3471', '{FRI}'::text[],     time '09:00', time '12:00')
    ) as v(code, days, starts, ends)
    where c.user_id = demo_id and c.course_code = v.code;

    -- profile, planning settings and the saved plan (us-04, us-05, us-06, us-11).
    -- the plan matches what "Generate Plan" builds from the courses above
    insert into public.student_settings
        (user_id, credit_limit, full_name, school, program, credits_to_graduate, saved_plan)
    values (
        demo_id, 2.5, 'Alex Morgan', 'Lakehead University',
        'Honours Bachelor of Computer Science', 20,
        jsonb_build_object(
            'terms', jsonb_build_array(
                jsonb_build_object('term', 1, 'courses', jsonb_build_array('COMP-3413', 'COMP-3415', 'COMP-3451', 'COMP-3475', 'PHIL-1100')),
                jsonb_build_object('term', 2, 'courses', jsonb_build_array('COMP-3431', 'COMP-3476', 'COMP-4411', 'COMP-4415')),
                jsonb_build_object('term', 3, 'courses', jsonb_build_array('COMP-4431', 'COMP-4476', 'ECON-1200', 'MATH-3271', 'PHIL-2701')),
                jsonb_build_object('term', 4, 'courses', jsonb_build_array('COMP-4433'))
            ),
            'creditLimit', 2.5,
            'generatedAt', to_jsonb(now()),
            'unschedulable', '[]'::jsonb
        )
    );
end $$;

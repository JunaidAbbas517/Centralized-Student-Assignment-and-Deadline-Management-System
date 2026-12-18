-- Sample data matching demo mode (app/src/lib/demoSeed.ts), for testing the live app.
-- Run once in the SQL editor after schema.sql. It stops if the sample courses already exist.
-- Every account below has the password Test@123. Dates are relative to today (UTC+8).

create or replace function pg_temp.seed_day(p_off int, p_h int default 23, p_m int default 59)
returns timestamptz language sql as $$
  select (((now() at time zone 'Asia/Shanghai')::date + p_off)::timestamp + make_time(p_h, p_m, 0)) at time zone 'Asia/Shanghai'
$$;

-- Creates a confirmed email/password account (or reuses an existing one) and sets its profile.
create or replace function pg_temp.seed_user(p_email text, p_name text, p_role text, p_status text)
returns uuid language plpgsql as $$
declare
  v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = p_email;
  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', p_email,
      extensions.crypt('Test@123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', p_name), now(), now(),
      '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text,
            jsonb_build_object('sub', v_id::text, 'email', p_email, 'email_verified', true), 'email', now(), now(), now());
  end if;
  update public.profiles set full_name = p_name, role = p_role, status = p_status where id = v_id;
  return v_id;
end $$;

do $$
declare
  v_inst uuid;
  v_stu uuid;
  v_stu2 uuid;
  v_c1 uuid;
  v_c2 uuid;
  v_c3 uuid;
  v_change uuid;
  r record;
  v_at timestamptz;
  v_sub uuid;
begin
  if exists (select 1 from public.courses where course_code in ('CS510', 'CS520', 'CS530')) then
    raise notice 'Sample courses already exist; nothing to do.';
    return;
  end if;

  perform pg_temp.seed_user('admin@gmail.com', 'Site Admin', 'admin', 'active');
  v_inst := pg_temp.seed_user('teacher@gmail.com', 'Dr. Wang Lin', 'instructor', 'active');
  v_stu := pg_temp.seed_user('student@gmail.com', 'Alex Chen', 'student', 'active');
  v_stu2 := pg_temp.seed_user('chen@demo.edu', 'Chen Mei', 'student', 'active');
  perform pg_temp.seed_user('sara@demo.edu', 'Prof. Sara Malik', 'instructor', 'pending');
  perform pg_temp.seed_user('lihua@demo.edu', 'Li Hua', 'instructor', 'pending');

  insert into public.courses (instructor_id, name, course_code, enrollment_code, created_at)
  values (v_inst, 'Machine Learning', 'CS510', 'ML510ABC', pg_temp.seed_day(-60)) returning id into v_c1;
  insert into public.courses (instructor_id, name, course_code, enrollment_code, created_at)
  values (v_inst, 'Intelligent Software Engineering', 'CS520', 'ISE520XY', pg_temp.seed_day(-59)) returning id into v_c2;
  insert into public.courses (instructor_id, name, course_code, enrollment_code, created_at)
  values (v_inst, 'Medical Image Analysis', 'CS530', 'MIA530QR', pg_temp.seed_day(-58)) returning id into v_c3;

  create temp table seed_a on commit drop as
  select gen_random_uuid() as id, x.*
  from (values
    ('m1', 1, 'Lab 1: Linear regression', -35, 23, 59, ''),
    ('m2', 1, 'Lab 2: Logistic regression', -25, 23, 59, ''),
    ('m3', 1, 'Quiz 3: Neural networks', -14, 23, 59, ''),
    ('m4', 1, 'Lab 3: Convolutional networks', -1, 23, 59, 'Train a small CNN on CIFAR-10 and report accuracy and loss curves.'),
    ('m5', 1, 'Quiz 4: Optimization', 3, 10, 0, 'Gradient descent variants, momentum, and Adam.'),
    ('m6', 1, 'Project proposal', 17, 23, 59, 'One-page proposal with dataset and evaluation plan.'),
    ('m7', 1, 'Lab 4: RNNs', 24, 23, 59, ''),
    ('s1', 2, 'Project charter', -33, 23, 59, ''),
    ('s2', 2, 'Use case diagrams', -26, 23, 59, ''),
    ('s3', 2, 'Sprint 1 demo', -18, 23, 59, ''),
    ('s4', 2, 'Reading summary', -9, 23, 59, ''),
    ('s5', 2, 'Requirements specification', 2, 23, 59, 'Write an SRS for your project, including use cases and functional requirements.'),
    ('s6', 2, 'Sprint 2 demo slides', 15, 14, 0, ''),
    ('i1', 3, 'Reading summary: U-Net', -30, 23, 59, ''),
    ('i2', 3, 'Dataset exploration', -12, 23, 59, ''),
    ('i3', 3, 'Segmentation Report', 13, 23, 59, 'Train a segmentation model on the course dataset and submit a written report of the method and results.'),
    ('i4', 3, 'Paper review', 21, 23, 59, '')
  ) as x(key, course, title, off, h, m, descr);

  -- Assignments go in before enrollments so the new-assignment trigger sends no notifications.
  insert into public.assignments (id, course_id, title, description, current_deadline, created_at, allowed_extensions)
  select a.id, case a.course when 1 then v_c1 when 2 then v_c2 else v_c3 end, a.title, a.descr,
         pg_temp.seed_day(a.off, a.h, a.m), pg_temp.seed_day(-40, 9, 5), '{pdf,zip}'
  from seed_a a;

  insert into public.enrollments (student_id, course_id)
  values (v_stu, v_c1), (v_stu, v_c2), (v_stu, v_c3), (v_stu2, v_c1);

  -- Segmentation Report was moved from +9 to +13 days.
  insert into public.deadline_changes (assignment_id, previous_deadline, new_deadline, changed_by, reason, changed_at)
  select id, pg_temp.seed_day(9), pg_temp.seed_day(13), v_inst, 'Extended because access to the dataset was delayed.', now() - interval '3 hours'
  from seed_a where key = 'i3'
  returning id into v_change;

  -- Handed-in work: [student, assignment, days before the deadline, returned marks or null, summary, link, feedback]
  for r in
    select * from (values
      (v_stu, 'm1', 1, 92, '', null, 'Good work.'),
      (v_stu, 'm2', 2, 78, '', null, 'Good work.'),
      (v_stu, 'm3', 1, 86, 'Answers to all five questions, with derivations for Q3.', null, 'Clear derivations. Revisit the vanishing-gradient question.'),
      (v_stu, 's1', 0, 88, '', null, 'Good work.'),
      (v_stu, 's2', -1, 70, '', null, 'Late, but well structured.'),
      (v_stu, 's3', 1, null, '', null, null),
      (v_stu, 's4', 2, null, 'Summary of chapters 3 and 4.', 'https://docs.example.com/reading-summary', null),
      (v_stu, 'i1', 3, 95, '', null, 'Excellent summary.'),
      (v_stu2, 'm3', 2, 74, 'All questions attempted.', null, 'Check your answer to Q4.'),
      (v_stu2, 'm4', 2, null, 'CNN trained for 20 epochs; curves in the PDF.', null, null)
    ) as h(student, key, days_before, marks, summary, link, feedback)
  loop
    select a.current_deadline - make_interval(days => r.days_before) - interval '3 hours' into v_at
    from public.assignments a join seed_a s on s.id = a.id where s.key = r.key;

    insert into public.submissions (assignment_id, student_id, attempt, summary, link, is_late, submitted_at)
    select id, r.student, 1, r.summary, r.link, r.days_before < 0, v_at from seed_a where key = r.key
    returning id into v_sub;

    insert into public.assignment_progress (student_id, assignment_id, status)
    select r.student, id, 'completed' from seed_a where key = r.key;

    if r.marks is not null then
      insert into public.grades (assignment_id, student_id, submission_id, marks, feedback, graded_by, graded_at, returned_at)
      select id, r.student, v_sub, r.marks, r.feedback, v_inst, v_at + interval '3 days', v_at + interval '3 days'
      from seed_a where key = r.key;
    end if;
  end loop;

  insert into public.assignment_progress (student_id, assignment_id, status)
  select v_stu, id, 'in_progress' from seed_a where key in ('s5', 'm6');

  insert into public.notifications (recipient_id, assignment_id, deadline_change_id, type, message, is_read, created_at)
  select v_stu, id, v_change, 'deadline_changed', 'Deadline changed: Segmentation Report', false, now() - interval '3 hours' from seed_a where key = 'i3'
  union all
  select v_stu, id, null, 'reminder', 'Reminder: Requirements specification is due within 2 days', false, now() - interval '1 hour' from seed_a where key = 's5'
  union all
  select v_stu, id, null, 'new_assignment', 'New assignment published: Quiz 4: Optimization', true, now() - interval '1 day' from seed_a where key = 'm5'
  union all
  select v_stu, id, null, 'graded', 'Graded: Quiz 3: Neural networks (86/100)', true, now() - interval '10 days' from seed_a where key = 'm3';
end $$;

-- Teacher page sample (safe to run again): Dr. Wang Lin's public page at #/t/wang-lin,
-- a new course (CS540), one pending join request, and a fresh student
-- (newstudent@gmail.com) with no courses for trying the join-by-link flow.
do $$
declare
  v_inst uuid;
  v_new uuid;
  v_c4 uuid;
  v_stu2 uuid;
begin
  v_inst := pg_temp.seed_user('teacher@gmail.com', 'Dr. Wang Lin', 'instructor', 'active');
  v_new := pg_temp.seed_user('newstudent@gmail.com', 'Sam Lee', 'student', 'active');
  v_stu2 := pg_temp.seed_user('chen@demo.edu', 'Chen Mei', 'student', 'active');

  insert into public.teacher_pages (instructor_id, slug, title, headline, bio, office_hours, contact_email, show_email, accent)
  values (v_inst, 'wang-lin', 'Associate Professor, School of Computer Science',
          'Machine learning, software engineering and medical imaging',
          'I teach graduate courses in machine learning, software engineering and medical image analysis. '
          || 'Request to join a course below and I will approve you. Deadlines, announcements and submissions appear in your dashboard after you join.',
          'Tue & Thu 14:00-16:00, Room 402', 'teacher@gmail.com', true, 'violet')
  on conflict (instructor_id) do nothing;

  update public.courses set show_on_page = true,
    description = 'Supervised learning, neural networks and model evaluation, with weekly labs.',
    schedule = 'Mon 10:00-12:00'
  where instructor_id = v_inst and course_code = 'CS510';
  update public.courses set show_on_page = true,
    description = 'Requirements, design, testing and AI-assisted development in a team project.',
    schedule = 'Wed 14:00-16:00'
  where instructor_id = v_inst and course_code = 'CS520';
  update public.courses set show_on_page = true,
    description = 'Segmentation and classification of medical images, with a hands-on project.',
    schedule = 'Fri 09:00-11:00'
  where instructor_id = v_inst and course_code = 'CS530';

  if not exists (select 1 from public.courses where course_code = 'CS540' and instructor_id = v_inst) then
    insert into public.courses (instructor_id, name, course_code, enrollment_code, description, schedule, show_on_page)
    values (v_inst, 'Computer Vision', 'CS540', 'CV540KLM',
            'Image features, detection and modern vision models, with weekly labs.',
            'Thu 10:00-12:00', true)
    returning id into v_c4;
    insert into public.assignments (course_id, title, description, current_deadline, allowed_extensions)
    values
      (v_c4, 'Lab 1: Image filtering', 'Implement Gaussian and Sobel filters and compare the results.', pg_temp.seed_day(6), '{pdf,zip}'),
      (v_c4, 'Lab 2: Feature matching', 'Match SIFT/ORB features between image pairs.', pg_temp.seed_day(16), '{pdf,zip}'),
      (v_c4, 'Mini project: Object detection', 'Fine-tune a detector on a small dataset and report mAP.', pg_temp.seed_day(30), '{pdf,zip}');
  end if;

  insert into public.join_requests (course_id, student_id, created_at)
  select c.id, v_stu2, now() - interval '5 hours' from public.courses c
  where c.instructor_id = v_inst and c.course_code = 'CS530'
    and not exists (select 1 from public.enrollments e where e.course_id = c.id and e.student_id = v_stu2)
  on conflict (course_id, student_id) do nothing;
end $$;

-- Institutions sample (safe to run again):
--   Riverside University (active, code RIVER26A): admin uniadmin@gmail.com, teacher uniteacher@gmail.com,
--   a teacher waiting for the institution admin (newteacher@gmail.com), and a student (unistudent@gmail.com)
--   enrolled in CS201 Data Structures.
--   Northgate College (pending): its admin northgate@gmail.com waits for the platform admin.
do $$
declare
  v_uni uuid;
  v_north uuid;
  v_t uuid;
  v_s uuid;
  v_c uuid;
begin
  insert into public.institutions (name, code, status) values ('Riverside University', 'RIVER26A', 'active')
  on conflict (code) do nothing;
  select id into v_uni from public.institutions where code = 'RIVER26A';
  insert into public.institutions (name, code, status) values ('Northgate College', 'NORTH26B', 'pending')
  on conflict (code) do nothing;
  select id into v_north from public.institutions where code = 'NORTH26B';

  perform pg_temp.seed_user('uniadmin@gmail.com', 'Dr. Amina Yusuf', 'institution_admin', 'active');
  update public.profiles set institution_id = v_uni where email = 'uniadmin@gmail.com';
  v_t := pg_temp.seed_user('uniteacher@gmail.com', 'Prof. David Okafor', 'instructor', 'active');
  update public.profiles set institution_id = v_uni where id = v_t;
  perform pg_temp.seed_user('newteacher@gmail.com', 'Maria Gomez', 'instructor', 'pending');
  update public.profiles set institution_id = v_uni where email = 'newteacher@gmail.com';
  v_s := pg_temp.seed_user('unistudent@gmail.com', 'Lina Park', 'student', 'active');
  update public.profiles set institution_id = v_uni where id = v_s;
  perform pg_temp.seed_user('northgate@gmail.com', 'Omar Siddiqui', 'institution_admin', 'pending');
  update public.profiles set institution_id = v_north where email = 'northgate@gmail.com';

  if not exists (select 1 from public.courses where instructor_id = v_t and course_code = 'CS201') then
    insert into public.courses (instructor_id, name, course_code, enrollment_code, description, schedule)
    values (v_t, 'Data Structures', 'CS201', 'DS201RVU', 'Lists, trees, graphs and hashing, with weekly labs.', 'Mon & Wed 09:00-10:30')
    returning id into v_c;
    insert into public.assignments (course_id, title, description, current_deadline, allowed_extensions)
    values
      (v_c, 'Lab 1: Linked lists', 'Implement a doubly linked list with tests.', pg_temp.seed_day(4), '{pdf,zip}'),
      (v_c, 'Lab 2: Binary search trees', 'Insert, delete and balance a BST.', pg_temp.seed_day(12), '{pdf,zip}');
    insert into public.enrollments (student_id, course_id) values (v_s, v_c);
  end if;
end $$;

-- Riverside University showcase (safe to run again; it stops if CS305 already exists):
--   3 teachers: Prof. David Okafor (uniteacher@gmail.com), Dr. Sana Ahmed (uniteacher2@gmail.com),
--               Prof. Daniel Kim (uniteacher3@gmail.com), each with a published teacher page.
--   5 courses:  CS201 Data Structures and CS310 Algorithms (Okafor), CS305 Database Systems and
--               CS360 Web Development (Ahmed), CS340 Software Engineering (Kim).
--   4 students, each in several courses from different teachers:
--     Lina Park (unistudent@gmail.com):    CS201, CS305, CS340, plus CS540 from Dr. Wang Lin (an individual teacher)
--     Aisha Khan (unistudent1@gmail.com):  CS201, CS305, CS340, CS360
--     Ben Carter (unistudent2@gmail.com):  CS201, CS310, CS340 (and a pending request for CS305)
--     Sofia Rossi (unistudent3@gmail.com): CS305, CS310, CS340, CS360 (and a pending request for CS201)
--   Past work is handed in and graded, recent work waits for grading, one deadline was moved,
--   and every student has notifications.
do $$
declare
  v_uni uuid;
  v_okafor uuid;
  v_ahmed uuid;
  v_kim uuid;
  v_lina uuid;
  v_aisha uuid;
  v_ben uuid;
  v_sofia uuid;
  v_change uuid;
  r record;
  v_sub uuid;
  v_at timestamptz;
begin
  select id into v_uni from public.institutions where code = 'RIVER26A';
  if v_uni is null then
    raise notice 'Run the institutions sample first.';
    return;
  end if;
  if exists (select 1 from public.courses where enrollment_code = 'DB305RVU') then
    raise notice 'Riverside showcase already exists; nothing to do.';
    return;
  end if;

  v_okafor := pg_temp.seed_user('uniteacher@gmail.com', 'Prof. David Okafor', 'instructor', 'active');
  v_ahmed := pg_temp.seed_user('uniteacher2@gmail.com', 'Dr. Sana Ahmed', 'instructor', 'active');
  v_kim := pg_temp.seed_user('uniteacher3@gmail.com', 'Prof. Daniel Kim', 'instructor', 'active');
  v_lina := pg_temp.seed_user('unistudent@gmail.com', 'Lina Park', 'student', 'active');
  v_aisha := pg_temp.seed_user('unistudent1@gmail.com', 'Aisha Khan', 'student', 'active');
  v_ben := pg_temp.seed_user('unistudent2@gmail.com', 'Ben Carter', 'student', 'active');
  v_sofia := pg_temp.seed_user('unistudent3@gmail.com', 'Sofia Rossi', 'student', 'active');
  update public.profiles set institution_id = v_uni where id in (v_okafor, v_ahmed, v_kim, v_lina, v_aisha, v_ben, v_sofia);

  -- Courses (CS201 already exists from the institutions sample)
  create temp table rv_c (key text primary key, id uuid) on commit drop;
  insert into rv_c select 'c201', id from public.courses where instructor_id = v_okafor and course_code = 'CS201';
  update public.courses set description = 'Lists, trees, graphs and hashing, with weekly programming labs.', schedule = 'Mon & Wed 09:00-10:30', show_on_page = true
  where id = (select id from rv_c where key = 'c201');

  with ins as (
    insert into public.courses (instructor_id, name, course_code, enrollment_code, description, schedule, show_on_page, created_at)
    values
      (v_okafor, 'Algorithms', 'CS310', 'ALG310RV', 'Sorting, graphs, greedy methods and dynamic programming.', 'Tue & Thu 11:00-12:30', true, pg_temp.seed_day(-40)),
      (v_ahmed, 'Database Systems', 'CS305', 'DB305RVU', 'Relational design, SQL, normalization and transactions, with a course project.', 'Mon & Wed 13:00-14:30', true, pg_temp.seed_day(-40)),
      (v_ahmed, 'Web Development', 'CS360', 'WEB360RV', 'HTML, CSS, JavaScript and React, building a real app step by step.', 'Fri 10:00-13:00', true, pg_temp.seed_day(-38)),
      (v_kim, 'Software Engineering', 'CS340', 'SE340RVU', 'Requirements, design, testing and teamwork in a term-long project.', 'Tue 14:00-17:00', true, pg_temp.seed_day(-42))
    returning id, course_code
  )
  insert into rv_c select case course_code when 'CS310' then 'c310' when 'CS305' then 'c305' when 'CS360' then 'c360' else 'c340' end, id from ins;

  -- Assignments: [key, course, title, days from today, hour, minute, instructions]
  create temp table rv_a on commit drop as
  select gen_random_uuid() as id, x.* from (values
    ('ds0', 'c201', 'Quiz 1: Big-O and recursion', -16, 23, 59, 'Ten short questions on complexity and recursive functions.'),
    ('ds1', 'c201', 'Lab 0: Arrays and strings', -9, 23, 59, 'Solve the five warm-up problems and include your tests.'),
    ('ds4', 'c201', 'Midterm project: Text indexer', 22, 23, 59, 'Build a word index for a large text file using a hash table and a BST.'),
    ('al1', 'c310', 'Problem set 1: Sorting', -14, 23, 59, 'Prove the bounds and implement merge sort and quicksort.'),
    ('al2', 'c310', 'Problem set 2: Graphs', -4, 23, 59, 'BFS, DFS and shortest paths on the given graphs.'),
    ('al3', 'c310', 'Problem set 3: Dynamic programming', 6, 23, 59, 'Knapsack, edit distance and longest common subsequence.'),
    ('al4', 'c310', 'Final exam practice quiz', 25, 10, 0, 'A timed practice quiz covering the whole course.'),
    ('db1', 'c305', 'ER diagram for a library', -17, 23, 59, 'Model members, books, loans and fines as an ER diagram.'),
    ('db2', 'c305', 'SQL queries lab', -6, 23, 59, 'Write the twelve queries on the sample university database.'),
    ('db3', 'c305', 'Normalization worksheet', 3, 23, 59, 'Bring the given tables to 3NF and explain each step.'),
    ('db4', 'c305', 'Mini project: Course database', 19, 23, 59, 'Design, build and query a database for course registration.'),
    ('wb1', 'c360', 'Portfolio page in HTML and CSS', -12, 23, 59, 'A responsive one-page portfolio, no frameworks.'),
    ('wb2', 'c360', 'JavaScript quiz', 2, 10, 0, 'Closures, promises and the DOM.'),
    ('wb3', 'c360', 'React to-do app', 14, 23, 59, 'A to-do app with filters and local storage.'),
    ('se1', 'c340', 'Team charter', -19, 23, 59, 'Roles, meeting times and how your team makes decisions.'),
    ('se2', 'c340', 'Requirements document', -7, 23, 59, 'User stories, use cases and acceptance criteria for your project.'),
    ('se3', 'c340', 'Design review slides', 5, 14, 0, 'Architecture and key design decisions, ten slides at most.'),
    ('se4', 'c340', 'Sprint 1 demo', 20, 14, 0, 'A five-minute demo of your first working features.')
  ) as x(key, course, title, off, h, m, descr);

  insert into public.assignments (id, course_id, title, description, current_deadline, created_at, allowed_extensions)
  select a.id, c.id, a.title, a.descr, pg_temp.seed_day(a.off, a.h, a.m),
         least(pg_temp.seed_day(a.off - 14, 9, 0), now() - interval '1 day'), '{pdf,zip}'
  from rv_a a join rv_c c on c.key = a.course;

  -- Enrollments (Lina is already in CS201)
  insert into public.enrollments (student_id, course_id)
  select s.student, c.id
  from (values
    (v_lina, 'c305'), (v_lina, 'c340'),
    (v_aisha, 'c201'), (v_aisha, 'c305'), (v_aisha, 'c340'), (v_aisha, 'c360'),
    (v_ben, 'c201'), (v_ben, 'c310'), (v_ben, 'c340'),
    (v_sofia, 'c305'), (v_sofia, 'c310'), (v_sofia, 'c340'), (v_sofia, 'c360')
  ) as s(student, course) join rv_c c on c.key = s.course
  on conflict do nothing;
  -- Lina also follows an individual teacher: Dr. Wang Lin's Computer Vision course.
  insert into public.enrollments (student_id, course_id)
  select v_lina, id from public.courses where course_code = 'CS540' and enrollment_code = 'CV540KLM'
  on conflict do nothing;
  -- Join dates spread over the first two weeks of term, for the class list.
  update public.enrollments e
  set enrolled_at = pg_temp.seed_day(-62 + abs(hashtext(e.student_id::text || e.course_id::text)) % 12, 9 + abs(hashtext(e.course_id::text)) % 8, 15)
  where e.student_id in (v_lina, v_aisha, v_ben, v_sofia);

  -- The publish trigger notified students already enrolled; replace that with the curated feed below.
  delete from public.notifications where type = 'new_assignment' and assignment_id in (select id from rv_a);

  -- Handed-in work for every past assignment, except: Ben missed the requirements document and
  -- Sofia missed problem set 2; Sofia handed in the ER diagram and Aisha lab 0 a day late.
  -- Older work is graded and returned; work from the last week waits for grading.
  for r in
    select a.id as assignment_id, a.key, a.title, a.off, e.student_id, t.instructor_id
    from rv_a a
    join rv_c c on c.key = a.course
    join public.courses t on t.id = c.id
    join public.enrollments e on e.course_id = c.id
    where a.off < 0 and not (a.key = 'se2' and e.student_id = v_ben) and not (a.key = 'al2' and e.student_id = v_sofia)
  loop
    v_at := pg_temp.seed_day(r.off, 23, 59) - make_interval(days => abs(hashtext(r.key || r.student_id::text)) % 3, hours => 4);
    if r.key = 'db1' and r.student_id = v_sofia then
      v_at := pg_temp.seed_day(r.off + 1, 15, 20);
    elsif r.key = 'ds1' and r.student_id = v_aisha then
      v_at := pg_temp.seed_day(r.off + 1, 10, 5);
    end if;
    insert into public.submissions (assignment_id, student_id, attempt, summary, link, is_late, submitted_at)
    values (r.assignment_id, r.student_id, 1, '', null, v_at > pg_temp.seed_day(r.off, 23, 59), v_at)
    returning id into v_sub;
    insert into public.assignment_progress (student_id, assignment_id, status)
    values (r.student_id, r.assignment_id, 'completed') on conflict do nothing;
    if r.off <= -9 then
      insert into public.grades (assignment_id, student_id, submission_id, marks, feedback, graded_by, graded_at, returned_at)
      values (r.assignment_id, r.student_id, v_sub, 62 + abs(hashtext(r.student_id::text || r.key)) % 37,
              (array['Good work.', 'Well structured and clear.', 'Solid. Check the edge cases.', 'Excellent, well done.'])[1 + abs(hashtext(r.key || r.student_id::text)) % 4],
              r.instructor_id, v_at + interval '4 days', v_at + interval '4 days');
      insert into public.notifications (recipient_id, assignment_id, type, message, is_read, created_at)
      select r.student_id, r.assignment_id, 'graded',
             'Graded: ' || r.title || ' (' || g.marks || '/100)', r.off <= -14, v_at + interval '4 days'
      from public.grades g where g.assignment_id = r.assignment_id and g.student_id = r.student_id;
    end if;
  end loop;

  -- Work in progress on the nearest deadlines
  insert into public.assignment_progress (student_id, assignment_id, status)
  select e.student_id, a.id, 'in_progress'
  from rv_a a join rv_c c on c.key = a.course join public.enrollments e on e.course_id = c.id
  where a.key in ('db3', 'wb2', 'se3', 'al3') and abs(hashtext(a.key || e.student_id::text)) % 2 = 0
  on conflict do nothing;

  -- Dr. Ahmed moved the normalization worksheet from +1 to +3 days.
  insert into public.deadline_changes (assignment_id, previous_deadline, new_deadline, changed_by, reason, changed_at)
  select id, pg_temp.seed_day(1), pg_temp.seed_day(3), v_ahmed, 'Two extra days after the lab session ran over.', now() - interval '5 hours'
  from rv_a where key = 'db3'
  returning id into v_change;

  insert into public.notifications (recipient_id, assignment_id, deadline_change_id, type, message, is_read, created_at)
  select e.student_id, a.id, v_change, 'deadline_changed', 'Deadline changed: Normalization worksheet', false, now() - interval '5 hours'
  from rv_a a join rv_c c on c.key = a.course join public.enrollments e on e.course_id = c.id where a.key = 'db3'
  union all
  select e.student_id, a.id, null, 'reminder', 'Reminder: JavaScript quiz is due within 2 days', false, now() - interval '2 hours'
  from rv_a a join rv_c c on c.key = a.course join public.enrollments e on e.course_id = c.id where a.key = 'wb2'
  union all
  select e.student_id, a.id, null, 'new_assignment', 'New assignment published: ' || a.title, a.key = 'ds4', now() - interval '1 day'
  from rv_a a join rv_c c on c.key = a.course join public.enrollments e on e.course_id = c.id where a.key in ('ds4', 'db4', 'se4', 'al4');

  -- Teacher pages
  insert into public.teacher_pages (instructor_id, slug, title, headline, bio, office_hours, contact_email, show_email, accent, published)
  values
    (v_okafor, 'david-okafor', 'Professor of Computer Science, Riverside University', 'Data structures and algorithms, taught by building things',
     'I teach the core programming courses at Riverside. Labs every week, short quizzes, and a project you will be proud to show. Request to join a course below and I will approve you.',
     'Mon 14:00-16:00, Room B210', 'uniteacher@gmail.com', true, 'blue', true),
    (v_ahmed, 'sana-ahmed', 'Associate Professor, Department of Computing', 'Databases and the modern web',
     'From your first SELECT to a full web app: my courses are hands-on, with real datasets and small weekly tasks. Request to join below.',
     'Wed 15:00-17:00, Room C105', 'uniteacher2@gmail.com', true, 'teal', true),
    (v_kim, 'daniel-kim', 'Professor of Software Engineering', 'Build software the way real teams do',
     'In Software Engineering you work in a team on one project all term: requirements, design, sprints and demos. Request to join and I will add you to a team.',
     'Thu 10:00-12:00, Room B118', 'uniteacher3@gmail.com', false, 'orange', true)
  on conflict (instructor_id) do nothing;

  -- Requests waiting for the teachers
  insert into public.join_requests (course_id, student_id, status, created_at)
  select (select id from rv_c where key = 'c305'), v_ben, 'pending', now() - interval '6 hours'
  union all
  select (select id from rv_c where key = 'c201'), v_sofia, 'pending', now() - interval '2 hours'
  on conflict do nothing;
end $$;

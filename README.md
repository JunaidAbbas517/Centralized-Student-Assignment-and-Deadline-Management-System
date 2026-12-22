# CourseOne: from coursework to insight

Centralized Student Assignment and Deadline Management System.

React + TypeScript + Vite frontend, Supabase (Auth + PostgreSQL + RLS) backend, deployed on GitHub Pages.

## Setup

1. Create a free project at supabase.com.
2. In the SQL editor, run [supabase/schema.sql](supabase/schema.sql) once.
3. Copy `app/.env.example` to `app/.env` and fill in the project URL and **anon** key
   (Project Settings → API). Never put the `service_role` key in the frontend.
4. Under Authentication → URL Configuration, set the **Site URL** to the deployed app
   (e.g. `https://<user>.github.io/<repo>/`) and add both of these to **Redirect URLs**:
   `http://localhost:5173/**` and `https://<user>.github.io/<repo>/**`.
   Confirmation and password-reset emails link back here.
5. For quick testing, turn off "Confirm email" under Authentication → Providers → Email
   (the default mail sender is heavily rate-limited).
6. Run:
   ```
   cd app
   npm install
   npm run dev
   npm test
   ```

## Authentication

- Email and password sign-up and log-in via Supabase Auth (PKCE flow, so email links use
  `?code=` and do not clash with the `#/` routes).
- "Forgot password?" emails a reset link; opening it shows a set-new-password screen.
- The Account page (click your name in the sidebar) edits your display name and password.
- Open email links in the same browser you requested them from (PKCE requirement).
- Notifications: deadline changes and new assignments notify enrolled students automatically;
  reminders for open work due within 48 hours are created when a student opens the app.

## Landing page and pricing

Visitors who are not logged in see the landing page at the app's root (`#/`); **Log in** opens `#/login`.
It presents the product, how it works, the two ways to use it, pricing and an FAQ. Pricing shown:

| Plan | Monthly | Yearly |
|---|---|---|
| Individual teacher | $10 / month | $9 / month ($108 billed yearly) |
| Institution | $50 / month | $40 / month ($480 billed yearly) |
| Students | Free | Free |

Payments are not built yet: the plan buttons open teacher sign-up or institution registration.

## Three login tabs: Individual, Institution, Admin

Every account belongs to one *space*, and the login page has one tab per space. Logging in on the
wrong tab is refused with a hint that names the right one.

| Tab | Who | Who approves them |
|---|---|---|
| **Individual** | Independent teachers and their students | Teachers: the platform admin. Students: no approval |
| **Institution** | Teachers and students of a school, college or university; they sign up with the institution's code | Teachers: their institution's admin. Students: no approval |
| **Admin** | Institution admins, and the platform admin (who is not named in the UI) | Institutions: the platform admin |

- **Registering an institution.** On the Admin tab choose "Register your institution" (or open
  `#/register/institution`). This creates the institution and its first admin, both *pending*. The
  platform admin approves it under **Institutions**, then the institution admin sees its code
  (for example `RIVER26A`) on their overview and shares it.
- **Joining an institution.** On the Institution tab choose "Create an account", enter the code (the
  institution's name is shown as you type), and pick student or teacher. Unknown or unapproved codes
  are refused.
- **Institution admins** see only their institution: its code, figures, courses, teachers and students,
  and they verify its teachers under **Verify teachers**.
- **The platform admin** sees everything, approves or suspends institutions, and verifies individual
  teachers. Admin can never be chosen at sign-up; create the first one once in the SQL editor:

```sql
update public.profiles set role = 'admin', status = 'active' where email = 'admin@example.com';
```

## Teacher pages and one-link join

**Registering as a teacher.** On the login page choose "Create an account" and "I am: A teacher" (or
open `#/register/teacher`; every teacher page links there). The account stays pending until an admin
approves it under **Verify teachers** (teachers of an institution sign up on the Institution tab
instead, and their institution's admin approves them).

**Building the page.** An approved teacher opens **My page** in the sidebar (the dashboard also links
to it). There they edit the public page (address, title, headline, about text, office hours, optional
contact email, colour, published or hidden), **add courses**, and choose which courses to show, with a
description and schedule for each.

**Joining.** Every course is joined by request. A student opens the teacher's page (or a course's join
link), signs up or logs in, and sends a request. The teacher approves or declines it on **My page**;
the student gets a notification when accepted and then stays enrolled in the course.

The public page only ever shows the instructor's profile text and the listed courses' name, code,
description and schedule. Deadlines, assignments, grades and student lists stay behind login.
Logged-out visitors read the page only through `get_teacher_page()`; joining goes through
`join_course()` and `decide_join_request()`. If a new student must confirm their email first, the
request is sent automatically after they log in. Enrollment codes a teacher hands out privately
still enrol a student directly.

## Excel reports for teachers

Teachers download real `.xlsx` files from the **Excel reports** card on their dashboard, or from the
**Gradebook** and **Class list** buttons on a course page:

- **Gradebook** (per course): a row per student and a column per assignment with marks; late work is amber,
  missing work red, and each student gets handed-in, late and missing counts and an average. A class average
  row and a second sheet with per-assignment statistics are included.
- **Class list** (per course): names, emails, join dates, and handed-in and missing counts.
- **Missing work** (all courses): every overdue piece of work nobody handed in, a per-student summary, and a
  list of work due in the next 7 days that has not been handed in yet.

Files are built in the browser (`app/src/lib/reports.ts`, `app/src/lib/xlsx.ts`, no extra dependencies)
from the teacher's own data, so the existing row-level security applies.

## Sample data and test accounts

Run [supabase/seed.sql](supabase/seed.sql) once after the schema to load the same sample as demo mode
(4 courses, 20 assignments, submissions, grades, a moved deadline, Dr. Wang Lin's teacher page at
`#/t/wang-lin` and one pending join request). Every account uses the password `Test@123`:

| Role | Email |
|---|---|
| Admin | `admin@gmail.com` |
| Instructor | `teacher@gmail.com` (pending: `sara@demo.edu`, `lihua@demo.edu`) |
| Student | `student@gmail.com`, `chen@demo.edu` |
| New student (no courses, for trying the join flow) | `newstudent@gmail.com` |
| Institution admin, Riverside University (code `RIVER26A`) | `uniadmin@gmail.com` |
| Riverside teachers | `uniteacher@gmail.com` (Prof. David Okafor: CS201, CS310), `uniteacher2@gmail.com` (Dr. Sana Ahmed: CS305, CS360), `uniteacher3@gmail.com` (Prof. Daniel Kim: CS340); pending: `newteacher@gmail.com` |
| Riverside students | `unistudent@gmail.com` (Lina Park), `unistudent1@gmail.com` (Aisha Khan), `unistudent2@gmail.com` (Ben Carter), `unistudent3@gmail.com` (Sofia Rossi): each in 3-4 courses from different teachers |
| Institution admin waiting for approval, Northgate College | `northgate@gmail.com` |

Log in on the matching tab: individual accounts on **Individual**, Riverside teachers and students on
**Institution**, and both admins (`admin@gmail.com`, `uniadmin@gmail.com`) on **Admin**.

In demo mode (`npm run demo`) the same sample is in memory; the new student is `newstudent@demo.edu`,
and the institution accounts are `uniadmin@`, `uniteacher@`, `uniteacher2@`, `uniteacher3@`, `newteacher@`,
`unistudent@`, `unistudent1@`, `unistudent2@`, `unistudent3@` and `northgate@demo.edu`.

The deployed build sets `VITE_SHOW_TEST_ACCOUNTS=true`, which adds one-click logins for these accounts
to the login page. Remove it from `.github/workflows/deploy.yml` before real users join: anyone can use them.

## Deploying

Push to `main` on GitHub, add repo secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`,
and set Settings → Pages → Source to "GitHub Actions". The workflow in
`.github/workflows/deploy.yml` runs tests, builds, and publishes.

## Security notes

- Role, email, and `current_deadline` cannot be changed directly from the client (column privileges).
- Deadlines change only through `change_deadline()`, which updates the assignment, writes the history row,
  and creates one notification per enrolled student in one transaction.
- Enrolling goes through `enroll_by_code()` or `join_course()`; students cannot list courses they are not in.
- `teacher_pages` and `join_requests` are not readable by anonymous users; the public page comes only from
  `get_teacher_page()`, which returns published pages of active instructors and the contact email only
  when the instructor chose to show it.

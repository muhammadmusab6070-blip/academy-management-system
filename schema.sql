-- =====================================================================
-- Academic Management System (school + academy) — Step 1 schema
-- Target: Supabase / PostgreSQL
-- Roles: admin, teacher, student
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- ENUMS ----------
create type user_role      as enum ('admin', 'teacher', 'student');
create type gender_type    as enum ('male', 'female', 'other');
create type attendance_status as enum ('present', 'absent', 'late', 'leave');
create type voucher_status as enum ('unpaid', 'partial', 'paid', 'waived');
create type payment_method as enum ('cash', 'bank', 'jazzcash', 'easypaisa', 'other');
create type weekday        as enum ('mon','tue','wed','thu','fri','sat','sun');

-- ---------- CORE: USERS ----------
-- One profile per Supabase auth user. Role decides which portal they see.
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        user_role not null,
  full_name   text not null,
  email       text unique,
  phone       text,
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table teachers (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid unique not null references profiles(id) on delete cascade,
  employee_no   text unique not null,
  qualification text,
  joining_date  date,
  salary        numeric(12,2)
);

create table students (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid unique not null references profiles(id) on delete cascade,
  roll_no       text unique not null,
  gender        gender_type,
  date_of_birth date,
  guardian_name text,
  guardian_phone text,
  address       text,
  admission_date date default current_date
);

-- ---------- ACADEMIC STRUCTURE ----------
create table academic_years (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,            -- '2026-27'
  start_date date not null,
  end_date   date not null,
  is_current boolean not null default false
);

create table terms (
  id               uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references academic_years(id) on delete cascade,
  name             text not null,      -- 'Term 1', 'Midterm', 'Final'
  start_date       date,
  end_date         date
);

-- "Class" = school class (Grade 8) or academy program (MDCAT, O-Level)
create table classes (
  id    uuid primary key default gen_random_uuid(),
  name  text not null unique,
  kind  text not null default 'school' check (kind in ('school','academy'))
);

-- Section / batch inside a class, per academic year
create table sections (
  id               uuid primary key default gen_random_uuid(),
  class_id         uuid not null references classes(id) on delete cascade,
  academic_year_id uuid not null references academic_years(id) on delete cascade,
  name             text not null,      -- 'A', 'Morning Batch'
  class_teacher_id uuid references teachers(id),
  unique (class_id, academic_year_id, name)
);

create table subjects (
  id    uuid primary key default gen_random_uuid(),
  code  text unique,
  name  text not null
);

-- Which teacher teaches which subject in which section
create table section_subjects (
  id         uuid primary key default gen_random_uuid(),
  section_id uuid not null references sections(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  teacher_id uuid references teachers(id),
  unique (section_id, subject_id)
);

create table enrollments (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  section_id uuid not null references sections(id) on delete cascade,
  enrolled_on date not null default current_date,
  unique (student_id, section_id)
);

-- ---------- TIMETABLE ----------
create table timetable_slots (
  id                 uuid primary key default gen_random_uuid(),
  section_subject_id uuid not null references section_subjects(id) on delete cascade,
  day                weekday not null,
  start_time         time not null,
  end_time           time not null,
  room               text,
  check (end_time > start_time)
);

-- ---------- ATTENDANCE ----------
create table attendance (
  id                 uuid primary key default gen_random_uuid(),
  enrollment_id      uuid not null references enrollments(id) on delete cascade,
  section_subject_id uuid references section_subjects(id) on delete set null, -- null = daily attendance
  date               date not null,
  status             attendance_status not null,
  marked_by          uuid references teachers(id),
  remarks            text,
  unique (enrollment_id, section_subject_id, date)
);

-- ---------- ASSESSMENTS & RESULTS ----------
create table assessments (
  id                 uuid primary key default gen_random_uuid(),
  section_subject_id uuid not null references section_subjects(id) on delete cascade,
  term_id            uuid references terms(id) on delete set null,
  title              text not null,         -- 'Quiz 1', 'Midterm'
  type               text not null check (type in ('quiz','assignment','midterm','final','practical','other')),
  total_marks        numeric(6,2) not null,
  weightage          numeric(5,2),          -- % towards final grade
  held_on            date
);

create table marks (
  id            uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references assessments(id) on delete cascade,
  enrollment_id uuid not null references enrollments(id) on delete cascade,
  obtained      numeric(6,2),
  remarks       text,
  entered_by    uuid references teachers(id),
  unique (assessment_id, enrollment_id)
);

create table grade_scale (
  id        uuid primary key default gen_random_uuid(),
  min_pct   numeric(5,2) not null,
  max_pct   numeric(5,2) not null,
  grade     text not null,
  gpa_point numeric(3,2)
);

-- ---------- ASSIGNMENTS (LMS-lite) ----------
create table assignments (
  id                 uuid primary key default gen_random_uuid(),
  section_subject_id uuid not null references section_subjects(id) on delete cascade,
  title              text not null,
  description        text,
  file_url           text,
  due_at             timestamptz,
  created_by         uuid references teachers(id),
  created_at         timestamptz not null default now()
);

create table submissions (
  id            uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  enrollment_id uuid not null references enrollments(id) on delete cascade,
  file_url      text,
  answer_text   text,
  submitted_at  timestamptz not null default now(),
  marks         numeric(6,2),
  feedback      text,
  unique (assignment_id, enrollment_id)
);

-- ---------- FEES ----------
create table fee_structures (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references classes(id) on delete cascade,
  title      text not null,                 -- 'Monthly Tuition', 'Admission'
  amount     numeric(10,2) not null,
  recurring  boolean not null default true
);

create table fee_vouchers (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references students(id) on delete cascade,
  voucher_no    text unique not null,
  month         date not null,              -- first day of billed month
  total_amount  numeric(10,2) not null,
  discount      numeric(10,2) not null default 0,
  due_date      date not null,
  status        voucher_status not null default 'unpaid',
  created_at    timestamptz not null default now()
);

create table payments (
  id          uuid primary key default gen_random_uuid(),
  voucher_id  uuid not null references fee_vouchers(id) on delete cascade,
  amount      numeric(10,2) not null,
  method      payment_method not null default 'cash',
  paid_on     date not null default current_date,
  reference   text,
  received_by uuid references profiles(id)
);

-- ---------- ANNOUNCEMENTS ----------
create table announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null,
  audience    text not null default 'all' check (audience in ('all','teachers','students','section')),
  section_id  uuid references sections(id) on delete cascade,
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now()
);

-- ---------- INDEXES ----------
create index on enrollments (section_id);
create index on attendance (date);
create index on marks (enrollment_id);
create index on fee_vouchers (student_id, status);
create index on timetable_slots (section_subject_id, day);

-- =====================================================================
-- ROW LEVEL SECURITY (core pattern; extend per table in Step 2)
-- =====================================================================
create or replace function current_role_name() returns user_role
language sql stable security definer as $$
  select role from profiles where id = auth.uid()
$$;

alter table profiles      enable row level security;
alter table students      enable row level security;
alter table teachers      enable row level security;
alter table attendance    enable row level security;
alter table marks         enable row level security;
alter table fee_vouchers  enable row level security;
alter table announcements enable row level security;

-- Everyone can read their own profile; admin sees all
create policy "own profile or admin" on profiles for select
  using (id = auth.uid() or current_role_name() = 'admin');

-- Admin full access example (repeat for other tables)
create policy "admin all students" on students for all
  using (current_role_name() = 'admin') with check (current_role_name() = 'admin');

-- Student reads own row
create policy "student reads self" on students for select
  using (profile_id = auth.uid());

-- Student reads own marks
create policy "student reads own marks" on marks for select
  using (exists (
    select 1 from enrollments e join students s on s.id = e.student_id
    where e.id = marks.enrollment_id and s.profile_id = auth.uid()
  ));

-- Student reads own fee vouchers
create policy "student reads own vouchers" on fee_vouchers for select
  using (exists (select 1 from students s where s.id = fee_vouchers.student_id and s.profile_id = auth.uid()));

-- Everyone signed in reads announcements; admin writes
create policy "read announcements" on announcements for select using (auth.uid() is not null);
create policy "admin writes announcements" on announcements for all
  using (current_role_name() = 'admin') with check (current_role_name() = 'admin');

-- ================================
-- LoLaKo OSCA Management System Database Schema
-- ================================

-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- ================================
-- USERS TABLE (Admin & Barangay Staff)
-- ================================
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password text not null, -- you can also rely on Supabase Auth
  role text check (role in ('admin', 'staff')) not null,
  barangay text, -- only needed if role = staff
  first_name text,
  last_name text,
  phone text,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- ================================
-- SENIORS TABLE
-- ================================
create table seniors (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  middle_name text,
  birthdate date not null,
  address text,
  barangay text not null,
  phone text,
  email text,
  classification text check (classification in ('local', 'national')) default 'local',
  has_benefit boolean default false, -- true = done get benefit, false = none
  photo_url text,
  emergency_contact_name text,
  emergency_contact_phone text,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- ================================
-- EVENTS TABLE
-- ================================
create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  event_time time,
  location text,
  created_by uuid references users(id) on delete cascade,
  scope text check (scope in ('municipality', 'barangay')) not null,
  barangay text, -- only used if scope = 'barangay'
  status text check (status in ('upcoming', 'ongoing', 'completed', 'cancelled')) default 'upcoming',
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- ================================
-- ATTENDANCE TABLE
-- ================================
create table attendance (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade,
  senior_id uuid references seniors(id) on delete cascade,
  status text check (status in ('present', 'absent')) default 'present',
  notes text,
  created_at timestamp default now(),
  updated_at timestamp default now(),
  unique(event_id, senior_id) -- prevent duplicate attendance records
);

-- ================================
-- BENEFITS DISTRIBUTION TABLE
-- ================================
create table benefits (
  id uuid primary key default gen_random_uuid(),
  senior_id uuid references seniors(id) on delete cascade,
  benefit_name text not null,
  benefit_type text check (benefit_type in ('cash', 'goods', 'services', 'other')) default 'cash',
  amount decimal(10,2),
  date_given date default now(),
  given_by uuid references users(id),
  notes text,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- ================================
-- REPORTS TABLE (for tracking generated reports)
-- ================================
create table reports (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text check (type in ('seniors', 'benefits', 'attendance', 'events', 'summary')) not null,
  filters jsonb, -- store filter criteria as JSON
  generated_by uuid references users(id),
  file_url text,
  created_at timestamp default now()
);

-- ================================
-- NOTIFICATIONS TABLE
-- ================================
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  title text not null,
  message text not null,
  type text check (type in ('info', 'warning', 'success', 'error')) default 'info',
  is_read boolean default false,
  created_at timestamp default now()
);

-- ================================
-- INDEXES for better performance
-- ================================
create index idx_seniors_barangay on seniors(barangay);
create index idx_seniors_classification on seniors(classification);
create index idx_seniors_has_benefit on seniors(has_benefit);
create index idx_seniors_birthdate on seniors(birthdate);

create index idx_events_scope on events(scope);
create index idx_events_barangay on events(barangay);
create index idx_events_date on events(event_date);
create index idx_events_created_by on events(created_by);

create index idx_attendance_event_id on attendance(event_id);
create index idx_attendance_senior_id on attendance(senior_id);
create index idx_attendance_status on attendance(status);

create index idx_benefits_senior_id on benefits(senior_id);
create index idx_benefits_date_given on benefits(date_given);
create index idx_benefits_given_by on benefits(given_by);

create index idx_notifications_user_id on notifications(user_id);
create index idx_notifications_is_read on notifications(is_read);

-- ================================
-- TRIGGERS for updated_at timestamps
-- ================================
create or replace function update_updated_at_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

create trigger update_users_updated_at before update on users
    for each row execute function update_updated_at_column();

create trigger update_seniors_updated_at before update on seniors
    for each row execute function update_updated_at_column();

create trigger update_events_updated_at before update on events
    for each row execute function update_updated_at_column();

create trigger update_attendance_updated_at before update on attendance
    for each row execute function update_updated_at_column();

create trigger update_benefits_updated_at before update on benefits
    for each row execute function update_updated_at_column();

-- ================================
-- FUNCTIONS for business logic
-- ================================

-- Function to update senior's benefit status
create or replace function update_senior_benefit_status()
returns trigger as $$
begin
    if TG_OP = 'INSERT' or TG_OP = 'UPDATE' then
        -- Update senior's has_benefit status
        update seniors 
        set has_benefit = true,
            updated_at = now()
        where id = new.senior_id;
        return new;
    elsif TG_OP = 'DELETE' then
        -- Check if senior has any other benefits
        if not exists (select 1 from benefits where senior_id = old.senior_id) then
            update seniors 
            set has_benefit = false,
                updated_at = now()
            where id = old.senior_id;
        end if;
        return old;
    end if;
    return null;
end;
$$ language plpgsql;

-- Trigger to automatically update senior benefit status
create trigger update_senior_benefit_trigger
    after insert or update or delete on benefits
    for each row execute function update_senior_benefit_status();

-- Function to get senior statistics
create or replace function get_senior_stats(p_barangay text default null)
returns table (
    total_seniors bigint,
    local_seniors bigint,
    national_seniors bigint,
    with_benefits bigint,
    without_benefits bigint
) as $$
begin
    return query
    select 
        count(*) as total_seniors,
        count(*) filter (where classification = 'local') as local_seniors,
        count(*) filter (where classification = 'national') as national_seniors,
        count(*) filter (where has_benefit = true) as with_benefits,
        count(*) filter (where has_benefit = false) as without_benefits
    from seniors
    where (p_barangay is null or barangay = p_barangay);
end;
$$ language plpgsql;

-- ================================
-- SAMPLE DATA (for testing)
-- ================================

-- Insert sample admin user
insert into users (email, password, role, first_name, last_name) 
values ('admin@lolako.com', 'admin123', 'admin', 'Admin', 'User');

-- Insert sample staff user
insert into users (email, password, role, barangay, first_name, last_name) 
values ('staff@lolako.com', 'staff123', 'staff', 'Poblacion', 'Staff', 'User');

-- Insert sample seniors
insert into seniors (first_name, last_name, birthdate, address, barangay, phone, classification) values
('Juan', 'Dela Cruz', '1950-05-15', '123 Main St', 'Poblacion', '09123456789', 'local'),
('Maria', 'Santos', '1945-08-20', '456 Oak Ave', 'Poblacion', '09123456790', 'national'),
('Pedro', 'Garcia', '1955-12-10', '789 Pine St', 'Alae', '09123456791', 'local'),
('Ana', 'Lopez', '1940-03-25', '321 Elm St', 'Alae', '09123456792', 'national');

-- Insert sample events
insert into events (title, description, event_date, event_time, location, created_by, scope, barangay) 
select 
    'Monthly Meeting',
    'Regular monthly meeting for senior citizens',
    '2024-02-15',
    '09:00:00',
    'Barangay Hall',
    u.id,
    'barangay',
    'Poblacion'
from users u where u.role = 'staff' and u.barangay = 'Poblacion'
limit 1;

insert into events (title, description, event_date, event_time, location, created_by, scope) 
select 
    'Municipality-wide Health Check',
    'Free health check for all senior citizens',
    '2024-02-20',
    '08:00:00',
    'Municipal Health Center',
    u.id,
    'municipality'
from users u where u.role = 'admin'
limit 1;

-- Insert sample benefits
insert into benefits (senior_id, benefit_name, benefit_type, amount, given_by)
select 
    s.id,
    'Social Pension',
    'cash',
    500.00,
    u.id
from seniors s, users u 
where s.barangay = 'Poblacion' and u.role = 'staff' and u.barangay = 'Poblacion'
limit 2;

-- ================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ================================

-- Enable RLS on all core tables
alter table users enable row level security;
alter table seniors enable row level security;
alter table events enable row level security;
alter table attendance enable row level security;
alter table benefits enable row level security;
alter table reports enable row level security;
alter table notifications enable row level security;

-- ================================
-- USERS TABLE POLICIES
-- ================================

-- Allow users to view their own profile
create policy "Staff can view their own profile"
on users for select
using (auth.uid() = id);

-- Allow admins to view all users
create policy "Admin can view all users"
on users for select
using (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- Prevent staff from modifying others
create policy "Users can update themselves"
on users for update
using (auth.uid() = id);

-- Admins can update any user
create policy "Admin can update all"
on users for update
using (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- Admins can insert users
create policy "Admin can insert users"
on users for insert
with check (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- Admins can delete users
create policy "Admin can delete users"
on users for delete
using (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- ================================
-- SENIORS TABLE POLICIES
-- ================================

-- Admin can access all seniors
create policy "Admin can manage all seniors"
on seniors for all
using (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- Staff can only manage seniors in their barangay
create policy "Staff can manage seniors in their barangay"
on seniors for all
using (exists (
  select 1 from users u
  where u.id = auth.uid() 
    and u.role = 'staff' 
    and u.barangay = seniors.barangay
));

-- ================================
-- EVENTS TABLE POLICIES
-- ================================

-- Admin can manage all events
create policy "Admin can manage all events"
on events for all
using (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- Staff can only manage barangay events they created
create policy "Staff can manage their barangay events"
on events for all
using (exists (
  select 1 from users u
  where u.id = auth.uid()
    and u.role = 'staff'
    and u.barangay = events.barangay
    and events.scope = 'barangay'
));

-- Staff can view municipality-wide events
create policy "Staff can view municipality events"
on events for select
using (scope = 'municipality' or exists (
  select 1 from users u
  where u.id = auth.uid()
    and u.role = 'staff'
    and u.barangay = events.barangay
    and events.scope = 'barangay'
));

-- ================================
-- ATTENDANCE TABLE POLICIES
-- ================================

-- Admin can manage all attendance
create policy "Admin can manage all attendance"
on attendance for all
using (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- Staff can manage attendance for their barangay's events
create policy "Staff can manage attendance for barangay events"
on attendance for all
using (exists (
  select 1 
  from users u 
  join events e on e.id = attendance.event_id
  where u.id = auth.uid()
    and u.role = 'staff'
    and u.barangay = e.barangay
    and e.scope = 'barangay'
));

-- ================================
-- BENEFITS TABLE POLICIES
-- ================================

-- Admin can manage all benefits
create policy "Admin can manage all benefits"
on benefits for all
using (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- Staff can manage benefits for seniors in their barangay
create policy "Staff can manage benefits for their barangay"
on benefits for all
using (exists (
  select 1 
  from users u 
  join seniors s on s.id = benefits.senior_id
  where u.id = auth.uid()
    and u.role = 'staff'
    and u.barangay = s.barangay
));

-- ================================
-- REPORTS TABLE POLICIES
-- ================================

-- Admin can manage all reports
create policy "Admin can manage all reports"
on reports for all
using (exists (
  select 1 from users u
  where u.id = auth.uid() and u.role = 'admin'
));

-- Staff can manage their own reports
create policy "Staff can manage their own reports"
on reports for all
using (auth.uid() = generated_by);

-- ================================
-- NOTIFICATIONS TABLE POLICIES
-- ================================

-- Users can manage their own notifications
create policy "Users can manage their own notifications"
on notifications for all
using (auth.uid() = user_id);

-- ================================
-- VIEWS for easier querying
-- ================================

-- View for senior details with age
create view senior_details as
select 
    s.*,
    extract(year from age(s.birthdate)) as age,
    case 
        when s.has_benefit then 'With Benefits'
        else 'No Benefits'
    end as benefit_status
from seniors s;

-- View for event details with creator info
create view event_details as
select 
    e.*,
    u.first_name as creator_first_name,
    u.last_name as creator_last_name,
    u.role as creator_role
from events e
left join users u on e.created_by = u.id;

-- View for attendance with senior and event details
create view attendance_details as
select 
    a.*,
    s.first_name as senior_first_name,
    s.last_name as senior_last_name,
    s.barangay as senior_barangay,
    e.title as event_title,
    e.event_date,
    e.scope as event_scope
from attendance a
join seniors s on a.senior_id = s.id
join events e on a.event_id = e.id;

-- View for benefits with senior details
create view benefit_details as
select 
    b.*,
    s.first_name as senior_first_name,
    s.last_name as senior_last_name,
    s.barangay as senior_barangay,
    u.first_name as given_by_first_name,
    u.last_name as given_by_last_name
from benefits b
join seniors s on b.senior_id = s.id
left join users u on b.given_by = u.id;

-- ================================
-- COMMENTS for documentation
-- ================================

comment on table users is 'System users including admins and barangay staff';
comment on table seniors is 'Senior citizen records with local/national classification';
comment on table events is 'Events and meetings for senior citizens';
comment on table attendance is 'Attendance records for events';
comment on table benefits is 'Benefits distribution tracking';
comment on table reports is 'Generated reports history';
comment on table notifications is 'System notifications for users';

comment on column seniors.classification is 'local = barangay-level, national = municipality-level';
comment on column seniors.has_benefit is 'true if senior has received any benefit';
comment on column events.scope is 'municipality = all barangays, barangay = specific barangay only';
comment on column benefits.benefit_type is 'Type of benefit: cash, goods, services, other';

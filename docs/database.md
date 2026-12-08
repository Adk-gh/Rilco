# RILCO SYS - Supabase Database Schema

This document contains all SQL queries needed to create the Supabase PostgreSQL database for the RILCO SYS system.

## Prerequisites

* Supabase project created
* SQL Editor access
* Node.js environment (for local development)

## Enable Required Extensions

```SQL
-- Enable UUID extension for primary keys
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto for password hashing (if storing passwords directly)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
```

***

## Core Tables

### 1. `roles` Table

```SQL
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default roles
INSERT INTO roles (name, description) VALUES
  ('Admin', 'Full system access - all modules and functions'),
  ('Office Staff', 'Administrative duties, self-management'),
  ('Warehouse Staff', 'Warehouse operations, self-management'),
  ('Driver', 'Trip execution, self-management'),
  ('Safety Officer', 'Site safety, monitoring worker attendance');
```

### 2. `users` / `employee_profiles` Table

```SQL
-- Note: Supabase auth.users handles authentication
-- This table extends auth.users with employee-specific data
CREATE TABLE employee_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_id VARCHAR(20) UNIQUE NOT NULL, -- Unique employee ID (e.g., EMP-001)
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  department VARCHAR(50),
  position VARCHAR(50),
  role_id UUID REFERENCES roles(id),
  employment_type VARCHAR(20) DEFAULT 'Regular' CHECK (employment_type IN ('Regular', 'Casual', 'Contract', 'Part-time')),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'on_leave')),
  date_hired TIMESTAMP WITH TIME ZONE,
  date_left TIMESTAMP WITH TIME ZONE,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_employee_profiles_role_id ON employee_profiles(role_id);
CREATE INDEX idx_employee_profiles_department ON employee_profiles(department);
CREATE INDEX idx_employee_profiles_status ON employee_profiles(status);
```

### 3. `projects` Table

```SQL
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  client VARCHAR(100),
  description TEXT,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'on_hold', 'completed', 'cancelled')),
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  budget NUMERIC(12, 2),
  manager_id UUID REFERENCES employee_profiles(id),
  location VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_manager_id ON projects(manager_id);
```

### 4. `attendance_logs` Table

```SQL
CREATE TABLE attendance_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES employee_profiles(id) ON DELETE CASCADE,
  punch_type VARCHAR(20) NOT NULL CHECK (punch_type IN ('AM_IN', 'AM_OUT', 'PM_IN', 'PM_OUT')),
  punch_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'present' CHECK (status IN ('present', 'late', 'absent', 'half_day', 'on_leave')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_attendance_employee_id ON attendance_logs(employee_id);
CREATE INDEX idx_attendance_punch_time ON attendance_logs(punch_time);
CREATE INDEX idx_attendance_punch_type ON attendance_logs(punch_type);
```

### 5. `overtime_logs` Table

```SQL
CREATE TABLE overtime_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES employee_profiles(id) ON DELETE CASCADE,
  ot_date DATE NOT NULL,
  ot_in_time TIMESTAMP WITH TIME ZONE,
  ot_out_time TIMESTAMP WITH TIME ZONE,
  regular_hours NUMERIC(5, 2) DEFAULT 0,
  overtime_hours NUMERIC(5, 2) DEFAULT 0,
  status VARCHAR(20) DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by UUID REFERENCES employee_profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  remarks TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_overtime_employee_id ON overtime_logs(employee_id);
CREATE INDEX idx_overtime_date ON overtime_logs(ot_date);
CREATE INDEX idx_overtime_status ON overtime_logs(status);
```

### 6. `leaves` Table

```SQL
CREATE TABLE leaves (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES employee_profiles(id) ON DELETE CASCADE,
  leave_type VARCHAR(20) NOT NULL CHECK (leave_type IN ('vacation', 'sick', 'personal', 'emergency', 'maternity', 'paternity', 'SIL')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  approved_by UUID REFERENCES employee_profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  remarks TEXT,
  days_requested NUMERIC(3, 1) DEFAULT 0,
  days_approved NUMERIC(3, 1) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_leaves_employee_id ON leaves(employee_id);
CREATE INDEX idx_leaves_leave_type ON leaves(leave_type);
CREATE INDEX idx_leaves_status ON leaves(status);
CREATE INDEX idx_leaves_dates ON leaves(start_date, end_date);
```

### 7. `leave_balances` Table

```SQL
CREATE TABLE leave_balances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES employee_profiles(id) ON DELETE CASCADE UNIQUE,
  vacation_days NUMERIC(5, 2) DEFAULT 15.0,
  sick_days NUMERIC(5, 2) DEFAULT 10.0,
  personal_days NUMERIC(5, 2) DEFAULT 5.0,
  SIL_days NUMERIC(5, 2) DEFAULT 5.0, -- Service Incentive Leave
  used_vacation NUMERIC(5, 2) DEFAULT 0,
  used_sick NUMERIC(5, 2) DEFAULT 0,
  used_personal NUMERIC(5, 2) DEFAULT 0,
  used_SIL NUMERIC(5, 2) DEFAULT 0,
  carry_over_days NUMERIC(5, 2) DEFAULT 0,
  reset_date DATE DEFAULT (DATE_TRUNC('year', NOW()) + INTERVAL '1 year' - INTERVAL '1 day'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_leave_balances_employee_id ON leave_balances(employee_id);
```

### 8. `driver_trips` Table

```SQL
CREATE TABLE driver_trips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES employee_profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id),
  origin VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  purpose TEXT,
  departure_date TIMESTAMP WITH TIME ZONE NOT NULL,
  departure_time TIME WITH TIME ZONE NOT NULL,
  arrival_date TIMESTAMP WITH TIME ZONE,
  arrival_time TIME WITH TIME ZONE,
  distance_km NUMERIC(8, 2),
  fuel_consumed NUMERIC(8, 2), -- in liters or gallons
  status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_driver_trips_driver_id ON driver_trips(driver_id);
CREATE INDEX idx_driver_trips_status ON driver_trips(status);
CREATE INDEX idx_driver_trips_departure_date ON driver_trips(departure_date);
CREATE INDEX idx_driver_trips_project_id ON driver_trips(project_id);
```

### 9. `time_entries` Table

```SQL
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID REFERENCES employee_profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  clock_in_time TIME WITH TIME ZONE,
  clock_out_time TIME WITH TIME ZONE,
  break_start TIME WITH TIME ZONE,
  break_end TIME WITH TIME ZONE,
  total_hours NUMERIC(5, 2) DEFAULT 0,
  regular_hours NUMERIC(5, 2) DEFAULT 0,
  overtime_hours NUMERIC(5, 2) DEFAULT 0,
  status VARCHAR(20) DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late', 'half_day', 'on_leave')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_time_entries_employee_id ON time_entries(employee_id);
CREATE INDEX idx_time_entries_date ON time_entries(date);
CREATE INDEX idx_time_entries_status ON time_entries(status);
```

### 10. `procedures` Table

```SQL
CREATE TABLE procedures (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  description TEXT,
  content TEXT, -- Can store file path, URL, or rich text
  status VARCHAR(20) DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_by UUID REFERENCES employee_profiles(id),
  department_restricted VARCHAR(50), -- e.g., 'Warehouse', 'Safety', 'Admin'
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for frequent lookups
CREATE INDEX idx_procedures_category ON procedures(category);
CREATE INDEX idx_procedures_status ON procedures(status);
CREATE INDEX idx_procedures_created_by ON procedures(created_by);
```

***

## Real-time Subscription Tables

Enable real-time on these tables for live updates:

```SQL
-- Enable real-time for these tables
ALTER TABLE attendance_logs REALTIME;
ALTER TABLE overtime_logs REALTIME;
ALTER TABLE leaves REALTIME;
ALTER TABLE driver_trips REALTIME;
ALTER TABLE time_entries REALTIME;
ALTER TABLE employee_profiles REALTIME;
ALTER TABLE procedures REALTIME;
```

***

## Row Level Security (RLS) Policies

### Enable RLS on all tables

```SQL
-- Enable RLS on all tables
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE overtime_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaves ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE procedures ENABLE ROW LEVEL SECURITY;
```

### RLS Policies by Role

```SQL
-- Roles table - public read access
CREATE POLICY "Roles are publicly viewable" ON roles
  FOR SELECT USING (true);

-- Employee profiles - authenticated users can view their own profile
CREATE POLICY "Users can view own profile" ON employee_profiles
  FOR SELECT USING (auth.uid() = id);

-- Admin can view all employees
CREATE POLICY "Admins can view all employees" ON employee_profiles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM employee_profiles
      WHERE id = auth.uid() AND role_id = (SELECT id FROM roles WHERE name = 'Admin')
    )
  );

-- Attendance logs - employees can view own, admins can view all
CREATE POLICY "Employees can view own attendance" ON attendance_logs
  FOR SELECT USING (employee_id = auth.uid());

CREATE POLICY "Admins can view all attendance" ON attendance_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM employee_profiles
      WHERE id = auth.uid() AND role_id = (SELECT id FROM roles WHERE name = 'Admin')
    )
  );

-- Similar policies for other tables...

-- Leave requests - employees can view own, admins can view all, safety can view their department
CREATE POLICY "Employees can view own leaves" ON leaves
  FOR SELECT USING (employee_id = auth.uid());

CREATE POLICY "Admins can view all leaves" ON leaves
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM employee_profiles
      WHERE id = auth.uid() AND role_id = (SELECT id FROM roles WHERE name = 'Admin')
    )
  );

-- Driver trips - drivers can view own, admins can view all
CREATE POLICY "Drivers can view own trips" ON driver_trips
  FOR SELECT USING (driver_id = auth.uid());

CREATE POLICY "Admins can view all trips" ON driver_trips
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM employee_profiles
      WHERE id = auth.uid() AND role_id = (SELECT id FROM roles WHERE name = 'Admin')
    )
  );
```

***

## Sample Data Insertion Queries

### Insert Sample Roles (if not using INSERT above)

```SQL
-- Roles already inserted in CREATE TABLE statement above
```

### Insert Sample Employee

```SQL
-- First, get the Admin role ID
DO $$
DECLARE
  admin_role_id UUID;
BEGIN
  SELECT id INTO admin_role_id FROM roles WHERE name = 'Admin';
  
  INSERT INTO employee_profiles (
    id, employee_id, full_name, email, phone, department, 
    position, role_id, employment_type, status, date_hired
  ) VALUES (
    gen_random_uuid(), 'EMP-001', 'Admin User', 'admin@rilco.com', 
    '0912345678', 'Administration', 'System Administrator', 
    admin_role_id, 'Regular', 'active', NOW()
  );
END $$;
```

### Insert Sample Project

```SQL
INSERT INTO projects (name, client, description, status, start_date, budget, manager_id)
VALUES (
  'ANNE KLEIN', 'Anne Klein International', 
  'Fashion retail project', 'active', NOW(), 50000.00, NULL
);
```

### Insert Sample Attendance Log

```SQL
INSERT INTO attendance_logs (employee_id, punch_type, punch_time, status)
VALUES (
  (SELECT id FROM employee_profiles WHERE employee_id = 'EMP-001'),
  'AM_IN', NOW() - INTERVAL '8 hours', 'present'
);
```

### Insert Sample Overtime Log

```SQL
INSERT INTO overtime_logs (employee_id, ot_date, ot_in_time, ot_out_time, regular_hours, overtime_hours, status)
VALUES (
  (SELECT id FROM employee_profiles WHERE employee_id = 'EMP-001'),
  CURRENT_DATE, NOW(), NOW() + INTERVAL '2 hours', 8.0, 2.0, 'approved'
);
```

### Insert Sample Leave Request

```SQL
INSERT INTO leaves (employee_id, leave_type, start_date, end_date, reason, status)
VALUES (
  (SELECT id FROM employee_profiles WHERE employee_id = 'EMP-002'),
  'vacation', CURRENT_DATE + INTERVAL '1 day', CURRENT_DATE + INTERVAL '5 days',
  'Vacation leave', 'pending'
);
```

### Insert Sample Leave Balance

```SQL
INSERT INTO leave_balances (employee_id, vacation_days, sick_days, personal_days, SIL_days)
VALUES (
  (SELECT id FROM employee_profiles WHERE employee_id = 'EMP-002'),
  15.0, 10.0, 5.0, 5.0
);
```

### Insert Sample Driver Trip

```SQL
INSERT INTO driver_trips (driver_id, project_id, origin, destination, purpose, departure_date, departure_time, status)
VALUES (
  (SELECT id FROM employee_profiles WHERE employee_id = 'EMP-DRV-001'),
  (SELECT id FROM projects WHERE name = 'ANNE KLEIN'),
  'RILCO Office', 'ANNE KLEIN Branch', 'Delivery run', 
  CURRENT_DATE, NOW() + INTERVAL '1 hour', 'scheduled'
);
```

### Insert Sample Time Entry

```SQL
INSERT INTO time_entries (employee_id, date, clock_in_time, clock_out_time, total_hours, status)
VALUES (
  (SELECT id FROM employee_profiles WHERE employee_id = 'EMP-001'),
  CURRENT_DATE, NOW() - INTERVAL '1 hour', NOW(), 8.0, 'present'
);
```

### Insert Sample Procedure

```SQL
INSERT INTO procedures (title, category, description, status, created_by, department_restricted, file_url)
VALUES (
  'Safety Protocol Handbook', 'Safety', 
  'Company safety procedures and guidelines', 'published',
  (SELECT id FROM employee_profiles WHERE employee_id = 'EMP-001'),
  'Safety Officer', '/procedures/safety-protocol.pdf'
);
```

***

## Migration Script

Run these in order via Supabase SQL Editor:

```Shell
# 1. Enable extensions
-- Run the "Enable Required Extensions" section

# 2. Create core tables
-- Run "Core Tables" sections (1-10)

# 3. Enable RLS
-- Run "Row Level Security (RLS) Policies"

# 4. Enable real-time
-- Run "Real-time Subscription Tables"

# 5. Insert sample data
-- Run "Sample Data Insertion Queries" (optional)
```

***

## Supabase Dashboard Configuration

After running the SQL, ensure in your Supabase Dashboard:

1. **Authentication Settings**: Configure email/password providers
2. **RLS Policies**: Verify all policies are correctly set
3. **Real-time**: Verify real-time is enabled for the tables listed above
4. **Storage**: Create storage buckets if needed for procedure documents:
   * `procedures/` - for SOP documents
   * `employees/` - for employee avatars

***

## ER Diagram Summary

```
┌─────────┐      ┌─────────────┐      ┌─────────────┐
│  roles  │      │ employee_profiles│   │   projects  │
├─────────┤      ├─────────────┤      ├─────────────┤
│ id (PK) │◄────►│ id (PK, FK)   │◄────►│ id (PK)     │
│ name    │      │ employee_id   │      │ name        │
└─────────┘      │ role_id       │      │ client      │
                 │ full_name     │      │ description │
                 │ ...           │      │ manager_id  │
                 └─────────────┘      │ ...         │
                                    └─────────────┘
                                       │
                                       ▼
                                    ┌─────────────┐
                                    │ attendance_logs│
                                    ├─────────────┤
                                    │ id (PK)     │
                                    │ employee_id(FK)│
                                    │ punch_type  │
                                    │ punch_time  │
                                    └─────────────┘
                                       │
                                       ▼
                                    ┌─────────────┐
                                    │ overtime_logs│
                                    ├─────────────┤
                                    │ id (PK)     │
                                    │ employee_id(FK)│
                                    │ ot_date     │
                                    │ ot_in/out   │
                                    └─────────────┘
                                       │
                                       ▼
                                    ┌─────────────┐
                                    │  leaves     │
                                    ├─────────────┤
                                    │ id (PK)     │
                                    │ employee_id(FK)│
                                    │ leave_type  │
                                    │ start/end   │
                                    └─────────────┘
                                       │
                                       ▼
                                    ┌─────────────┐
                                    │ driver_trips│
                                    ├─────────────┤
                                    │ id (PK)     │
                                    │ driver_id(FK)│
                                    │ origin/dest │
                                    │ departure   │
                                    └─────────────┘
                                       │
                                       ▼
                                    ┌─────────────┐
                                    │ time_entries│
                                    ├─────────────┤
                                    │ id (PK)     │
                                    │ employee_id(FK)│
                                    │ clock_in/out│
                                    └─────────────┘
                                       │
                                       ▼
                                    ┌─────────────┐
                                    │ leave_balances│
                                    ├─────────────┤
                                    │ id (PK)     │
                                    │ employee_id(FK)│
                                    │ vacation/SIL days│
                                    └─────────────┘
                                       │
                                       ▼
                                    ┌─────────────┐
                                    │ procedures  │
                                    ├─────────────┤
                                    │ id (PK)     │
                                    │ created_by(FK)│
                                    │ title, content│
                                    └─────────────┘
```

***

## Notes & Best Practices

1. **UUID Primary Keys**: All tables use UUIDs for primary keys (generated via `uuid_generate_v4()` or `gen_random_uuid()`)

2. **Timestamps**: All tables have `created_at` and `updated_at` columns with `NOW()` defaults

3. **Foreign Keys**: Proper referential integrity with `ON DELETE CASCADE` where appropriate

4. **Check Constraints**: Validate enum-like values (status types, leave types, etc.)

5. **Indexing**: Strategic indexes on foreign keys and frequently filtered columns

6. **RLS**: Row Level Security enabled on all tables for data protection

7. **Real-time**: Enable real-time subscription on tables that need live updates

8. **Backup**: Regular database backups recommended

9. **Migration**: Use Supabase migration system for future schema changes:
   * `supabase migration new initial`
   * `supabase migration up`

10. **Storage**: Consider Supabase Storage for files (procedures PDFs, employee avatars) rather than storing BLOBs in PostgreSQL

***

*Last Generated: 2026-12-07*
*Database: Supabase PostgreSQL for RILCO SYS HR & Time Tracking System*

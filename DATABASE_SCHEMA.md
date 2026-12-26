# Database Schema Documentation

## Overview
This document describes the complete database schema for the clinic management system.

## Tables

### 1. Patients
Stores patient information.

**Columns:**
- `id` (uuid, PK) - Unique patient identifier
- `first_name` (text, NOT NULL) - Patient's first name
- `last_name` (text, NOT NULL) - Patient's last name
- `phone` (text, NOT NULL) - Patient's phone number
- `email` (text, NULLABLE) - Patient's email address
- `created_at` (timestamp) - Record creation timestamp
- `updated_at` (timestamp) - Record last update timestamp

**RLS Policies:**
- SELECT: Signed-in dashboard users

**Relationships:**
- One-to-Many with `appointments` (patient_id)
- One-to-Many with `calls` (patient_id)

---

### 2. Doctors
Stores doctor information and status.

**Columns:**
- `id` (uuid, PK) - Unique doctor identifier
- `first_name` (text, NOT NULL) - Doctor's first name
- `last_name` (text, NOT NULL) - Doctor's last name
- `specialization` (text, NULLABLE) - Medical specialization
- `email` (text, NULLABLE) - Doctor's email address
- `phone` (text, NULLABLE) - Doctor's phone number
- `status` (text, DEFAULT 'active') - Doctor's active status
- `created_at` (timestamp) - Record creation timestamp
- `updated_at` (timestamp) - Record last update timestamp

**RLS Policies:**
- SELECT: Signed-in dashboard users

**Relationships:**
- One-to-Many with `appointments` (doctor_id)
- One-to-Many with `doctor_availability` (doctor_id)
- One-to-Many with `doctor_exceptions` (doctor_id)

---

### 3. Appointments
Stores appointment information between patients and doctors.

**Columns:**
- `id` (uuid, PK) - Unique appointment identifier
- `patient_id` (uuid, FK → patients.id) - Reference to patient
- `doctor_id` (uuid, FK → doctors.id) - Reference to doctor
- `appointment_datetime` (timestamp, NOT NULL) - Appointment date and time
- `duration_minutes` (integer, DEFAULT 30) - Appointment duration in minutes
- `status` (text, DEFAULT 'scheduled') - Appointment status
- `appointment_type` (text, DEFAULT 'regular') - Type of appointment
- `notes` (text, NULLABLE) - Additional notes
- `created_at` (timestamp) - Record creation timestamp
- `updated_at` (timestamp) - Record last update timestamp

**RLS Policies:**
- SELECT: Signed-in dashboard users
- UPDATE: Signed-in dashboard users

**Relationships:**
- Many-to-One with `patients` (patient_id)
- Many-to-One with `doctors` (doctor_id)

---

### 4. Calls
Stores call records with patients.

**Columns:**
- `id` (uuid, PK) - Unique call identifier
- `patient_id` (uuid, FK → patients.id) - Reference to patient
- `caller_name` (text, NOT NULL) - Name of the caller
- `call_type` (text, NOT NULL) - Type of call
- `outcome` (text, NOT NULL) - Call outcome
- `duration` (text, NOT NULL) - Call duration
- `date_time` (timestamp, NOT NULL) - Call date and time
- `transcript` (text, NULLABLE) - Call transcript
- `created_at` (timestamp) - Record creation timestamp
- `updated_at` (timestamp) - Record last update timestamp

**RLS Policies:**
- SELECT: Signed-in dashboard users

**Relationships:**
- Many-to-One with `patients` (patient_id)

---

### 5. Doctor Availability
Stores weekly availability schedules for doctors.

**Columns:**
- `id` (uuid, PK) - Unique availability identifier
- `doctor_id` (uuid, FK → doctors.id) - Reference to doctor
- `day_of_week` (integer, NOT NULL) - Day of week (0-6, 0=Sunday)
- `start_time` (time, NOT NULL) - Start time of availability
- `end_time` (time, NOT NULL) - End time of availability
- `effective_from` (date, NULLABLE) - Start date of this schedule
- `effective_until` (date, NULLABLE) - End date of this schedule
- `slot_duration_minutes` (integer, DEFAULT 30) - Duration of each appointment slot
- `is_active` (boolean, DEFAULT true) - Whether this schedule is active
- `created_at` (timestamp) - Record creation timestamp

**RLS Policies:**
- SELECT: Signed-in dashboard users

**Relationships:**
- Many-to-One with `doctors` (doctor_id)

---

### 6. Doctor Exceptions
Stores exceptions to doctor availability (vacations, special hours).

**Columns:**
- `id` (uuid, PK) - Unique exception identifier
- `doctor_id` (uuid, FK → doctors.id) - Reference to doctor
- `exception_date` (date, NOT NULL) - Date of the exception
- `start_time` (time, NULLABLE) - Start time of exception
- `end_time` (time, NULLABLE) - End time of exception
- `exception_type` (text, NULLABLE) - Type of exception
- `reason` (text, NULLABLE) - Reason for exception
- `created_at` (timestamp) - Record creation timestamp

**RLS Policies:**
- SELECT: Signed-in dashboard users

**Relationships:**
- Many-to-One with `doctors` (doctor_id)

---

### 7. Clinic Settings
Stores global clinic configuration and settings.

**Columns:**
- `id` (uuid, PK) - Unique settings identifier
- `clinic_name` (text, NOT NULL) - Name of the clinic
- `phone_number` (text, NOT NULL) - Clinic phone number
- `address` (text, NOT NULL) - Clinic address
- `opening_hours` (text, NOT NULL) - Clinic opening hours
- `auto_confirm` (boolean, DEFAULT true) - Auto-confirm appointments
- `call_recording` (boolean, DEFAULT true) - Enable call recording
- `escalation_threshold` (integer, DEFAULT 2) - Escalation threshold
- `call_greeting` (text, NULLABLE) - Default call greeting message
- `created_at` (timestamp) - Record creation timestamp
- `updated_at` (timestamp) - Record last update timestamp

**RLS Policies:**
- SELECT: Signed-in dashboard users
- UPDATE: Signed-in dashboard users

**Relationships:**
- None (standalone configuration table)

---

## Database Functions

### get_upcoming_appointments()
Returns upcoming scheduled appointments with patient and doctor details.

**Returns:** Table with appointment details including patient and doctor information
**Security:** DEFINER (runs with elevated privileges), so only the service role may call it

---

## Access Control Summary

| Role | Access |
|---|---|
| Public (`anon`) | None |
| Signed-in dashboard users (`authenticated`) | Read all tables; update `appointments` and `clinic_settings` |
| Voice agent (`service_role`) | Full access, bypasses RLS |

### Data Flow:
```
patients ──┬─→ appointments ←─── doctors
           │
           └─→ calls

doctors ───┬─→ doctor_availability
           │
           └─→ doctor_exceptions

clinic_settings (standalone)
```

---

## Notes
- All tables use UUID for primary keys
- Timestamps use `timestamp with time zone` for proper timezone handling
- RLS (Row Level Security) is enabled on all tables
- The system uses Supabase for backend functionality

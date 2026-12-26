-- Create doctors table
CREATE TABLE public.doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  specialization TEXT,
  email TEXT UNIQUE,
  phone TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'on_leave')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_doctors_status ON public.doctors(status);

-- Enable RLS on doctors
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;

-- RLS policies for doctors (public read, admin write)
CREATE POLICY "Anyone can view doctors" ON public.doctors FOR SELECT USING (true);

-- Create doctor_availability table
CREATE TABLE public.doctor_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  slot_duration_minutes INTEGER DEFAULT 30,
  is_active BOOLEAN DEFAULT true,
  effective_from DATE,
  effective_until DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_time_range CHECK (end_time > start_time)
);

CREATE INDEX idx_availability_doctor ON public.doctor_availability(doctor_id);
CREATE INDEX idx_availability_active ON public.doctor_availability(is_active, doctor_id);

-- Enable RLS on doctor_availability
ALTER TABLE public.doctor_availability ENABLE ROW LEVEL SECURITY;

-- RLS policies for doctor_availability
CREATE POLICY "Anyone can view availability" ON public.doctor_availability FOR SELECT USING (true);

-- Create doctor_exceptions table
CREATE TABLE public.doctor_exceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  exception_date DATE NOT NULL,
  exception_type TEXT CHECK (exception_type IN ('day_off', 'partial_day', 'holiday')),
  start_time TIME,
  end_time TIME,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_exceptions_doctor_date ON public.doctor_exceptions(doctor_id, exception_date);

-- Enable RLS on doctor_exceptions
ALTER TABLE public.doctor_exceptions ENABLE ROW LEVEL SECURITY;

-- RLS policies for doctor_exceptions
CREATE POLICY "Anyone can view exceptions" ON public.doctor_exceptions FOR SELECT USING (true);

-- Create patients table
CREATE TABLE public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_patients_phone ON public.patients(phone);

-- Enable RLS on patients
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

-- RLS policies for patients (public read for now)
CREATE POLICY "Anyone can view patients" ON public.patients FOR SELECT USING (true);

-- Create appointments table
CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
  appointment_datetime TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
  appointment_type TEXT DEFAULT 'regular' CHECK (appointment_type IN ('regular', 'emergency', 'follow_up')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_appointments_patient ON public.appointments(patient_id);
CREATE INDEX idx_appointments_doctor ON public.appointments(doctor_id);
CREATE INDEX idx_appointments_datetime ON public.appointments(appointment_datetime);
CREATE INDEX idx_appointments_status ON public.appointments(status);

-- Enable RLS on appointments
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- RLS policies for appointments
CREATE POLICY "Anyone can view appointments" ON public.appointments FOR SELECT USING (true);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_doctors_updated_at
  BEFORE UPDATE ON public.doctors
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_patients_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create view for upcoming appointments
CREATE VIEW public.upcoming_appointments AS
SELECT 
  a.id,
  a.appointment_datetime,
  a.duration_minutes,
  a.status,
  a.appointment_type,
  p.first_name as patient_first_name,
  p.last_name as patient_last_name,
  p.phone as patient_phone,
  d.first_name as doctor_first_name,
  d.last_name as doctor_last_name,
  d.specialization
FROM public.appointments a
JOIN public.patients p ON a.patient_id = p.id
JOIN public.doctors d ON a.doctor_id = d.id
WHERE a.appointment_datetime >= NOW()
  AND a.status = 'scheduled'
ORDER BY a.appointment_datetime;

-- Insert sample doctors
INSERT INTO public.doctors (first_name, last_name, specialization, email, phone, status) VALUES
('John', 'Smith', 'General Practice', 'dr.smith@clinic.com', '+14165551234', 'active'),
('Sarah', 'Jones', 'Pediatrics', 'dr.jones@clinic.com', '+14165555678', 'active'),
('Michael', 'Brown', 'Cardiology', 'dr.brown@clinic.com', '+14165559012', 'active');

-- Insert availability for Dr. Smith (General Practice) with proper TIME casting
INSERT INTO public.doctor_availability (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes) 
SELECT id, 1, '09:00'::TIME, '17:00'::TIME, 30 FROM public.doctors WHERE last_name = 'Smith'
UNION ALL
SELECT id, 2, '09:00'::TIME, '17:00'::TIME, 30 FROM public.doctors WHERE last_name = 'Smith'
UNION ALL
SELECT id, 4, '09:00'::TIME, '17:00'::TIME, 30 FROM public.doctors WHERE last_name = 'Smith'
UNION ALL
SELECT id, 5, '09:00'::TIME, '13:00'::TIME, 30 FROM public.doctors WHERE last_name = 'Smith';

-- Insert availability for Dr. Jones (Pediatrics) with proper TIME casting
INSERT INTO public.doctor_availability (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes)
SELECT id, 1, '13:00'::TIME, '21:00'::TIME, 30 FROM public.doctors WHERE last_name = 'Jones'
UNION ALL
SELECT id, 3, '09:00'::TIME, '17:00'::TIME, 30 FROM public.doctors WHERE last_name = 'Jones'
UNION ALL
SELECT id, 4, '13:00'::TIME, '21:00'::TIME, 30 FROM public.doctors WHERE last_name = 'Jones'
UNION ALL
SELECT id, 5, '09:00'::TIME, '17:00'::TIME, 30 FROM public.doctors WHERE last_name = 'Jones';
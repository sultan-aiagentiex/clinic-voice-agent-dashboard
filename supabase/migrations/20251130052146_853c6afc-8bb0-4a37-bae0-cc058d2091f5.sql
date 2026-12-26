-- Fix security warnings

-- 1. Update the trigger function to include search_path for security
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Recreate triggers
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

-- 2. Replace the view with a security definer function that returns a table
DROP VIEW IF EXISTS public.upcoming_appointments;

CREATE OR REPLACE FUNCTION public.get_upcoming_appointments()
RETURNS TABLE (
  id UUID,
  appointment_datetime TIMESTAMPTZ,
  duration_minutes INTEGER,
  status TEXT,
  appointment_type TEXT,
  patient_first_name TEXT,
  patient_last_name TEXT,
  patient_phone TEXT,
  doctor_first_name TEXT,
  doctor_last_name TEXT,
  specialization TEXT
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;
-- Newer Supabase projects may not give the API roles access to new tables by default.
-- Row level security still decides which rows each role can use, and anon gets nothing.
GRANT SELECT ON
  public.patients, public.doctors, public.appointments, public.calls,
  public.doctor_availability, public.doctor_exceptions, public.clinic_settings
TO authenticated;

GRANT UPDATE ON public.appointments, public.clinic_settings TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.patients, public.doctors, public.appointments, public.calls,
  public.doctor_availability, public.doctor_exceptions, public.clinic_settings
TO service_role;

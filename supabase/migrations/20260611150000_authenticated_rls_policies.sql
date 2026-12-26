-- Replace permissive public-role policies with authenticated-only access.
-- The dashboard signs in via Supabase Auth; the voice-agent backend uses the
-- service role and is unaffected by these policies.

-- Drop the old wide-open policies (public role, USING (true))
DROP POLICY IF EXISTS "Anyone can view patients" ON public.patients;
DROP POLICY IF EXISTS "Anyone can insert patients" ON public.patients;
DROP POLICY IF EXISTS "Anyone can update patients" ON public.patients;
DROP POLICY IF EXISTS "Anyone can delete patients" ON public.patients;

DROP POLICY IF EXISTS "Anyone can view calls" ON public.calls;
DROP POLICY IF EXISTS "Anyone can insert calls" ON public.calls;
DROP POLICY IF EXISTS "Anyone can update calls" ON public.calls;
DROP POLICY IF EXISTS "Anyone can delete calls" ON public.calls;

DROP POLICY IF EXISTS "Anyone can view doctors" ON public.doctors;
DROP POLICY IF EXISTS "Anyone can view availability" ON public.doctor_availability;
DROP POLICY IF EXISTS "Anyone can view exceptions" ON public.doctor_exceptions;
DROP POLICY IF EXISTS "Anyone can view clinic_settings" ON public.clinic_settings;

-- Read access for signed-in dashboard users
CREATE POLICY "Authenticated users can view patients"
  ON public.patients FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can view doctors"
  ON public.doctors FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can view appointments"
  ON public.appointments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can view calls"
  ON public.calls FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can view availability"
  ON public.doctor_availability FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can view exceptions"
  ON public.doctor_exceptions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can view clinic_settings"
  ON public.clinic_settings FOR SELECT TO authenticated USING (true);

-- Write access limited to what the dashboard actually does:
-- rescheduling/confirming appointments and saving clinic settings.
CREATE POLICY "Authenticated users can update appointments"
  ON public.appointments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can update clinic_settings"
  ON public.clinic_settings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

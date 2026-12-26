-- Close public access to appointment data.
-- Safe to run more than once. No appointment, patient or call data is changed.
-- The voice-agent backend uses the service role and is not affected.

BEGIN;

-- 1. This function runs with elevated rights and returns patient names and phones.
--    Nothing in the dashboard or the backend calls it, so only the backend role keeps it.
REVOKE EXECUTE ON FUNCTION public.get_upcoming_appointments() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_upcoming_appointments() TO service_role;

-- 2. The 2026-06-11 migration removed the "Anyone can ..." policies from the other
--    tables but not from appointments.
DROP POLICY IF EXISTS "Anyone can view appointments" ON public.appointments;
DROP POLICY IF EXISTS "Anyone can insert appointments" ON public.appointments;
DROP POLICY IF EXISTS "Anyone can update appointments" ON public.appointments;
DROP POLICY IF EXISTS "Anyone can delete appointments" ON public.appointments;

-- 3. Keep the access that signed-in dashboard users need.
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view appointments" ON public.appointments;
CREATE POLICY "Authenticated users can view appointments"
  ON public.appointments FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can update appointments" ON public.appointments;
CREATE POLICY "Authenticated users can update appointments"
  ON public.appointments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

COMMIT;

-- Check: public_can_call_function must be false and open_policies must be 0.
SELECT
  has_function_privilege('anon', 'public.get_upcoming_appointments()', 'EXECUTE') AS public_can_call_function,
  (SELECT count(*) FROM pg_policies
    WHERE schemaname = 'public'
      AND roles && ARRAY['public', 'anon']::name[]) AS open_policies;

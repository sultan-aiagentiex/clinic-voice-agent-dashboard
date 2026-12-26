-- Remove unique constraint on patients phone to allow duplicates
ALTER TABLE public.patients DROP CONSTRAINT IF EXISTS patients_phone_key;
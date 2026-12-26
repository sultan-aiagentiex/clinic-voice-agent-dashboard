-- Add INSERT, UPDATE, DELETE policies for calls table
CREATE POLICY "Anyone can insert calls"
ON public.calls
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Anyone can update calls"
ON public.calls
FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Anyone can delete calls"
ON public.calls
FOR DELETE
TO anon, authenticated
USING (true);

-- Add INSERT, UPDATE, DELETE policies for appointments table
CREATE POLICY "Anyone can insert appointments"
ON public.appointments
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Anyone can update appointments"
ON public.appointments
FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Anyone can delete appointments"
ON public.appointments
FOR DELETE
TO anon, authenticated
USING (true);
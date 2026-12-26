-- Add write policies for n8n access to patients table
CREATE POLICY "Anyone can insert patients"
ON public.patients
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Anyone can update patients"
ON public.patients
FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Anyone can delete patients"
ON public.patients
FOR DELETE
TO anon, authenticated
USING (true);
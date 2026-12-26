-- Create calls table
CREATE TABLE public.calls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  caller_name TEXT NOT NULL,
  date_time TIMESTAMP WITH TIME ZONE NOT NULL,
  call_type TEXT NOT NULL CHECK (call_type IN ('New Patient', 'Existing Patient', 'Emergency', 'Insurance Query', 'Follow-up')),
  outcome TEXT NOT NULL CHECK (outcome IN ('Booked', 'Info Provided', 'Escalated')),
  duration TEXT NOT NULL,
  transcript TEXT,
  patient_id UUID REFERENCES public.patients(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on calls
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;

-- Create policy for viewing calls
CREATE POLICY "Anyone can view calls" 
ON public.calls 
FOR SELECT 
USING (true);

-- Create clinic_settings table
CREATE TABLE public.clinic_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  clinic_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  opening_hours TEXT NOT NULL,
  address TEXT NOT NULL,
  call_greeting TEXT,
  auto_confirm BOOLEAN DEFAULT true,
  call_recording BOOLEAN DEFAULT true,
  escalation_threshold INTEGER DEFAULT 2,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on clinic_settings
ALTER TABLE public.clinic_settings ENABLE ROW LEVEL SECURITY;

-- Create policy for viewing clinic_settings
CREATE POLICY "Anyone can view clinic_settings" 
ON public.clinic_settings 
FOR SELECT 
USING (true);

-- Create trigger for calls updated_at
CREATE TRIGGER update_calls_updated_at
  BEFORE UPDATE ON public.calls
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for clinic_settings updated_at
CREATE TRIGGER update_clinic_settings_updated_at
  BEFORE UPDATE ON public.clinic_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
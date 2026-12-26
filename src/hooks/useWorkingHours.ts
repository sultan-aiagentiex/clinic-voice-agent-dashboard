import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { clinicDayKey } from "@/lib/clinicTime";
import { toMinutes, type WorkingHours } from "@/lib/workingHours";

const fetchWorkingHours = async (): Promise<WorkingHours> => {
  const [availability, exceptions] = await Promise.all([
    supabase
      .from("doctor_availability")
      .select("doctor_id, day_of_week, start_time, end_time, effective_from, effective_until")
      .eq("is_active", true),
    supabase
      .from("doctor_exceptions")
      .select("doctor_id, exception_date")
      .gte("exception_date", clinicDayKey(new Date())),
  ]);

  if (availability.error) throw availability.error;
  if (exceptions.error) throw exceptions.error;

  return {
    shifts: availability.data.flatMap((row) => row.doctor_id ? {
      doctorId: row.doctor_id,
      weekday: row.day_of_week,
      start: toMinutes(row.start_time),
      end: toMinutes(row.end_time),
      from: row.effective_from,
      until: row.effective_until,
    } : []),
    daysOff: exceptions.data.flatMap((row) => row.doctor_id ? { doctorId: row.doctor_id, day: row.exception_date } : []),
  };
};

/** Loaded when a window needs it, so the hours are fresh each time it opens. */
export const useWorkingHours = (isNeeded: boolean) =>
  useQuery({ queryKey: ["working-hours"], queryFn: fetchWorkingHours, enabled: isNeeded });

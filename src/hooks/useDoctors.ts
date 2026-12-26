import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Doctor } from "@/types";

const fetchActiveDoctors = async (): Promise<Doctor[]> => {
  const { data, error } = await supabase
    .from("doctors")
    .select("id, first_name, last_name")
    .eq("status", "active")
    .order("last_name");

  if (error) throw error;

  return data.map((doctor) => ({
    id: doctor.id,
    name: `Dr. ${doctor.first_name} ${doctor.last_name}`,
  }));
};

/** Doctors who can currently take appointments. */
export const useDoctors = () =>
  useQuery({ queryKey: ["doctors", "active"], queryFn: fetchActiveDoctors });

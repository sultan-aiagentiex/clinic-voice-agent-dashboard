import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

export type ClinicSettingsRow = Tables<"clinic_settings">;

const fetchClinicSettings = async (): Promise<ClinicSettingsRow | null> => {
  const { data, error } = await supabase.from("clinic_settings").select("*").limit(1).maybeSingle();
  if (error) throw error;
  return data;
};

export const useClinicSettings = () =>
  useQuery({ queryKey: ["clinic-settings"], queryFn: fetchClinicSettings });

const saveClinicSettings = async ({ id, changes }: { id: string; changes: TablesUpdate<"clinic_settings"> }) => {
  // .single() fails when no row was changed, so a blocked save is never reported as saved.
  const { error } = await supabase.from("clinic_settings").update(changes).eq("id", id).select("id").single();
  if (error) throw error;
};

export const useSaveClinicSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveClinicSettings,
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clinic-settings"] }),
  });
};

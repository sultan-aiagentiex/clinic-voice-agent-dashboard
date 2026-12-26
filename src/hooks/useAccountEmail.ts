import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Email of the person who is signed in. */
export const useAccountEmail = (): string | null => {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
  }, []);

  return email;
};

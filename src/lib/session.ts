/** Names Supabase uses for the saved session: "sb-<project>-auth-token", sometimes split into parts. */
const SESSION_KEY = /^sb-.+-auth-token/;

/** Remove the saved session from this computer without asking the server. */
export const forgetSession = (storage: Storage): void => {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
  for (const key of keys) {
    if (key && SESSION_KEY.test(key)) storage.removeItem(key);
  }
};

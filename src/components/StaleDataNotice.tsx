import { useCallback, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

/** Says so when a refresh failed and the page still shows what was loaded earlier. */
export const StaleDataNotice = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const cache = queryClient.getQueryCache();

  const subscribe = useCallback((onChange: () => void) => cache.subscribe(onChange), [cache]);
  const isStale = useSyncExternalStore(subscribe, () =>
    cache.getAll().some((query) => query.isActive() && query.state.status === "error" && query.state.data !== undefined));

  if (!isStale) return null;

  return (
    <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-5 py-3 text-sm">
      <p>{t("common.stale")}</p>
      <Button variant="outline" size="sm" onClick={() => queryClient.refetchQueries({ type: "active" })}>
        {t("common.tryAgain")}
      </Button>
    </div>
  );
};

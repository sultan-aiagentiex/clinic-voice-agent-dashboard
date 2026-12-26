import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useReturnFocus } from "@/hooks/useReturnFocus";
import { clinicDayKey } from "@/lib/clinicTime";
import { formatDay, formatDuration, formatPhone, formatTime, LONG_DAY } from "@/lib/format";
import { translateCallLabel } from "@/lib/translations";
import { cn } from "@/lib/utils";
import type { Call } from "@/types";

const LINE = /^(Agent|AI|User|Patient|Caller):\s*(.*)$/i;

const Transcript = ({ text }: { text: string }) => {
  const { t } = useTranslation();
  const lines = text.split("\n").filter((line) => line.trim());

  if (lines.length === 0) return <p className="text-sm text-muted-foreground">{t("calls.noTranscript")}</p>;

  return (
    <ol className="space-y-4">
      {lines.map((line, i) => {
        const [, speaker, words] = line.match(LINE) ?? [];
        if (!speaker) return <li key={i} className="text-sm text-muted-foreground">{line}</li>;
        const isAssistant = /^(agent|ai)$/i.test(speaker);
        return (
          <li key={i} className={cn("max-w-[88%]", !isAssistant && "ml-auto")}>
            <p className={cn("mb-1 text-xs text-muted-foreground", !isAssistant && "text-right")}>
              {isAssistant ? t("calls.assistant") : t("calls.caller")}
            </p>
            <p className={cn("rounded-lg px-3.5 py-2.5", isAssistant ? "bg-muted" : "border border-edge")}>
              {words}
            </p>
          </li>
        );
      })}
    </ol>
  );
};

export const CallSheet = ({ call, onClose }: { call: Call | null; onClose: () => void }) => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const { rememberOpener, returnFocus } = useReturnFocus();

  return (
    <Sheet open={!!call} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="w-full overflow-y-auto sm:max-w-lg"
        onOpenAutoFocus={rememberOpener}
        onCloseAutoFocus={returnFocus}
      >
        {call && (
          <>
            <SheetHeader className="space-y-1 pr-8 text-left">
              <SheetTitle className="text-xl">{formatPhone(call.callerName)}</SheetTitle>
              <SheetDescription>
                {formatDay(clinicDayKey(call.startedAt), language, LONG_DAY)}, {formatTime(call.startedAt, language)}
                {" · "}
                {t("calls.lasted", { duration: formatDuration(call.durationSeconds) })}
              </SheetDescription>
            </SheetHeader>
            <dl className="mt-5 space-y-1.5 text-sm">
              {call.phone && (
                <div className="flex gap-3">
                  <dt className="w-24 text-muted-foreground">{t("common.phone")}</dt>
                  <dd><a href={`tel:${call.phone}`} className="text-primary underline underline-offset-2">{formatPhone(call.phone)}</a></dd>
                </div>
              )}
              {call.callType && (
                <div className="flex gap-3">
                  <dt className="w-24 text-muted-foreground">{t("calls.type")}</dt>
                  <dd className={cn("font-medium", call.callType === "Emergency" && "text-destructive")}>{translateCallLabel(call.callType, t)}</dd>
                </div>
              )}
              {call.outcome && (
                <div className="flex gap-3">
                  <dt className="w-24 text-muted-foreground">{t("calls.outcome")}</dt>
                  <dd className={cn("font-medium", call.outcome === "Escalated" && "text-warning")}>{translateCallLabel(call.outcome, t)}</dd>
                </div>
              )}
            </dl>
            <h3 className="mb-4 mt-7 border-t pt-5 font-semibold">{t("calls.transcript")}</h3>
            <Transcript text={call.transcript} />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

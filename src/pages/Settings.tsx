import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";
import { EmptyState, ListSkeleton, LoadError, PageHeader, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useAccountEmail } from "@/hooks/useAccountEmail";
import { useClinicSettings, useSaveClinicSettings, type ClinicSettingsRow } from "@/hooks/useClinicSettings";
import { settingsSchema, type SettingsFormData } from "@/schemas/settings";

const GREETING_LIMIT = 140;

const toForm = (row: ClinicSettingsRow): SettingsFormData => ({
  clinicName: row.clinic_name,
  phoneNumber: row.phone_number,
  openingHours: row.opening_hours,
  address: row.address,
  callGreeting: row.call_greeting ?? "",
  autoConfirm: row.auto_confirm ?? false,
  callRecording: row.call_recording ?? false,
  escalationThreshold: String(row.escalation_threshold ?? 2),
});

const Section = ({ title, description, children }: { title: string; description: string; children: ReactNode }) => (
  <section className="grid gap-x-12 gap-y-5 rounded-lg border bg-card p-6 lg:grid-cols-[16rem_minmax(0,34rem)]">
    <div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
    <div className="space-y-5">{children}</div>
  </section>
);

const SwitchRow = ({ id, label, help, checked, onChange }: {
  id: string;
  label: string;
  help: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) => (
  <div className="flex items-start justify-between gap-6">
    <div>
      <Label htmlFor={id} className="text-base">{label}</Label>
      <p id={`${id}-help`} className="text-sm text-muted-foreground">{help}</p>
    </div>
    <Switch id={id} aria-describedby={`${id}-help`} checked={checked} onCheckedChange={onChange} />
  </div>
);

const SettingsForm = ({ row }: { row: ClinicSettingsRow }) => {
  const { t } = useTranslation();
  const save = useSaveClinicSettings();
  const [form, setForm] = useState(() => toForm(row));
  const [invalid, setInvalid] = useState<string[]>([]);

  useEffect(() => setForm(toForm(row)), [row]);

  const isChanged = JSON.stringify(form) !== JSON.stringify(toForm(row));
  const set = <K extends keyof SettingsFormData>(key: K, value: SettingsFormData[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const errorFor = (key: keyof SettingsFormData) =>
    invalid.includes(key) && (
      <p id={`${key}-error`} role="alert" className="text-sm text-destructive">{t(`settings.invalid.${key}`)}</p>
    );
  const errorProps = (key: keyof SettingsFormData) => ({
    "aria-invalid": invalid.includes(key),
    "aria-describedby": invalid.includes(key) ? `${key}-error` : undefined,
  });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = settingsSchema.safeParse(form);
    setInvalid(result.success ? [] : result.error.issues.map((issue) => String(issue.path[0])));
    if (!result.success) return;

    try {
      await save.mutateAsync({
        id: row.id,
        changes: {
          clinic_name: form.clinicName,
          phone_number: form.phoneNumber,
          opening_hours: form.openingHours,
          address: form.address,
          call_greeting: form.callGreeting,
          auto_confirm: form.autoConfirm,
          call_recording: form.callRecording,
          escalation_threshold: Number(form.escalationThreshold),
        },
      });
      toast({ title: t("settings.saved") });
    } catch {
      toast({ title: t("settings.notSaved"), description: t("settings.notSavedHelp"), variant: "destructive" });
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Section title={t("settings.clinic")} description={t("settings.clinicHelp")}>
        <div className="space-y-1.5">
          <Label htmlFor="clinicName">{t("settings.name")}</Label>
          <Input id="clinicName" value={form.clinicName} onChange={(e) => set("clinicName", e.target.value)} {...errorProps("clinicName")} />
          {errorFor("clinicName")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phoneNumber">{t("common.phone")}</Label>
          <Input id="phoneNumber" type="tel" value={form.phoneNumber} onChange={(e) => set("phoneNumber", e.target.value)} {...errorProps("phoneNumber")} />
          {errorFor("phoneNumber")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="address">{t("settings.address")}</Label>
          <Textarea id="address" rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} {...errorProps("address")} />
          {errorFor("address")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="openingHours">{t("settings.openingHours")}</Label>
          <Textarea id="openingHours" rows={3} value={form.openingHours} onChange={(e) => set("openingHours", e.target.value)} {...errorProps("openingHours")} />
          {errorFor("openingHours")}
        </div>
      </Section>

      <Section title={t("settings.assistant")} description={t("settings.assistantHelp")}>
        <p className="flex items-start gap-2 rounded-md bg-muted p-3 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {t("settings.notConnected")}
        </p>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="callGreeting">{t("settings.greeting")}</Label>
            <span className="text-xs text-muted-foreground">{form.callGreeting.length}/{GREETING_LIMIT}</span>
          </div>
          <Textarea
            id="callGreeting"
            rows={3}
            maxLength={GREETING_LIMIT}
            value={form.callGreeting}
            onChange={(e) => set("callGreeting", e.target.value)}
            {...errorProps("callGreeting")}
          />
          {errorFor("callGreeting")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="escalation">{t("settings.escalation")}</Label>
          <Select value={form.escalationThreshold} onValueChange={(value) => set("escalationThreshold", value)}>
            <SelectTrigger id="escalation" {...errorProps("escalationThreshold")}><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1, 2, 3].map((count) => (
                <SelectItem key={count} value={String(count)}>{t("settings.afterAttempts", { count })}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errorFor("escalationThreshold")}
        </div>
        <SwitchRow
          id="autoConfirm"
          label={t("settings.autoConfirm")}
          help={t("settings.autoConfirmHelp")}
          checked={form.autoConfirm}
          onChange={(checked) => set("autoConfirm", checked)}
        />
        <SwitchRow
          id="callRecording"
          label={t("settings.recording")}
          help={t("settings.recordingHelp")}
          checked={form.callRecording}
          onChange={(checked) => set("callRecording", checked)}
        />
      </Section>

      {isChanged && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-popover px-4 py-3 shadow-lg">
          <p className="text-sm">{t("settings.unsaved")}</p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={() => { setForm(toForm(row)); setInvalid([]); }}>{t("settings.discard")}</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending ? t("common.saving") : t("settings.save")}</Button>
          </div>
        </div>
      )}
    </form>
  );
};

const Settings = () => {
  const { t } = useTranslation();
  const email = useAccountEmail();
  const { data: row, isPending: isLoading, isLoadingError: isError, refetch } = useClinicSettings();

  return (
    <div className="space-y-5">
      <PageHeader title={t("nav.settings")} />
      {isLoading ? (
        <Panel><ListSkeleton /></Panel>
      ) : isError ? (
        <Panel><LoadError onRetry={() => refetch()} /></Panel>
      ) : row ? (
        <SettingsForm row={row} />
      ) : (
        <Panel><EmptyState title={t("settings.none")} description={t("settings.noneHelp")} /></Panel>
      )}
      <Section title={t("nav.account")} description={t("settings.accountHelp")}>
        <div>
          <p className="text-sm text-muted-foreground">{t("settings.signedInAs")}</p>
          <p className="font-medium">{email ?? "–"}</p>
        </div>
      </Section>
    </div>
  );
};

export default Settings;

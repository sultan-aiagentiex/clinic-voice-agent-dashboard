import { useEffect, useState, type FormEvent } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart3, Calendar, LayoutDashboard, LogOut, Menu, Moon, Phone, Search, Settings, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslation } from "react-i18next";
import { StaleDataNotice } from "@/components/StaleDataNotice";
import { ToothMark } from "@/components/ToothMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAccountEmail } from "@/hooks/useAccountEmail";
import { useClinicSettings } from "@/hooks/useClinicSettings";
import { supabase } from "@/integrations/supabase/client";
import { forgetSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const PAGES = [
  { to: "/", label: "nav.overview", icon: LayoutDashboard },
  { to: "/calls", label: "nav.calls", icon: Phone },
  { to: "/appointments", label: "nav.appointments", icon: Calendar },
  { to: "/analytics", label: "nav.analytics", icon: BarChart3 },
  { to: "/settings", label: "nav.settings", icon: Settings },
];

const Brand = () => {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <ToothMark className="h-6 w-6" />
      </div>
      <div className="leading-tight">
        <p className="font-semibold">{t("common.appName")}</p>
        <p className="text-sm text-muted-foreground">{t("nav.tagline")}</p>
      </div>
    </div>
  );
};

const Navigation = () => {
  const { t } = useTranslation();
  const { data: settings } = useClinicSettings();
  const email = useAccountEmail();
  return (
    <>
      <nav aria-label={t("nav.main")} className="flex-1 space-y-1 p-3">
        {PAGES.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-secondary font-semibold text-secondary-foreground"
                  : "font-medium text-muted-foreground hover:bg-accent hover:text-foreground",
              )
            }
          >
            <Icon className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.7} aria-hidden="true" />
            {t(label)}
          </NavLink>
        ))}
      </nav>
      <div className="border-t px-5 py-4">
        {settings && <p className="font-semibold leading-snug">{settings.clinic_name}</p>}
        {email && <p className="truncate text-sm text-muted-foreground">{email}</p>}
      </div>
    </>
  );
};

/** Looks for a patient on the appointments page. */
const PatientSearch = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [text, setText] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    navigate("/appointments", { state: { search: text.trim() } });
    setText("");
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t("nav.findPatientHint")}
        aria-label={t("nav.findPatient")}
        className="pl-9"
      />
    </form>
  );
};

const TopActions = () => {
  const { t, i18n } = useTranslation();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isDark = resolvedTheme === "dark";
  const isFrench = i18n.resolvedLanguage === "fr";

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    // Without internet Supabase keeps the session, but this computer must still sign out
    if (error) forgetSession(localStorage);
    queryClient.clear();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button variant="ghost" className="px-3" onClick={() => i18n.changeLanguage(isFrench ? "en" : "fr")}>
        <span lang={isFrench ? "en" : "fr"}>
          <span className="sm:hidden" aria-hidden="true">{isFrench ? "EN" : "FR"}</span>
          <span className="sr-only sm:not-sr-only">{isFrench ? "English" : "Français"}</span>
        </span>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={isDark ? t("nav.lightMode") : t("nav.darkMode")}
        onClick={() => setTheme(isDark ? "light" : "dark")}
      >
        {isDark ? <Sun /> : <Moon />}
      </Button>
      <Button variant="ghost" className="px-3" onClick={handleSignOut} aria-label={t("nav.signOut")}>
        <LogOut className="sm:hidden" />
        <span className="hidden sm:inline">{t("nav.signOut")}</span>
      </Button>
    </div>
  );
};

const Layout = ({ children }: { children: React.ReactNode }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => setIsMenuOpen(false), [pathname]);

  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md border bg-card p-3 focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
      >
        {t("nav.skipToContent")}
      </a>

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-card lg:flex">
        <div className="flex h-[4.5rem] items-center border-b px-5">
          <Brand />
        </div>
        <Navigation />
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[4.5rem] items-center justify-between gap-3 border-b bg-card px-4 lg:px-7">
          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" aria-label={t("nav.openMenu")}>
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" aria-describedby={undefined} className="flex w-72 flex-col p-0">
              <SheetTitle className="sr-only">{t("nav.main")}</SheetTitle>
              <div className="border-b px-5 py-4"><Brand /></div>
              <Navigation />
            </SheetContent>
          </Sheet>
          <PatientSearch />
          <TopActions />
        </header>
        <main id="main-content" className="px-4 py-6 lg:px-7">
          <StaleDataNotice />
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;

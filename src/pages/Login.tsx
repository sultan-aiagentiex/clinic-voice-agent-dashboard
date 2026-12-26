import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { ToothMark } from "@/components/ToothMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const Login = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<"failed" | "unavailable" | null>(null);

  // Already signed in? Go straight to the dashboard.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate("/", { replace: true });
    });
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setProblem(null);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setProblem(error.code === "invalid_credentials" ? "failed" : "unavailable");
      setSubmitting(false);
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-7 sm:p-8">
        <div className="flex items-center gap-2.5">
          <ToothMark className="h-7 w-7 text-primary" />
          <span className="font-semibold">{t("common.appName")}</span>
        </div>
        <h1 className="mt-7 text-xl font-semibold">{t("login.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("login.subtitle")}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">{t("login.email")}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">{t("login.password")}</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={problem === "failed"}
              aria-describedby={problem ? "login-error" : undefined}
              required
            />
          </div>
          {problem && (
            <p id="login-error" role="alert" className="text-sm text-destructive">{t(`login.${problem}`)}</p>
          )}
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? t("login.signingIn") : t("login.signIn")}
          </Button>
        </form>
      </div>
    </main>
  );
};

export default Login;

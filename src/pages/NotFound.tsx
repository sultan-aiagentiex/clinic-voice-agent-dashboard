import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EmptyState, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const { t } = useTranslation();
  return (
    <Panel><EmptyState title={t("notFound.title")} description={t("notFound.help")}>
      <Button asChild variant="outline">
        <Link to="/">{t("notFound.back")}</Link>
      </Button>
    </EmptyState></Panel>
  );
};

export default NotFound;

import { useTranslation } from "react-i18next";

/** Spoken name of the X button in windows and side panels. */
export const CloseLabel = () => {
  const { t } = useTranslation();
  return <span className="sr-only">{t("common.close")}</span>;
};

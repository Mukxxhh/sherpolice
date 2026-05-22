"use client";

import { useTranslation } from "react-i18next";

/** Tier-1 advisory — required on every AI-facing surface. */
export function AdvisoryBanner({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p
      className={`text-[10px] text-text-muted border border-[#FF950033] bg-[#FF950008] rounded-lg px-3 py-2 ${className}`}
      role="note"
    >
      ⚠️ {t("advisory.short")}
    </p>
  );
}

export function AdvisoryFooter() {
  return <AdvisoryBanner className="mt-6" />;
}

"use client"

import { useRouter } from "next/router"
import { useTranslation } from "next-i18next"
import { Button } from "@/components/ui/button"

export function LanguageSwitcher() {
  const router = useRouter()
  const { i18n, t } = useTranslation()

  const toggleLanguage = () => {
    const newLang = i18n.language === "ru" ? "en" : "ru"
    router.push(router.asPath, router.asPath, { locale: newLang })
  }

  return (
    <Button onClick={toggleLanguage} className="absolute top-4 left-4 z-50">
      {t("switch_language")}
    </Button>
  )
}
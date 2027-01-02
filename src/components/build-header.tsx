"use client"

import { useT } from "@/lib/i18n"
import LangSwitch from "./lang-switch"

// Шапка страницы Build: название, переключатель RU/EN и выход на главную
export default function BuildHeader() {
  const t = useT()
  return (
    <>
      <div className="flex justify-between items-center gap-3 mb-12">
        <h1 className="text-3xl font-bold">{t("Build Your Stand")}</h1>
        <div className="flex items-center gap-3">
          <LangSwitch />
          <a
            href="/models"
            className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-gray-700 rounded-lg transition-colors"
          >
            {t("Home")}
          </a>
        </div>
      </div>

      <div className="text-center mb-12">
        <h2 className="text-xl text-gray-400">
          {t("Select Your Stand Size, Position, Furniture & Equipment")}
        </h2>
      </div>
    </>
  )
}

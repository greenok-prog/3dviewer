"use client"

import { useLang } from "@/lib/i18n"

// Переключатель RU / EN (сайт по умолчанию на английском)
export default function LangSwitch({
  className = "",
  light = false,
}: {
  className?: string
  light?: boolean
}) {
  const { lang, setLang } = useLang()
  const btn = (l: "ru" | "en", label: string) => (
    <button
      type="button"
      translate="no"
      onClick={() => setLang(l)}
      aria-pressed={lang === l}
      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
        lang === l
          ? light
            ? "bg-black text-white"
            : "bg-white text-black"
          : light
            ? "text-gray-600 hover:bg-gray-100"
            : "text-gray-300 hover:bg-white/10"
      }`}
    >
      {label}
    </button>
  )
  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-lg border p-0.5 backdrop-blur-sm ${
        light ? "border-gray-300 bg-white" : "border-gray-700 bg-black/70"
      } ${className}`}
    >
      {btn("ru", "RU")}
      {btn("en", "EN")}
    </div>
  )
}

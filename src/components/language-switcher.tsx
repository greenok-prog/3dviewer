"use client";

import i18next from '@/i18n/client'

export default function LanguageSwitcher() {


  const changeLanguage = async (lang: "en" | "ru") => {
    await i18next.changeLanguage(lang);
  };

  return (
    <div className="mt-4 space-x-2">
      <button
        onClick={() => changeLanguage("en")}
        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
      >
        EN
      </button>

      <button
        onClick={() => changeLanguage("ru")}
        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
      >
        RU
      </button>
    </div>
  );
}
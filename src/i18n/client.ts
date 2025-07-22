'use client'

import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import HttpApi from 'i18next-http-backend'
import { getOptions } from './config'

i18next
  .use(HttpApi)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    ...getOptions(),
    detection: {
      order: ['cookie', 'navigator'],
      caches: ['cookie'],
    },
    backend: {
      loadPath: '/viewer/locales/{{lng}}/{{ns}}.json',
    },
  })

export default i18next

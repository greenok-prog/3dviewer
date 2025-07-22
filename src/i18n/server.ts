import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import Backend from 'i18next-http-backend'
import { getOptions } from './config'

const initI18next = async (lng: string) => {
  await i18next
    .use(Backend)
    .use(initReactI18next)
    .init({
      ...getOptions(lng),
      backend: {
        loadPath: `./locales/{{lng}}/{{ns}}.json`,
      },
    })
  return i18next
}

export default initI18next

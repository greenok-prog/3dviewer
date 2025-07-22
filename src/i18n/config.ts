export const languages = ['ru', 'en', 'kk'] as const
export const fallbackLng = 'ru'

export const defaultNS = 'translation'

export function getOptions(lng = fallbackLng) {
  return {
    supportedLngs: languages,
    fallbackLng,
    lng,
    fallbackNS: defaultNS,
    defaultNS,
    ns: [defaultNS],
    debug: false,
  }
}

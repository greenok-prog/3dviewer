// Сколько вкладок (вариантов стенда) можно создать для одной площади.
export const MAX_TABS_PER_AREA = 10

// Максимальная длина названия вкладки (чтобы влезало в панель на сайте).
export const MAX_TAB_NAME_LENGTH = 30

// Приводит название вкладки к аккуратному виду: без лишних пробелов.
export function cleanTabName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, MAX_TAB_NAME_LENGTH)
}

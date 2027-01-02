"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

// Сайт написан на английском. Русская версия — словарь «английская фраза → русская».
// Нет перевода — показывается английский текст. Выбор языка запоминается в браузере.
export type Lang = "en" | "ru"

const RU: Record<string, string> = {
  // Главная
  "Build Your Stand": "Собери свой стенд",
  "Sign in": "Войти",
  "Home": "Главная",
  "All models": "Все модели",
  "Loading models...": "Загрузка моделей...",
  // Build
  "Select Your Stand Size, Position, Furniture & Equipment":
    "Выберите размер, расположение стенда, мебель и оборудование",
  "No areas configured yet": "Площади пока не добавлены",
  "Add areas in the admin panel": "Добавьте площади в админке",
  // Конфигуратор
  "Furniture": "Мебель",
  "Collapse": "Свернуть",
  "Remove one": "Убрать одну",
  "Add": "Добавить",
  "Maximum": "Максимум",
  "Maximum {n} pcs": "Максимум {n} шт.",
  "“+” adds an item to the stand (up to 6 of each), “−” removes one. Drag along the floor, rotate in 30° steps.":
    "«+» добавляет предмет на стенд (до 6 каждого), «−» убирает один. Перетаскивайте по полу, поворот шагами по 30°.",
  "Send request": "Отправить заявку",
  "Loading model...": "Загрузка модели...",
  "Loading…": "Загрузка…",
  "Error loading model": "Ошибка загрузки модели",
  "No stand available": "Стенд недоступен",
  "Select a different type or category": "Выберите другой тип или категорию",
  "3D Rendering Error": "Ошибка 3D-отображения",
  "WebGL context lost. This may be caused by browser limitations or GPU issues.":
    "Потерян контекст WebGL. Возможная причина — ограничения браузера или видеокарты.",
  "Try again": "Повторить",
  "Rotate 30° counter-clockwise (Q)": "Повернуть на 30° против часовой (Q)",
  "Rotate 30° clockwise (E)": "Повернуть на 30° по часовой (E)",
  "Remove from stand (Delete)": "Убрать со стенда (Delete)",
  "Not enough room for some of the furniture": "Не хватает места для части мебели",
  "No free wall wide enough for the TV": "Нет свободной стены нужной ширины для ТВ",
  "This tab has no base stand": "У этой вкладки нет базового стенда",
  "Could not load the model": "Не удалось загрузить модель",
  "No free wall wide enough": "Нет свободной стены нужной ширины",
  "No room to rotate here — move the item first": "Здесь нет места для поворота — сначала передвиньте предмет",
  "Not enough room for “{name}”": "Не хватает места для «{name}»",
  // Названия мебели
  "Infocounter": "Инфостойка",
  "Literature holder": "Буклетница",
  "Bar Stool Leather": "Барный стул (кожа)",
  "Bar Stool Plastik": "Барный стул (пластик)",
  "Sofa double seater": "Диван двухместный",
  "Table round White": "Стол круглый белый",
  "Table round Glass": "Стол круглый стеклянный",
  "Glass coffe table": "Журнальный стол стеклянный",
  "Glass coffe table round": "Журнальный стол круглый",
  "Chair plastik": "Стул пластиковый",
  "Chair padded": "Стул мягкий",
  "TV": "ТВ",
  "Carpet colour": "Цвет ковра",
  "Carpet": "Ковёр",
  "Dark grey": "Тёмно-серый",
  "Light grey": "Светло-серый",
  "Red": "Красный",
  "Blue": "Синий",
  "Green": "Зелёный",
  "Stand": "Стенд",
  "Room": "Комната",
}

// Название площади («3x3 corner left») на выбранном языке. Слова, которых нет
// в списке, остаются как есть, так что новые названия площадей работают сразу.
const AREA_WORDS_RU: Record<string, string> = {
  corner: "угловой",
  inline: "линейный",
  peninsula: "полуостров",
  island: "остров",
  left: "слева",
  right: "справа",
}
export function areaLabel(area: string, lang: Lang): string {
  if (lang !== "ru") return area
  return area
    .split(/(\s+)/)
    .map((w) => AREA_WORDS_RU[w.toLowerCase()] ?? w)
    .join("")
}

interface Ctx {
  lang: Lang
  setLang: (l: Lang) => void
  t: (s: string, vars?: Record<string, string | number>) => string
  area: (a: string) => string
}

const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (s) => s, area: (a) => a })

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en")
  useEffect(() => {
    try {
      const saved = localStorage.getItem("lang")
      if (saved === "ru" || saved === "en") setLangState(saved)
    } catch {}
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem("lang", l)
    } catch {}
  }, [])
  const t = useCallback(
    (s: string, vars?: Record<string, string | number>) => {
      let out = lang === "ru" ? (RU[s] ?? s) : s
      if (vars) for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v))
      return out
    },
    [lang]
  )
  const area = useCallback((a: string) => areaLabel(a, lang), [lang])
  const value = useMemo(() => ({ lang, setLang, t, area }), [lang, setLang, t, area])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)
export const useT = () => useContext(LangContext).t

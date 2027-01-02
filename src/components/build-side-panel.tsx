"use client";

import { useState } from "react";
import { useGLTF } from "@react-three/drei";
import FurnitureIcon from "./furniture-icon";
import { useT } from "@/lib/i18n";
import {
  Loader2,
  Minus,
  Plus,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";

export interface PanelItem {
  id: string;
  name: string;
  thumbnail: string | null;
  urls: string[];
}

export interface CarpetOption {
  id: string; // "" — ковёр из базы (тёмно-серый)
  name: string; // английское название цвета
  color: string;
  urls: string[];
}

interface Props {
  carpets?: CarpetOption[];
  carpet?: string;
  onCarpet?: (id: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: PanelItem[];
  counts: Record<string, number>;
  loadingIds: string[];
  max: number;
  onAdd: (id: string) => void;
  onRemoveAll: (id: string) => void;
}

function CarpetPicker({
  carpets,
  value,
  onChange,
  compact = false,
}: {
  carpets: CarpetOption[];
  value: string;
  onChange: (id: string) => void;
  compact?: boolean;
}) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  const cur = carpets.find((c) => c.id === value) ?? carpets[0];
  return (
    <div data-testid="carpet-picker" className="border-t border-gray-800 px-3 py-2">
      <button
        type="button"
        data-testid="carpet-toggle"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-2 rounded-lg border border-gray-700 bg-white/5 px-2 py-1.5 text-left text-white hover:bg-white/10"
      >
        <span
          className="h-5 w-5 shrink-0 rounded-full border border-white/40"
          style={{ background: cur.color }}
        />
        <span className={`flex-1 ${compact ? "text-xs" : "text-sm"}`}>
          {t("Carpet colour")}: <b className="font-medium">{t(cur.name)}</b>
        </span>
        <span className="text-xs text-gray-400">{expanded ? "▾" : "▴"}</span>
      </button>
      {expanded && (
        <div className="mt-2 flex items-center justify-between gap-1">
          {carpets.map((c) => (
            <button
              key={c.id || "base"}
              type="button"
              data-testid="carpet-option"
              data-carpet={c.name}
              title={t(c.name)}
              onMouseEnter={() => c.urls.forEach((u) => useGLTF.preload(u))}
              onClick={() => {
                onChange(c.id);
                setExpanded(false);
              }}
              className={`h-8 w-8 rounded-full border-2 ${
                c.id === cur.id ? "border-emerald-400" : "border-gray-600"
              }`}
              style={{ background: c.color }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Tile({
  item,
  count,
  max,
  loading,
  onAdd,
  onRemoveAll,
  compact = false,
}: {
  item: PanelItem;
  count: number;
  max: number;
  loading: boolean;
  onAdd: () => void;
  onRemoveAll: () => void;
  compact?: boolean;
}) {
  const t = useT();
  const active = count > 0;
  return (
    <div
      data-testid="furniture-tile"
      data-active={active}
      data-count={count}
      // Модель начинает грузиться при наведении — к нажатию «+» она уже готова
      onMouseEnter={() => item.urls.forEach((u) => useGLTF.preload(u))}
      title={item.name}
      className={`relative flex shrink-0 flex-col overflow-hidden rounded-lg border-2 transition-all ${
        compact ? "w-28" : "w-full"
      } ${
        active
          ? "border-emerald-400 bg-emerald-400/10 shadow-[0_0_0_1px_rgba(52,211,153,0.5)]"
          : "border-gray-800 bg-white/5"
      }`}
    >
      <div className={`relative ${compact ? "h-11" : "aspect-[4/3]"} w-full`}>
        {item.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnail}
            alt={item.name}
            className="h-full w-full object-contain p-1.5"
            draggable={false}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-gray-600">
            <FurnitureIcon name={item.id} className={compact ? "h-8 w-8" : "h-10 w-10"} />
          </div>
        )}
        {active && loading && (
          <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-black">
            <Loader2 className="h-3 w-3 animate-spin" />
          </span>
        )}
      </div>
      <span
        style={{
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          minHeight: "2.4em",
        }}
        className={`break-words px-1.5 py-1 text-[11px] leading-tight ${
          active ? "bg-emerald-400 font-medium text-black" : "bg-black/70 text-gray-200"
        }`}
      >
        {t(item.name)}
      </span>
      <div className="flex items-center justify-between gap-1 bg-black/60 px-1.5 py-1">
        <button
          type="button"
          data-testid="tile-minus"
          onClick={onRemoveAll}
          disabled={!active}
          title={t("Remove one")}
          className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-white/10"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span
          data-testid="tile-count"
          className={`min-w-[1.5rem] text-center text-sm font-semibold ${
            active ? "text-emerald-300" : "text-gray-500"
          }`}
        >
          {count}
        </span>
        <button
          type="button"
          data-testid="tile-plus"
          onClick={onAdd}
          disabled={count >= max}
          title={count >= max ? `${t("Maximum")} ${max}` : t("Add")}
          className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-400 text-black hover:bg-emerald-300 disabled:opacity-30 disabled:hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function BuildSidePanel({
  open,
  onOpenChange,
  items,
  counts,
  loadingIds,
  max,
  onAdd,
  onRemoveAll,
  carpets = [],
  carpet = "",
  onCarpet,
}: Props) {
  if (items.length === 0 && carpets.length === 0) return null;
  const t = useT();
  const title = t("Furniture");

  return (
    <>
      {/* Кнопка «открыть», когда панель свёрнута */}
      {!open && (
        <button
          type="button"
          data-testid="panel-open"
          onClick={() => onOpenChange(true)}
          className="absolute bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] right-3 z-20 flex items-center gap-2 rounded-lg border border-gray-700 bg-black/80 p-2 text-white backdrop-blur-sm hover:bg-gray-800 md:bottom-auto md:right-4 md:top-1/2 md:-translate-y-1/2"
          title={title}
        >
          <PanelRightOpen className="h-5 w-5" />
          <span className="hidden text-sm md:inline">{title}</span>
        </button>
      )}

      {/* Компьютер: окно справа почти на всю высоту */}
      <aside
        data-testid="side-panel"
        className={`absolute bottom-3 right-3 top-16 z-20 hidden w-[248px] flex-col overflow-hidden rounded-xl border border-gray-800 bg-black/85 backdrop-blur-sm transition-transform duration-300 md:flex ${
          open ? "translate-x-0" : "translate-x-[calc(100%+1rem)]"
        }`}
      >
        <div className="flex items-center justify-between border-b border-gray-800 px-4 py-3">
          <span className="text-sm font-semibold text-gray-200">{title}</span>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded p-1 text-gray-400 hover:bg-white/10 hover:text-white"
            title={t("Collapse")}
          >
            <PanelRightClose className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 gap-2">
            {items.map((item) => (
              <Tile
                key={item.id}
                item={item}
                count={counts[item.id] ?? 0}
                max={max}
                loading={loadingIds.includes(item.id)}
                onAdd={() => onAdd(item.id)}
                onRemoveAll={() => onRemoveAll(item.id)}
              />
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-snug text-gray-500">
            {t("“+” adds an item to the stand (up to 6 of each), “−” removes one. Drag along the floor, rotate in 30° steps.")}
          </p>
        </div>
        {carpets.length > 1 && onCarpet && (
          <CarpetPicker carpets={carpets} value={carpet} onChange={onCarpet} />
        )}
      </aside>

      {/* Телефон: лента внизу */}
      <div
        data-testid="side-sheet"
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-gray-800 bg-black/95 backdrop-blur-sm transition-transform duration-300 md:hidden ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-center justify-between border-b border-gray-800 px-4 py-2">
          <span className="text-xs font-semibold text-gray-300">{title}</span>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded p-1 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <PanelRightClose className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto p-2">
          {items.map((item) => (
            <Tile
              key={item.id}
              item={item}
              compact
              count={counts[item.id] ?? 0}
              max={max}
              loading={loadingIds.includes(item.id)}
              onAdd={() => onAdd(item.id)}
              onRemoveAll={() => onRemoveAll(item.id)}
            />
          ))}
        </div>
        {carpets.length > 1 && onCarpet && (
          <CarpetPicker compact carpets={carpets} value={carpet} onChange={onCarpet} />
        )}
      </div>
    </>
  );
}

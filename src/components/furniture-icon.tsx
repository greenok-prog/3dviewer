import { furnitureKind } from "@/lib/furniture/catalog";

// Минималистичные значки по виду предмета (вместо одного кресла для всех).
export default function FurnitureIcon({
  name,
  className = "h-9 w-9",
}: {
  name: string;
  className?: string;
}) {
  const kind = furnitureKind(name);
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };
  switch (kind) {
    case "tv":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="11" rx="1.5" />
          <path d="M9 20h6M12 16v4" />
        </svg>
      );
    case "chair":
      return (
        <svg {...common}>
          <path d="M8 3v9h9" />
          <path d="M8 12v8M17 12v8" />
        </svg>
      );
    case "sofa":
      return (
        <svg {...common}>
          <path d="M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" />
          <path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z" />
          <path d="M6 18v2M18 18v2" />
        </svg>
      );
    case "coffee":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="11" rx="8" ry="3" />
          <path d="M6 13.5 7 19M18 13.5 17 19M12 14v5" />
        </svg>
      );
    case "table":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="8" rx="8" ry="3" />
          <path d="M12 11v9M8 20h8" />
        </svg>
      );
    case "stool":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="6" rx="5" ry="2" />
          <path d="M8.5 7.5 6.5 20M15.5 7.5l2 12.5M12 8v12M7.5 15h9" />
        </svg>
      );
    case "info":
      return (
        <svg {...common}>
          <path d="M3 9h18" />
          <rect x="4" y="9" width="16" height="10" rx="1" />
          <path d="M9 14h6" />
        </svg>
      );
    case "literature":
      return (
        <svg {...common}>
          <path d="M12 3v17M8 20h8" />
          <path d="M7 5h10l-1 4H8zM7 11h10l-1 4H8z" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M12 3 4 7v10l8 4 8-4V7z" />
          <path d="M4 7l8 4 8-4M12 11v10" />
        </svg>
      );
  }
}

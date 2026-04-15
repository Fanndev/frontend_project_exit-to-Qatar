import { useState, useRef, useEffect, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ActionItem {
  /** Label displayed next to the icon */
  label: string;
  /** Icon element (any ReactNode, e.g. from lucide-react or heroicons) */
  icon: React.ReactNode;
  /** Callback when this action is selected */
  onAction: () => void;
  /** Optional: disable this specific action */
  disabled?: boolean;
  /** Optional: show a destructive/danger style */
  danger?: boolean;
  /**
   * Optional: group name for this action.
   * Actions with the same group string are visually grouped together.
   * A divider and label are rendered between groups.
   * Actions without a group are placed in a default unnamed group.
   */
  group?: string;
  /**
   * Optional: badge text shown at the right side of the item.
   * Useful for labels like "New", "Pro", "Beta".
   */
  badge?: string;
  /**
   * Optional: badge variant — controls the color of the badge.
   * @default "info"
   */
  badgeVariant?: "info" | "success" | "warning" | "danger";
}

export interface MultiActionButtonProps {
  /** Label on the trigger button */
  label: string;
  /** Icon on the trigger button */
  icon: React.ReactNode;
  /** List of actions to display */
  actions: ActionItem[];
  /** Optional: extra className for the trigger button */
  className?: string;
  /** Menu placement relative to the button */
  placement?: "top" | "bottom" | "top-start" | "bottom-start";
  /** Optional: disabled state for the trigger button */
  disabled?: boolean;
}

// ─── Internal types ───────────────────────────────────────────────────────────

interface ActionGroup {
  /** Empty string means "no group" (ungrouped items) */
  group: string;
  items: ActionItem[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Groups a flat action list into ordered group buckets, preserving insertion order. */
function groupActions(actions: ActionItem[]): ActionGroup[] {
  const map = new Map<string, ActionItem[]>();
  for (const action of actions) {
    const key = action.group ?? "";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(action);
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
}

const BADGE_CLASSES: Record<NonNullable<ActionItem["badgeVariant"]>, string> = {
  info: "bg-blue-50 text-blue-600",
  success: "bg-emerald-50 text-emerald-600",
  warning: "bg-amber-50 text-amber-600",
  danger: "bg-red-50 text-red-600",
};

// ─── Chevron Icon ─────────────────────────────────────────────────────────────

const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180" : "rotate-0"}`}
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

// ─── Placement helpers ────────────────────────────────────────────────────────

const MENU_POSITION: Record<string, string> = {
  bottom: "top-[calc(100%+8px)] right-0",
  "bottom-start": "top-[calc(100%+8px)] left-0",
  top: "bottom-[calc(100%+8px)] right-0",
  "top-start": "bottom-[calc(100%+8px)] left-0",
};

// ─── Component ────────────────────────────────────────────────────────────────

export function MultiActionButton({
  label,
  icon,
  actions,
  className = "",
  placement = "bottom",
  disabled = false,
}: MultiActionButtonProps) {
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const groups = groupActions(actions);

  /** Flat list of all items (preserving group order) — used for keyboard nav */
  const flatItems = groups.flatMap((g) => g.items);

  // Close on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setFocusedIndex(-1);
      }
    };
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!open) {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
          e.preventDefault();
          setOpen(true);
          setFocusedIndex(0);
        }
        return;
      }
      switch (e.key) {
        case "Escape":
          setOpen(false);
          setFocusedIndex(-1);
          break;
        case "ArrowDown":
          e.preventDefault();
          setFocusedIndex((i) => Math.min(i + 1, flatItems.length - 1));
          break;
        case "ArrowUp":
          e.preventDefault();
          setFocusedIndex((i) => Math.max(i - 1, 0));
          break;
        case "Tab":
          setOpen(false);
          setFocusedIndex(-1);
          break;
      }
    },
    [open, flatItems.length],
  );

  useEffect(() => {
    if (focusedIndex >= 0) {
      itemRefs.current[focusedIndex]?.focus();
    }
  }, [focusedIndex]);

  const menuPositionClass = MENU_POSITION[placement] ?? MENU_POSITION["bottom"];
  const isTop = placement.startsWith("top");

  const popAnimation: React.CSSProperties = {
    animation: `mab-pop 200ms cubic-bezier(0.34,1.56,0.64,1) both`,
  };

  // Flat item index counter across groups (for itemRefs)
  let flatIdx = 0;

  return (
    <>
      <style>{`
        @keyframes mab-pop {
          from { opacity: 0; transform: scale(0.93) translateY(${isTop ? "4px" : "-4px"}); }
          to   { opacity: 1; transform: scale(1)    translateY(0); }
        }
      `}</style>

      <div
        ref={containerRef}
        className={`relative inline-flex ${className}`}
        onKeyDown={handleKeyDown}
      >
        {/* ── Trigger button ── */}
        <button
          aria-haspopup="true"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => {
            setOpen((v) => !v);
            setFocusedIndex(-1);
          }}
          className={[
            "inline-flex items-center gap-2 whitespace-nowrap select-none",
            "pl-3 pr-4 py-2.5 rounded-xl",
            "border border-transparent",
            "text-sm font-semibold leading-none",
            "bg-gray-900 text-gray-50",
            "shadow-sm",
            "transition-all duration-150 ease-out",
            "hover:enabled:bg-gray-800 hover:enabled:shadow-md hover:enabled:-translate-y-px",
            "active:enabled:translate-y-0 active:enabled:shadow-sm",
            "focus-visible:outline-none focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400/30",
            open ? "!bg-gray-800 !border-indigo-500" : "",
            "disabled:opacity-40 disabled:cursor-not-allowed",
          ].join(" ")}
        >
          <span className="flex items-center justify-center w-[18px] h-[18px]">
            {icon}
          </span>
          {label}
          <ChevronIcon open={open} />
        </button>

        {/* ── Dropdown menu ── */}
        {open && (
          <div
            role="menu"
            aria-label={`${label} actions`}
            style={popAnimation}
            className={[
              "absolute z-50",
              menuPositionClass,
              "min-w-[220px]",
              "bg-white border border-gray-200 rounded-xl p-1.5",
              "shadow-[0_10px_24px_-4px_rgb(0,0,0,0.12),0_4px_8px_-2px_rgb(0,0,0,0.08),0_0_0_1px_rgb(0,0,0,0.04)]",
            ].join(" ")}
          >
            {groups.map((section, sectionIdx) => {
              return (
                <div key={sectionIdx}>
                  {/* Divider between groups */}
                  {sectionIdx > 0 && (
                    <div className="h-px bg-gray-100 my-1.5 mx-1" />
                  )}

                  {/* Group label */}
                  {section.group !== "" && (
                    <p className="px-2.5 pt-1 pb-0.5 text-[11px] font-medium uppercase tracking-wider text-gray-400 select-none">
                      {section.group}
                    </p>
                  )}

                  {/* Group items */}
                  {section.items.map((action) => {
                    const currentIdx = flatIdx++;
                    const badgeClass =
                      BADGE_CLASSES[action.badgeVariant ?? "info"];

                    return (
                      <button
                        key={currentIdx}
                        ref={(el) => {
                          itemRefs.current[currentIdx] = el;
                        }}
                        role="menuitem"
                        disabled={action.disabled}
                        onClick={() => {
                          if (!action.disabled) {
                            action.onAction();
                            setOpen(false);
                            setFocusedIndex(-1);
                          }
                        }}
                        className={[
                          "flex items-center gap-2.5 w-full",
                          "px-3 py-2.5 rounded-lg",
                          "border-none bg-transparent text-left",
                          "text-[13.5px] font-medium leading-none",
                          "transition-colors duration-100",
                          "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400",
                          "disabled:opacity-40 disabled:cursor-not-allowed",
                          action.danger
                            ? "text-red-600 hover:bg-red-50 focus-visible:bg-red-50"
                            : "text-gray-800 hover:bg-gray-100 focus-visible:bg-gray-100",
                        ].join(" ")}
                      >
                        {/* Icon */}
                        <span className="flex items-center justify-center w-[18px] h-[18px] shrink-0 opacity-80">
                          {action.icon}
                        </span>

                        {/* Label */}
                        <span className="flex-1">{action.label}</span>

                        {/* Badge */}
                        {action.badge && (
                          <span
                            className={[
                              "ml-auto text-[11px] px-1.5 py-0.5 rounded font-medium shrink-0",
                              badgeClass,
                            ].join(" ")}
                          >
                            {action.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

export default MultiActionButton;

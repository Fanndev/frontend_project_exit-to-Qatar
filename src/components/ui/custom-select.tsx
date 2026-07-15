import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, X, Check } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
  dotColor?: string;
  icon?: React.ReactNode;
  group?: string;
  disabled?: boolean;
}

export interface CustomSelectProps {
  value: string | string[];
  options: CustomSelectOption[];
  onChange: (value: any) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  loading?: boolean;
  searchable?: boolean;
  multiSelect?: boolean;
  getBadgeClass?: (value: string) => string;
  name?: string;
  id?: string;
}

export function CustomSelect({
  value,
  options,
  onChange,
  placeholder = "Pilih opsi...",
  disabled = false,
  error = false,
  loading = false,
  searchable = false,
  multiSelect = false,
  getBadgeClass,
  id,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isMobile, setIsMobile] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Position state for portal dropdown placement
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, placement: "bottom" as "top" | "bottom" });

  // Detect mobile view
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 640);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Sync coords on trigger click or window scroll/resize
  const updatePosition = useCallback(() => {
    if (!triggerRef.current || isMobile) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const dropdownHeight = Math.min(options.length * 40 + 80, 280); // estimation
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldFlip = spaceBelow < dropdownHeight && rect.top > dropdownHeight;

    setCoords({
      top: shouldFlip ? rect.top + window.scrollY - 8 : rect.bottom + window.scrollY + 4,
      left: rect.left + window.scrollX,
      width: rect.width,
      placement: shouldFlip ? "top" : "bottom",
    });
  }, [options.length, isMobile]);

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      window.addEventListener("scroll", updatePosition, { passive: true });
      window.addEventListener("resize", updatePosition);
    }
    return () => {
      window.removeEventListener("scroll", updatePosition);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, updatePosition]);

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current?.contains(e.target as Node) ||
        dropdownRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Focus search input when open
  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen, searchable]);

  // Reset states when closing
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setHighlightedIndex(-1);
    }
  }, [isOpen]);

  // Filtered options based on search query
  const filteredOptions = useMemo(() => {
    if (!searchQuery) return options;
    return options.filter((opt) =>
      opt.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (opt.group && opt.group.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [options, searchQuery]);

  // Grouped options grouping definition
  const groupedOptions = useMemo(() => {
    const groups: { [key: string]: CustomSelectOption[] } = {};
    const unGrouped: CustomSelectOption[] = [];

    filteredOptions.forEach((opt) => {
      if (opt.group) {
        if (!groups[opt.group]) groups[opt.group] = [];
        groups[opt.group].push(opt);
      } else {
        unGrouped.push(opt);
      }
    });

    return { groups, unGrouped };
  }, [filteredOptions]);

  // Flatten options for easy index tracking in keyboard navigation
  const flatFilteredOptions = useMemo(() => {
    const list: CustomSelectOption[] = [];
    Object.values(groupedOptions.groups).forEach((opts) => {
      list.push(...opts);
    });
    list.push(...groupedOptions.unGrouped);
    return list;
  }, [groupedOptions]);

  // Selection states
  const selectedOptions = useMemo(() => {
    if (multiSelect) {
      const vals = Array.isArray(value) ? value : [];
      return options.filter((opt) => vals.includes(opt.value));
    } else {
      const found = options.find((opt) => opt.value === value);
      return found ? [found] : [];
    }
  }, [value, options, multiSelect]);

  const isSelected = (optValue: string) => {
    if (multiSelect) {
      return Array.isArray(value) && value.includes(optValue);
    }
    return value === optValue;
  };

  const handleSelect = (opt: CustomSelectOption) => {
    if (opt.disabled) return;
    if (multiSelect) {
      const currentVals = Array.isArray(value) ? value : [];
      if (currentVals.includes(opt.value)) {
        onChange(currentVals.filter((v) => v !== opt.value));
      } else {
        onChange([...currentVals, opt.value]);
      }
    } else {
      onChange(opt.value);
      setIsOpen(false);
    }
    triggerRef.current?.focus();
  };

  const handleRemoveItem = (e: React.MouseEvent, optVal: string) => {
    e.stopPropagation();
    if (disabled) return;
    const currentVals = Array.isArray(value) ? value : [];
    onChange(currentVals.filter((v) => v !== optVal));
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev + 1 < flatFilteredOptions.length ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev - 1 >= 0 ? prev - 1 : flatFilteredOptions.length - 1
        );
        break;
      case "Enter":
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < flatFilteredOptions.length) {
          handleSelect(flatFilteredOptions[highlightedIndex]);
        }
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        break;
      case "Tab":
        setIsOpen(false);
        break;
      default:
        break;
    }
  };

  // Auto-scroll highlighted option into view
  const optionRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  useEffect(() => {
    if (highlightedIndex >= 0 && flatFilteredOptions[highlightedIndex]) {
      const activeVal = flatFilteredOptions[highlightedIndex].value;
      const element = optionRefs.current[activeVal];
      element?.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, flatFilteredOptions]);

  // Motion preference detection
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mediaQuery.matches);
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, []);

  // Visual classes mapped to state
  const triggerStyle = useMemo(() => {
    if (getBadgeClass && selectedOptions[0] && !multiSelect) {
      return getBadgeClass(selectedOptions[0].value);
    }
    if (error) {
      return "border-destructive bg-destructive/5 text-destructive focus-visible:ring-destructive/20";
    }
    if (disabled) {
      return "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed opacity-60";
    }
    return "border-slate-200 bg-white text-slate-800 hover:border-slate-300 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20";
  }, [getBadgeClass, selectedOptions, multiSelect, error, disabled]);

  const dropdownList = (
    <div className="flex flex-col gap-0.5 max-h-60 overflow-y-auto p-1.5 scrollbar-thin">
      {flatFilteredOptions.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-400 select-none">
          {loading ? (
            <div className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-[#7a1f1f]/30 border-t-[#7a1f1f] rounded-full animate-spin" />
              <span>Memuat data...</span>
            </div>
          ) : (
            "Tidak ada opsi ditemukan"
          )}
        </div>
      ) : (
        <>
          {/* Grouped sections */}
          {Object.entries(groupedOptions.groups).map(([groupName, opts]) => (
            <div key={groupName} className="mb-2">
              <div className="px-3 py-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-widest select-none">
                {groupName}
              </div>
              <div className="flex flex-col gap-0.5">
                {opts.map((opt) => {
                  const isSelectedOpt = isSelected(opt.value);
                  const isHighlighted =
                    flatFilteredOptions[highlightedIndex]?.value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      ref={(el) => { optionRefs.current[opt.value] = el; }}
                      type="button"
                      disabled={opt.disabled}
                      onClick={() => handleSelect(opt)}
                      className={[
                        "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left transition-all font-semibold min-h-0 border-0 outline-none cursor-pointer",
                        opt.disabled ? "opacity-40 cursor-not-allowed" : "",
                        isSelectedOpt
                          ? "bg-[#7a1f1f]/15 text-[#7a1f1f]"
                          : isHighlighted
                          ? "bg-slate-100 text-slate-900"
                          : "bg-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-800",
                      ].join(" ")}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        {opt.dotColor && (
                          <span className={`w-1.5 h-1.5 rounded-full ${opt.dotColor} shrink-0`} />
                        )}
                        {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                        {opt.label}
                      </span>
                      {isSelectedOpt && <Check className="w-3.5 h-3.5 text-[#7a1f1f] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Un-grouped section */}
          {groupedOptions.unGrouped.map((opt) => {
            const isSelectedOpt = isSelected(opt.value);
            const isHighlighted =
              flatFilteredOptions[highlightedIndex]?.value === opt.value;
            return (
              <button
                key={opt.value}
                ref={(el) => { optionRefs.current[opt.value] = el; }}
                type="button"
                disabled={opt.disabled}
                onClick={() => handleSelect(opt)}
                className={[
                  "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left transition-all font-semibold min-h-0 border-0 outline-none cursor-pointer",
                  opt.disabled ? "opacity-40 cursor-not-allowed" : "",
                  isSelectedOpt
                    ? "bg-[#7a1f1f]/15 text-[#7a1f1f]"
                    : isHighlighted
                    ? "bg-slate-100 text-slate-900"
                    : "bg-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-800",
                ].join(" ")}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {opt.dotColor && (
                    <span className={`w-1.5 h-1.5 rounded-full ${opt.dotColor} shrink-0`} />
                  )}
                  {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                  {opt.label}
                </span>
                {isSelectedOpt && <Check className="w-3.5 h-3.5 text-[#7a1f1f] shrink-0" />}
              </button>
            );
          })}
        </>
      )}
    </div>
  );

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={[
          "w-full flex items-center justify-between gap-1.5 border rounded-2xl text-xs font-bold transition-all shadow-sm select-none min-h-0 outline-none",
          multiSelect ? "py-1.5 px-2" : "py-2 px-4 h-9",
          triggerStyle,
        ].join(" ")}
      >
        {multiSelect ? (
          <div className="flex flex-wrap gap-1 flex-1 max-w-[calc(100%-20px)]">
            {selectedOptions.length === 0 ? (
              <span className="text-slate-400 font-medium truncate">{placeholder}</span>
            ) : (
              selectedOptions.map((opt) => (
                <span
                  key={opt.value}
                  className="inline-flex items-center gap-1 bg-[#7a1f1f]/10 text-[#7a1f1f] px-2 py-0.5 rounded-full text-[10px] font-bold"
                >
                  <span className="truncate max-w-[100px]">{opt.label}</span>
                  {!disabled && (
                    <span
                      onClick={(e) => handleRemoveItem(e, opt.value)}
                      className="cursor-pointer hover:bg-[#7a1f1f]/20 rounded-full p-0.5"
                    >
                      <X className="w-2.5 h-2.5" />
                    </span>
                  )}
                </span>
              ))
            )}
          </div>
        ) : (
          <span className="flex items-center gap-1.5 truncate">
            {selectedOptions[0]?.dotColor && (
              <span className={`w-1.5 h-1.5 rounded-full ${selectedOptions[0].dotColor} shrink-0`} />
            )}
            {selectedOptions[0]?.icon && <span className="shrink-0">{selectedOptions[0].icon}</span>}
            <span className="truncate">
              {selectedOptions[0] ? selectedOptions[0].label : placeholder}
            </span>
          </span>
        )}

        <ChevronDown
          className={[
            "w-3.5 h-3.5 shrink-0 opacity-60 transition-transform duration-200",
            isOpen ? "rotate-180" : "",
          ].join(" ")}
        />
      </button>

      {/* Render Panel inside Portal or Bottom Sheet */}
      {isOpen &&
        createPortal(
          isMobile ? (
            /* Bottom Sheet Drawer for Mobile */
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
              <div
                className="fixed inset-0"
                onClick={() => setIsOpen(false)}
              />
              <div
                ref={dropdownRef}
                className="relative bg-white w-full rounded-t-3xl shadow-2xl p-4 flex flex-col max-h-[80vh] z-50 animate-in slide-in-from-bottom duration-250 border-t border-slate-100"
              >
                {/* Drag handle decoration */}
                <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-4 shrink-0" />

                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    {placeholder}
                  </span>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1 rounded-full hover:bg-slate-100 text-slate-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Mobile Search */}
                {searchable && (
                  <div className="relative mb-3 shrink-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                      ref={searchInputRef}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari..."
                      className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:outline-none focus:bg-white focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20"
                    />
                  </div>
                )}

                <div className="flex-1 overflow-y-auto mb-4">{dropdownList}</div>
              </div>
            </div>
          ) : (
            /* Absolute Portal Dropdown for Desktop */
            <div
              ref={dropdownRef}
              style={{
                position: "absolute",
                top: coords.top,
                left: coords.left,
                width: coords.width,
              }}
              className={[
                "z-50 bg-white/95 backdrop-blur-md border border-slate-100 rounded-2xl shadow-xl overflow-hidden",
                reducedMotion ? "" : "animate-in fade-in zoom-in-95 duration-150 origin-top",
                coords.placement === "top" ? "origin-bottom" : "origin-top",
              ].join(" ")}
            >
              {/* Desktop Search */}
              {searchable && (
                <div className="relative p-2 border-b border-slate-50 shrink-0">
                  <Search className="absolute left-4.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input
                    ref={searchInputRef}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari..."
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-100 rounded-xl text-xs focus:outline-none focus:border-[#7a1f1f]"
                  />
                </div>
              )}

              {dropdownList}
            </div>
          ),
          document.body
        )}
    </div>
  );
}

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * options: array of string atau { value, label, dotClass }
 */
export default function MinimalDropdown({ value, onChange, options = [], placeholder = "Pilih...", prefix = "", className = "", buttonClassName = "" }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const normalizedOptions = options.map((opt) => (typeof opt === "string" ? { value: opt, label: opt } : opt));

  const selectedOption = normalizedOptions.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick, { passive: true });
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const displayLabel = selectedOption ? `${prefix}${selectedOption.label}` : placeholder;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border text-xs sm:text-sm font-medium text-left transition select-none ${
          open ? "border-emerald-500 ring-2 ring-emerald-500/15 text-slate-900" : "border-slate-200 hover:border-slate-300 text-slate-700"
        } ${buttonClassName}`}
      >
        <span className="inline-flex items-center gap-2 min-w-0 truncate">
          {selectedOption?.dotClass && <span className={`w-2 h-2 rounded-full shrink-0 ${selectedOption.dotClass}`} />}
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${open ? "rotate-180 text-emerald-600" : ""}`} />
      </button>

      {open && (
        <div role="listbox" className="absolute left-0 right-0 mt-1.5 z-50 bg-white rounded-2xl border border-slate-200/90 shadow-xl py-1.5 max-h-64 overflow-y-auto overscroll-contain">
          {normalizedOptions.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm transition ${
                  isSelected ? "bg-emerald-50/90 text-emerald-800 font-semibold" : "text-slate-700 hover:bg-slate-50 active:bg-slate-100"
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {opt.dotClass && <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClass}`} />}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

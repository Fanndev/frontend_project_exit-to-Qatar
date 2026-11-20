import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, Search } from "lucide-react";

interface CountryCode {
  code: string;
  name: string;
  flag: string;
}

const countryCodes: CountryCode[] = [
  { code: "+62", name: "Indonesia", flag: "🇮🇩" },
  { code: "+974", name: "Qatar", flag: "🇶🇦" },
  { code: "+966", name: "Saudi Arabia", flag: "🇸🇦" },
  { code: "+60", name: "Malaysia", flag: "🇲🇾" },
  { code: "+65", name: "Singapore", flag: "🇸🇬" },
  { code: "+1", name: "United States", flag: "🇺🇸" },
  { code: "+44", name: "United Kingdom", flag: "🇬🇧" },
  { code: "+880", name: "Bangladesh", flag: "🇧🇩" },
  { code: "+91", name: "India", flag: "🇮🇳" },
  { code: "+61", name: "Australia", flag: "🇦🇺" },
  { code: "+81", name: "Japan", flag: "🇯🇵" },
  { code: "+90", name: "Turkey", flag: "🇹🇷" },
  { code: "+971", name: "United Arab Emirates", flag: "🇦🇪" },
  { code: "+967", name: "Yemen", flag: "🇾🇪" },
  { code: "+962", name: "Jordan", flag: "🇯🇴" },
  { code: "+20", name: "Egypt", flag: "🇪🇬" },
];

interface InternationalPhoneInputProps {
  id?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  variant?: "default" | "form";
  className?: string;
}

export const InternationalPhoneInput: React.FC<InternationalPhoneInputProps> = ({
  id,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  value,
  onChange,
  placeholder = "812345678",
  icon,
  variant = "default",
  className = "",
}) => {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(countryCodes[0]); // default Indonesia (+62)
  const [localNumber, setLocalNumber] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync incoming value from form state
  useEffect(() => {
    if (!value) {
      setLocalNumber("");
      return;
    }
    // Find matching prefix from list (match longest first)
    const sortedCountries = [...countryCodes].sort((a, b) => b.code.length - a.code.length);
    const matched = sortedCountries.find((c) => value.startsWith(c.code));
    if (matched) {
      setSelectedCountry(matched);
      setLocalNumber(value.slice(matched.code.length));
    } else {
      setLocalNumber(value);
    }
  }, [value]);

  // Click outside handler to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleCountrySelect = (country: CountryCode) => {
    setSelectedCountry(country);
    setIsOpen(false);
    setSearchQuery("");
    
    // Clean potential duplicate prefixes from local number
    let cleaned = localNumber.replace(/^\+?/, "");
    // Remove the newly selected prefix if they typed it in the local field
    const prefixNoPlus = country.code.replace("+", "");
    if (cleaned.startsWith(prefixNoPlus)) {
      cleaned = cleaned.slice(prefixNoPlus.length);
    }
    // Remove leading zeros
    cleaned = cleaned.replace(/^0+/, "");

    onChange(country.code + cleaned);
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Keep only numbers
    let num = e.target.value.replace(/\D/g, "");
    
    // Auto-strip country code if user types/pastes it
    const cleanPrefix = selectedCountry.code.replace("+", "");
    if (num.startsWith(cleanPrefix)) {
      num = num.slice(cleanPrefix.length);
    }
    // Strip leading zeros
    const cleanedNumber = num.replace(/^0+/, "");
    
    setLocalNumber(cleanedNumber);
    onChange(selectedCountry.code + cleanedNumber);
  };

  // Filter countries list by search query
  const filteredCountries = countryCodes.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.includes(searchQuery)
  );

  const isFormVariant = variant === "form";

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <div
        className={`flex overflow-visible transition-all items-stretch ${
          isFormVariant
            ? "bg-white rounded-xl border border-gray-200 focus-within:ring-2 focus-within:ring-brand-primary/20 focus-within:border-brand-primary h-[48px]"
            : "bg-gray-50 rounded-[22px] border border-gray-300 focus-within:ring-2 focus-within:ring-[#8B1E3F]/20 focus-within:border-[#8B1E3F]/40 h-[56px]"
        }`}
      >
        {icon && (
          <div className="pl-4 flex items-center justify-center text-gray-400">
            {icon}
          </div>
        )}

        {/* Custom Dropdown Trigger */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-1.5 px-3.5 bg-transparent border-none min-h-0 h-full text-gray-900 font-bold text-sm hover:bg-gray-100/60 transition-colors outline-none select-none shrink-0 ${
            isFormVariant ? "rounded-l-xl bg-gray-50/80" : "rounded-l-[22px]"
          }`}
        >
          <span className="text-[17px] leading-none mb-0.5">{selectedCountry.flag}</span>
          <span className="text-[13px] font-bold leading-none text-gray-800">{selectedCountry.code}</span>
          <ChevronDown size={14} className={`text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </button>

        <div className="h-5 w-[1px] bg-gray-200 self-center" />

        {/* Local phone number input */}
        <input
          id={id}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          type="tel"
          placeholder={placeholder}
          value={localNumber}
          onChange={handleNumberChange}
          className={`w-full bg-transparent border-none py-0 px-3.5 outline-none font-medium text-gray-900 placeholder:text-gray-400 text-sm self-stretch flex items-center`}
        />
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-[24px] border border-gray-100 shadow-[0_20px_50px_rgba(0,0,0,0.12)] z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Search bar inside dropdown */}
          <div className="p-3 border-b border-gray-50 flex items-center gap-2">
            <Search size={14} className="text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Cari negara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full !bg-transparent !border-0 !outline-none font-bold text-[12px] text-gray-900 placeholder:text-gray-400 !p-0 !min-h-0 !shadow-none focus:!ring-0"
              autoFocus
            />
          </div>

          {/* Options List */}
          <div className="max-h-[220px] overflow-y-auto no-scrollbar py-1">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((c) => {
                const isSelected = selectedCountry.code === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleCountrySelect(c)}
                    className={`w-full flex items-center justify-between px-5 py-3 transition-colors text-left ${
                      isSelected
                        ? "bg-[#8A1538] text-white"
                        : "bg-white text-gray-800 hover:bg-[#8A1538] hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-[20px]">{c.flag}</span>
                      <span className="text-sm font-bold">{c.name}</span>
                    </div>
                    <span className="text-xs font-black opacity-80">{c.code}</span>
                  </button>
                );
              })
            ) : (
              <div className="py-4 text-center text-xs font-bold text-gray-400">
                Negara tidak ditemukan
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

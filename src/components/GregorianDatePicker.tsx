import React from "react";

interface GregorianDatePickerProps {
  value: string; // Format: YYYY-MM-DD
  onChange: (val: string) => void;
  className?: string;
  borderColorClass?: string;
}

export default function GregorianDatePicker({
  value,
  onChange,
  className = "",
  borderColorClass = "border-slate-200 focus-within:border-[#8A1538]",
}: GregorianDatePickerProps) {
  // value is YYYY-MM-DD
  const [year, month, day] = value ? value.split("-") : ["", "", ""];

  const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0"));
  const months = [
    { value: "01", label: "Januari" },
    { value: "02", label: "Februari" },
    { value: "03", label: "Maret" },
    { value: "04", label: "April" },
    { value: "05", label: "Mei" },
    { value: "06", label: "Juni" },
    { value: "07", label: "Juli" },
    { value: "08", label: "Agustus" },
    { value: "09", label: "September" },
    { value: "10", label: "Oktober" },
    { value: "11", label: "November" },
    { value: "12", label: "Desember" },
  ];
  
  // Dynamic years from current year - 1 to current year + 3
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => String(currentYear - 1 + i));

  const handleSelectChange = (newDay: string, newMonth: string, newYear: string) => {
    if (newDay && newMonth && newYear) {
      onChange(`${newYear}-${newMonth}-${newDay}`);
    } else {
      onChange("");
    }
  };

  return (
    <div className={`grid grid-cols-3 gap-2 ${className}`}>
      <select
        value={day}
        onChange={(e) => handleSelectChange(e.target.value, month, year)}
        className={`border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-[#8A1538]/20 transition-all ${borderColorClass}`}
      >
        <option value="">Tgl</option>
        {days.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
      <select
        value={month}
        onChange={(e) => handleSelectChange(day, e.target.value, year)}
        className={`border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-[#8A1538]/20 transition-all ${borderColorClass}`}
      >
        <option value="">Bulan</option>
        {months.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>
      <select
        value={year}
        onChange={(e) => handleSelectChange(day, month, e.target.value)}
        className={`border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-[#8A1538]/20 transition-all ${borderColorClass}`}
      >
        <option value="">Tahun</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}

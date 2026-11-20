// Helper to detect if package is a bus package (excludes visa packages)
export const isBusPackage = (p: any): boolean => {
  if (!p) return false;
  if (p.has_visa_only === true) return false;
  if (p.package_type === "visa_only") return false;
  if ((!p.price || Number(p.price) === 0) && p.visa_price && Number(p.visa_price) > 0) return false;
  const name = String(p.name || "").trim();
  if (/(?:^|\b|\d+\.)\s*visa\b/i.test(name)) return false;
  return true;
};

// Helper to extract batch / index number from package name (e.g. "1. Exit...", "13. Exit..." -> 1, 13)
export const extractBatchNumber = (name?: string): number => {
  if (!name) return 999999;
  const match = String(name).trim().match(/^(\d+)\./);
  return match ? parseInt(match[1], 10) : 999999;
};

// Helper to sort bus packages strictly and chronologically from closest departure date
export const sortBusPackages = (
  list: any[],
  sortBy: "departure_asc" | "departure_desc" | "batch_asc" = "departure_asc"
) => {
  return [...list].sort((a, b) => {
    if (sortBy === "batch_asc") {
      const bA = extractBatchNumber(a.name);
      const bB = extractBatchNumber(b.name);
      if (bA !== bB) return bA - bB;
    }
    const tA = a.departure_date ? new Date(a.departure_date).getTime() : 0;
    const tB = b.departure_date ? new Date(b.departure_date).getTime() : 0;
    if (sortBy === "departure_desc") {
      if (tA !== tB) return tB - tA;
      return extractBatchNumber(b.name) - extractBatchNumber(a.name);
    }
    // Default departure_asc:
    if (tA !== tB) return tA - tB;
    return extractBatchNumber(a.name) - extractBatchNumber(b.name);
  });
};

// Helper to format date in Indonesian locale
export const formatPaketDate = (dateStr?: string) => {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

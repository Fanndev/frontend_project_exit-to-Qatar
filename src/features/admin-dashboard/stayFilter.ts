export const stayRanges = [[0, 20], [21, 30], [31, 60], [61, 80], [81, 90], [91, null]] as const;

export function stayFilterHref(index: number) {
  const range = stayRanges[index];
  if (!range) return "/admin/customers";
  const params = new URLSearchParams({ in_saudi: "true", stay_min: String(range[0]) });
  if (range[1] !== null) params.set("stay_max", String(range[1]));
  return `/admin/customers?${params}`;
}

export function readStayFilter(search: string) {
  const params = new URLSearchParams(search);
  const active = params.has("stay_min") || params.has("stay_max");
  const minRaw = params.get("stay_min"), maxRaw = params.get("stay_max");
  const min = minRaw === null ? 0 : Number(minRaw);
  const max = maxRaw === null ? null : Number(maxRaw);
  const valid = !active || (minRaw !== null && /^\d+$/.test(minRaw) && Number.isSafeInteger(min) && min <= 36600 && (max === null || (maxRaw !== null && /^\d+$/.test(maxRaw) && Number.isSafeInteger(max) && max >= min && max <= 36600)));
  return { active, valid, min, max, label: `Di Saudi · Masa stay ${max === null ? `${min} hari atau lebih` : `${min}–${max} hari`}` };
}

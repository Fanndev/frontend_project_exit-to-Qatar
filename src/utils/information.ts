import type { Destination } from "../types/destination";

export function informationView(item: Destination) {
  const date = item.created_at && !Number.isNaN(Date.parse(item.created_at))
    ? new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(item.created_at)) : "";
  const content = item.content || "";
  return {
    id: item.id, title: item.title, category: item.category,
    categoryBadge: item.category_display || "Informasi",
    locationArea: item.location || item.place_name || "",
    image: item.image || null, mapLink: item.map_link || "", date,
    content, description: content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
    bottomTag: "Diterbitkan", bottomValue: date || "Tanggal belum tersedia",
    detail: { dayaTarik: content, yangBisaDilihat: [] as string[], caraKeSana: [] as string[],
      waktuPerjalanan: "", tipsBerkunjung: "", quote: "" },
  };
}

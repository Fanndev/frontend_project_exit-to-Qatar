const dateOffset = (day, offset) => new Date(Date.parse(day + "T12:00:00Z") + offset * 86400000).toISOString().slice(0, 10);

export function createDashboardDemo(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) throw new Error("Tanggal seed tidak valid; gunakan YYYY-MM-DD.");
  const packages = [
    { package_id: 101, name: "Exit Qatar — Keberangkatan Hari Ini", departure_date: day, jamaah_count: 54, package_stage: "departure_preparation", is_active: true, active_bus_count: 2, seats_occupied: 54, seats_capacity: 68, checked_in: 38, not_checked_in: 16 },
    { package_id: 102, name: "Exit Qatar — Grup Keluarga", departure_date: dateOffset(day, 3), jamaah_count: 28, package_stage: "data_verification", is_active: true, active_bus_count: 1, seats_occupied: 28, seats_capacity: 34 },
    { package_id: 103, name: "Visa Only — Oktober", departure_date: dateOffset(day, 5), jamaah_count: 17, package_stage: "data_verification", is_active: true, active_bus_count: 0, seats_occupied: null, seats_capacity: null },
  ];
  const services = [
    { name: "Exit Qatar", jamaahCount: 1250, packages: [{ name: "Exit Qatar — Oktober", jamaahCount: 740, status: "Dalam perjalanan" }, { name: "Exit Qatar — November", jamaahCount: 510, status: "Persiapan" }] },
    { name: "Visa Only", jamaahCount: 370, packages: [{ name: "Visa Only — Oktober", jamaahCount: 240, status: "Visa terbit" }, { name: "Visa Only — November", jamaahCount: 130, status: "Verifikasi dokumen" }] },
    { name: "Reactivation Visa", jamaahCount: 140, packages: [{ name: "Reactivation — Oktober", jamaahCount: 140, status: "Dalam proses" }] },
    { name: "Paket LA", jamaahCount: 40, packages: [{ name: "LA — Grup Oktober", jamaahCount: 40, status: "Dalam perjalanan" }] },
  ];
  const otherPackages = Array.from({ length: 9 }, (_, index) => {
    const activeBusCount = index === 0 ? 3 : index < 5 ? 2 : 1;
    const departed = [1, 2, 5, 6, 7].includes(index);
    return { package_id: 104 + index, name: `Exit Qatar — Grup Demo ${index + 4}`, departure_date: dateOffset(day, departed ? -(index + 5) : 10 + index * 3), jamaah_count: activeBusCount * 24, package_stage: departed ? "in_journey" : "preparation", is_active: true, active_bus_count: activeBusCount, seats_occupied: activeBusCount * 24, seats_capacity: activeBusCount * 34 };
  });
  const stayCounts = [32, 154, 278, 122, 28, 3];
  const stayRanges = [[0, 20], [21, 30], [31, 60], [61, 80], [81, 90], [91, 120]];
  let jamaahId = 0;
  const residents = stayCounts.flatMap((count, band) => Array.from({ length: count }, (_, index) => {
    const id = ++jamaahId;
    const [min, max] = stayRanges[band];
    const stayDays = id <= 4 ? [10, 17, 20, 13][id - 1] : min + index % (max - min + 1);
    return { id, name: `Jamaah Demo ${String(id).padStart(3, "0")}`, stayDays, departureDate: dateOffset(day, -stayDays), packageName: services[(id - 1) % services.length].packages[0].name };
  }));
  return {
    source: "synthetic-dashboard-preview", date: day, cancelledCount: 55,
    notes: [
      { id: "note-fund", authorId: 900002, authorName: "Staff Demo", title: "Dana operasional keberangkatan", body: "Dana diterima untuk kebutuhan perjalanan. Rupiah dan Riyal dicatat terpisah.", date: day, packageName: "Exit Qatar — Oktober", createdAt: day + "T01:00:00Z", transactions: [{ direction: "in", category: "Dana operasional", currency: "IDR", amountMinor: 100000000 }, { direction: "in", category: "Dana operasional", currency: "SAR", amountMinor: 50000 }] },
      { id: "note-water", authorId: 900002, authorName: "Staff Demo", title: "Air minum dan tip sopir", body: "Membeli air minum untuk jamaah. Tip diberikan setelah perjalanan selesai. Semua jamaah tiba dengan aman.", date: day, packageName: "Exit Qatar — Oktober", createdAt: day + "T02:00:00Z", transactions: [{ direction: "out", category: "Air minum", currency: "SAR", amountMinor: 7525 }, { direction: "out", category: "Tip sopir", currency: "SAR", amountMinor: 10000 }, { direction: "out", category: "Konsumsi", currency: "IDR", amountMinor: 15000000 }] },
      { id: "note-other", authorId: 900003, authorName: "Staff Lapangan", title: "Laporan Staff Lapangan", body: "Pengecekan kamar selesai. Tidak ada pengeluaran tambahan hari ini.", date: day, packageName: "Paket LA", createdAt: day + "T02:30:00Z", transactions: [] },
    ],
    residents, departed: { buses: 7, packages: 5 },
    operational: {
      priority: { pending_approval: 11, pending_payment_verification: 7, departures_next_7_days: 3, checked_in_today: 38 },
      operational_summary: { total_jamaah: 1800, active_packages: 12, active_buses: 18 },
      upcoming_departures: packages, active_packages: [...packages, ...otherPackages].sort((a, b) => a.departure_date.localeCompare(b.departure_date) || a.package_id - b.package_id),
      operational_activity: [
        { id: "demo-1", type: "jamaah", type_label: "Jamaah", message: "Dokumen Jamaah Demo 001 sudah diverifikasi", user: "Admin Demo", time: "09:15", created_at: day + "T01:15:00Z" },
        { id: "demo-2", type: "ops", type_label: "Operasional", message: "Bus 2 siap untuk keberangkatan hari ini", user: "Staff Demo", time: "09:05", created_at: day + "T01:05:00Z" },
        { id: "demo-3", type: "jamaah", type_label: "Jamaah", message: "38 jamaah telah menyelesaikan check-in", user: "Staff Demo", time: "08:45", created_at: day + "T00:45:00Z" },
      ],
      kpi: { total_jamaah: { value: 1800 }, total_departures: { value: 3 } },
      last_updated: day + "T02:00:00Z",
    },
    financial: {
      kpi: { total_revenue: { value: 690000000, trend: 18, trend_label: "dari periode sebelumnya" }, revenue_this_month: { value: 690000000, trend: 18, trend_label: "bulan berjalan" } },
      payment_distribution: [{ method: "Bank Transfer", percentage: 62 }, { method: "Tunai", percentage: 23 }, { method: "QRIS", percentage: 15 }],
    },
    revenue: {
      daily: { period: "daily", chart_data: [9, 12, 8, 15, 11, 18, 14].map((value, index) => ({ label: String(index + 1), value: value * 1000000 })), summary: { highest_peak: 18000000, average: 12428571, total_period: 87000000 } },
      weekly: { period: "weekly", chart_data: [125, 148, 192, 225].map((value, index) => ({ label: `Minggu ${index + 1}`, value: value * 1000000 })), summary: { highest_peak: 225000000, average: 172500000, total_period: 690000000 } },
      monthly: { period: "monthly", chart_data: [315, 380, 420, 470, 585, 690].map((value, index) => ({ label: ["Mei", "Jun", "Jul", "Agu", "Sep", "Okt"][index], value: value * 1000000 })), summary: { highest_peak: 690000000, average: 476666667, total_period: 2860000000 } },
    },
    performance: [
      { package_id: 101, name: "Exit Qatar — Oktober", jamaah_count: 740, revenue: 510000000, cancels: 30, service_type: "full_package" },
      { package_id: 103, name: "Visa Only — Oktober", jamaah_count: 240, revenue: 180000000, cancels: 25, service_type: "visa_only" },
    ],
    monitoring: {
      stayCounts, services,
      visaCountdown: [-3, 0, 5, 14].map((remainingDays, index) => ({ id: index + 1, name: `Jamaah Demo ${String(index + 1).padStart(3, "0")}`, packageName: index < 2 ? "Exit Qatar — Oktober" : "Visa Only — Oktober", expiresOn: dateOffset(day, remainingDays), remainingDays })),
    },
    tasks: [
      { id: "demo-task-price", title: "Perbarui harga paket", message: "Tolong harga paket Exit Qatar diganti dari 4 juta menjadi 5 juta. Konfirmasi setelah ditinjau.", assignedBy: "Super Admin Demo", createdAt: day + "T01:30:00Z", unread: true },
      { id: "demo-task-documents", title: "Periksa dokumen keberangkatan", message: "Periksa kembali dokumen grup keberangkatan hari ini sebelum boarding.", assignedBy: "Super Admin Demo", createdAt: day + "T01:00:00Z", unread: true },
    ],
  };
}

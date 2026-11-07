export const operationalFixture = {
  cancelled_count: 4,
  monitoring: {
    stayCounts: [2, 1, 0, 0, 0, 0],
    services: [
      { name: "Exit Qatar", jamaahCount: 20, packages: [{ name: "Paket Keberangkatan Hari Ini", jamaahCount: 20, status: "departure_preparation" }] },
      { name: "Visa Only", jamaahCount: 7, packages: [{ name: "Visa Tanpa Bus", jamaahCount: 7, status: "data_verification" }] },
      { name: "Reactivation Visa", jamaahCount: 0, packages: [] },
      { name: "Paket LA", jamaahCount: 0, packages: [] },
    ],
    visaCountdown: [{ id: 101, name: "Jamaah Visa", packageName: "Visa Tanpa Bus", expiresOn: "2026-10-16", remainingDays: 5 }],
  },
  priority: {
    pending_approval: 11,
    pending_payment_verification: 7,
    departures_next_7_days: 2,
    checked_in_today: 5,
  },
  operational_summary: {
    total_jamaah: 731,
    active_packages: 3,
    active_buses: 4,
  },
  upcoming_departures: [
    {
      package_id: 12,
      name: "Paket Keberangkatan Hari Ini",
      departure_date: "2026-10-11",
      jamaah_count: 29,
      package_stage: "departure_preparation",
      is_active: true,
      active_bus_count: 2,
      seats_occupied: 31,
      seats_capacity: 68,
      checked_in: 5,
      not_checked_in: 24,
    },
    {
      package_id: 13,
      name: "Visa Tanpa Bus",
      departure_date: "2026-10-14",
      jamaah_count: 7,
      package_stage: "data_verification",
      is_active: true,
      active_bus_count: 0,
      seats_occupied: null,
      seats_capacity: null,
    },
  ],
  active_packages: [
    {
      package_id: 12,
      name: "Paket Keberangkatan Hari Ini",
      departure_date: "2026-10-11",
      jamaah_count: 29,
      package_stage: "departure_preparation",
      is_active: true,
      active_bus_count: 2,
      seats_occupied: 31,
      seats_capacity: 68,
    },
    {
      package_id: 13,
      name: "Visa Tanpa Bus",
      departure_date: "2026-10-14",
      jamaah_count: 7,
      package_stage: "data_verification",
      is_active: true,
      active_bus_count: 0,
      seats_occupied: null,
      seats_capacity: null,
    },
  ],
  operational_activity: [
    {
      id: "ops-1",
      type: "ops",
      type_label: "Operasional",
      message: "Persetujuan jamaah",
      user: "",
      time: "08:15",
      created_at: "2026-10-11T08:15:00Z",
    },
  ],
  activity_logs: [],
  operational_today: {
    active_buses: 4,
    total_checkin: 5,
    pending_checkin: 24,
    boarding_packages: 1,
  },
  kpi: { total_jamaah: { value: 3 }, total_departures: { value: 2 } },
  last_updated: "2026-10-11T09:00:00Z",
};
export const financeFixture = {
  total_revenue: {
    value: null, by_currency: { IDR: { value: "10950000.00", trend: 8, trend_label: "dari periode sebelumnya" }, SAR: { value: "100.25", trend: null, trend_label: null } }, unresolved_count: 1,
  },
  revenue_this_month: { value: null, by_currency: { IDR: { value: "3200000.00" }, SAR: { value: "100.25" } }, unresolved_count: 1 },
  refund_rate: { value: 1 },
};
export const revenueFixture = {
  period: "monthly",
  chart_data: [{ label: "Oktober", value: null, by_currency: { IDR: { value: "3200000.00" }, SAR: { value: "100.25" } } }],
  unresolved_count: 1,
  summary: { highest_peak: null, average: null, total_period: null, by_currency: { IDR: { highest_peak: "3200000.00", average: "3200000.00", total_period: "3200000.00" }, SAR: { highest_peak: "100.25", average: "100.25", total_period: "100.25" } } },
};
export const performanceFixture = [
  {
    package_id: 12,
    name: "Paket Finansial",
    jamaah_count: 29,
    revenue: null, by_currency: { IDR: { value: "10950000.00" }, SAR: { value: "100.25" } }, unresolved_count: 1,
    cancels: 1,
  },
  ...Array.from({ length: 6 }, (_, index) => ({
    package_id: 20 + index,
    name: `Paket Finansial ${index + 2}`,
    jamaah_count: 4,
    revenue: null, by_currency: { IDR: { value: "500000.00" }, SAR: { value: "0.00" } }, unresolved_count: 0,
    cancels: 0,
  })),
];
export function emptyOperationalFixture() {
  return {
    ...structuredClone(operationalFixture),
    cancelled_count: 0,
    monitoring: { stayCounts: [0, 0, 0, 0, 0, 0], services: structuredClone(operationalFixture.monitoring.services).map(row => ({ ...row, jamaahCount: 0, packages: [] })), visaCountdown: [] },
    priority: {
      pending_approval: 0,
      pending_payment_verification: 0,
      departures_next_7_days: 0,
      checked_in_today: 0,
    },
    operational_summary: {
      total_jamaah: 0,
      active_packages: 0,
      active_buses: 0,
    },
    upcoming_departures: [],
    active_packages: [],
    operational_activity: [],
    activity_logs: [],
  };
}

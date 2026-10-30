export const operationalFixture = {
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
    value: 10950000,
    trend: 8,
    trend_label: "dari periode sebelumnya",
  },
  revenue_this_month: { value: 3200000, trend: 0, trend_label: "periode ini" },
  refund_rate: { value: 1 },
};
export const revenueFixture = {
  period: "monthly",
  chart_data: [{ label: "Oktober", value: 3200000 }],
  summary: { highest_peak: 3200000, average: 3200000, total_period: 3200000 },
};
export const performanceFixture = [
  {
    package_id: 12,
    name: "Paket Finansial",
    jamaah_count: 29,
    revenue: 10950000,
    cancels: 1,
  },
  ...Array.from({ length: 6 }, (_, index) => ({
    package_id: 20 + index,
    name: `Paket Finansial ${index + 2}`,
    jamaah_count: 4,
    revenue: 500000,
    cancels: 0,
  })),
];
export function emptyOperationalFixture() {
  return {
    ...structuredClone(operationalFixture),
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

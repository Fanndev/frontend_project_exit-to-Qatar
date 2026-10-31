interface ManifestRow {
  status?: string;
  bus_number?: number | null;
  seat_number?: number | string | null;
}
interface FleetRow {
  bus_number?: number | string;
  capacity?: number | string;
  current_count?: number | string;
  status?: string;
  is_active?: boolean;
}
export function publicManifest<T extends ManifestRow>(rows: T[]): T[] {
  return rows.filter(
    (row) =>
      !row.status ||
      [
        "registered",
        "active",
        "departed",
        "returned",
        "pending_approval",
      ].includes(row.status),
  );
}
export function publicBusFleet(buses: FleetRow[], passengers: ManifestRow[]) {
  return buses
    .filter(
      (bus) =>
        bus.is_active !== false &&
        (!bus.status || ["active", "full"].includes(bus.status)) &&
        Number.isInteger(Number(bus.bus_number)) &&
        Number(bus.bus_number) > 0,
    )
    .map((bus) => {
      const busNumber = Number(bus.bus_number);
      const capacity =
        Number.isInteger(Number(bus.capacity)) && Number(bus.capacity) > 0
          ? Number(bus.capacity)
          : 0;
      const currentCount =
        bus.current_count != null &&
        Number.isInteger(Number(bus.current_count)) &&
        Number(bus.current_count) >= 0
          ? Number(bus.current_count)
          : passengers.filter(
              (row) =>
                Number(row.bus_number) === busNumber &&
                row.seat_number != null &&
                ["registered", "active", "departed"].includes(row.status ?? ""),
            ).length;
      const isFull = capacity > 0 && currentCount >= capacity;
      return {
        busNumber,
        capacity,
        currentCount,
        isFull,
        statusText: capacity
          ? isFull
            ? "Penuh"
            : "Tersedia"
          : "Kapasitas belum tersedia",
        driverName: "Koordinator belum tersedia",
        driverRole: "Hubungi tim layanan",
        driverPhone: "Kontak layanan",
        exteriorImg: `/assets/popup/bus${busNumber === 2 ? 2 : 1}_exterior.webp`,
        interiorImg: `/assets/popup/bus${busNumber === 2 ? 2 : 1}_interior.webp`,
      };
    })
    .sort((a, b) => a.busNumber - b.busNumber);
}

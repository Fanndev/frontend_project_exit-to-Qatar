import { readData } from "../teamData";
import type { HotelRequest } from "./hotelApi";
import {
  hotelMeta,
  hotelQuery,
  hotelTransferInput,
  readHotelOptions,
  readHotelPage,
  readHotelSummary,
  readMonitorRental,
  readMonitorStay,
  type HotelFilters,
  type MonitorRental,
  type MonitorStay,
} from "./hotelWorkspaceData";

const root = "/v1/admin/reports/hotel/";
const id = (value: number) => {
  if (!Number.isSafeInteger(value) || value < 1)
    throw new Error("ID Hotel tidak valid.");
  return value;
};
export function createHotelWorkspaceApi(request: HotelRequest) {
  return {
    rentals: async (filters: HotelFilters) =>
      readHotelPage(
        await request("get", `${root}rentals/`, undefined, hotelQuery(filters)),
        readMonitorRental,
      ),
    stays: async (filters: HotelFilters, rentalId?: number) =>
      readHotelPage(
        await request("get", `${root}stays/`, undefined, {
          ...hotelQuery(filters),
          ...(rentalId ? { rental_id: id(rentalId) } : {}),
        }),
        readMonitorStay,
      ),
    summary: async (filters: HotelFilters, rentalId?: number) =>
      readHotelSummary(
        await request("get", `${root}summary/`, undefined, {
          ...hotelQuery(filters, false),
          ...(rentalId ? { rental_id: id(rentalId) } : {}),
        }),
      ),
    options: async () =>
      readHotelOptions(await request("get", `${root}options/`)),
    rental: async (rentalId: number) => {
      const value = await request("get", `${root}rentals/${id(rentalId)}/`);
      return { data: readMonitorRental(readData(value)), ...hotelMeta(value) };
    },
    stay: async (stayId: number) => {
      const value = await request("get", `${root}stays/${id(stayId)}/`);
      return { data: readMonitorStay(readData(value)), ...hotelMeta(value) };
    },
    targets: async (
      stayId: number,
      filters: { page: number; search?: string; hotel?: string },
    ) =>
      readHotelPage(
        await request(
          "get",
          `${root}stays/${id(stayId)}/transfer-options/`,
          undefined,
          hotelQuery(filters),
        ),
        readMonitorRental,
      ),
    transfer: async (
      stay: MonitorStay,
      target: MonitorRental,
      requestId: string,
    ) => {
      const input = hotelTransferInput(stay, target, requestId);
      const value = await request(
        "post",
        `${root}stays/${id(stay.id)}/transfer/`,
        input,
      );
      const data = readData(value) as {
        stay?: unknown;
        replayed?: unknown;
        transfer?: { request_id?: unknown };
      };
      if (
        !data ||
        typeof data.replayed !== "boolean" ||
        data.transfer?.request_id !== requestId
      )
        throw new Error(
          "Hasil pindah belum terverifikasi. Periksa penempatan atau coba lagi dengan pilihan yang sama.",
        );
      return {
        data: { stay: readMonitorStay(data.stay), replayed: data.replayed },
        ...hotelMeta(value),
      };
    },
  };
}

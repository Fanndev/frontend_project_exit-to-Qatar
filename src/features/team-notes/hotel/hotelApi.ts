import { readData, readPage, readReport } from "../teamData";
import { readRental, readStay, type hotelInput } from "./hotelData";
import { createHotelWorkspaceApi } from "./hotelWorkspaceApi";

export type HotelRequest = (
  method: "get" | "post" | "patch",
  url: string,
  data?: unknown,
  params?: Record<string, string | number | boolean>,
) => Promise<unknown>;
const root = "/v1/admin/reports/hotel/";
// Uses the existing session/abort guarded request; never a second Axios client.
export function createHotelApi(request: HotelRequest) {
  return {
    monitor: createHotelWorkspaceApi(request),
    rentals: async (search: string, page: number) =>
      readPage(
        await request("get", `${root}rentals/`, undefined, {
          search,
          page,
          page_size: 12,
        }),
        readRental,
      ),
    rental: async (id: number) =>
      readRental(readData(await request("get", `${root}rentals/${id}/`))),
    stays: async (rental: number, page: number) =>
      readPage(
        await request("get", `${root}stays/`, undefined, {
          rental_id: rental,
          page,
          page_size: 25,
        }),
        readStay,
      ),
    save: async (input: ReturnType<typeof hotelInput>) => {
      const data = readData(
        await request("post", `${root}submissions/`, input),
      ) as { report?: unknown };
      const report = readReport(data?.report);
      if (report.report_type !== "hotel" || report.schema_version !== 2)
        throw new Error(
          "Hasil simpan Hotel belum dapat diverifikasi. Jangan membuat input baru; coba kembali dengan isian yang sama.",
        );
      return report;
    },
  };
}

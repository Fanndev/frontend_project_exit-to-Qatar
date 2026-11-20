import {
  readData,
  readPage,
  readPackageData,
  readPackagePage,
  readReport,
  type TeamRole,
} from "../teamData";
import {
  readAssignment,
  readBus,
  readContext,
  readEditorPackage,
  structuredInput,
  type Draft,
  type Format,
  type StructuredInput,
} from "./editorData";
import { readFieldInvoice, readFieldCashScope, readFieldPaymentSource } from "./fieldPaymentData";
import { readReportIdentity } from "../../../utils/reportFormats";

type Request = (
  method: "get" | "post" | "patch",
  url: string,
  data?: unknown,
  params?: Record<string, string | number | boolean>,
) => Promise<unknown>;
// All operations pass through the existing identity/abort guarded team request.
export function createEditorApi(request: Request, role: TeamRole, userId: number) {
  async function allPages<T>(
    url: string,
    read: (value: unknown) => T,
    filters = {},
    readResponse = readPage<T>,
  ) {
    const items: T[] = [];
    let page = 1,
      pages = 1;
    do {
      const result = readResponse(
        await request("get", url, undefined, {
          ...filters,
          page,
          page_size: 100,
        }),
        read,
      );
      items.push(...result.items);
      pages = result.pages;
      page++;
    } while (page <= pages);
    return items;
  }
  return {
    paymentSource: async (packageId: number, invoiceId: number, paymentId: number) =>
      readFieldPaymentSource(readData(await request("get", `/v1/admin/reports/finance-transactions/payment:${paymentId}/`)), packageId, invoiceId, paymentId),
    invoices: async (packageId: number, search: string, page: number) =>
      readPage(await request("get", "/v1/invoice/", undefined, { jamaah__package: packageId, search, page, page_size: 12 }),
        value => readFieldInvoice(value, packageId)),
    invoice: async (packageId: number, invoiceId: number) => {
      const invoice = readFieldInvoice(await request("get", `/v1/invoice/${invoiceId}/`), packageId);
      if (invoice.id !== invoiceId) throw new Error("Identitas invoice tidak sesuai.");
      return invoice;
    },
    cashBalance: async (packageId: number, asOf: string) =>
      readFieldCashScope(readData(await request("get", "/v1/admin/reports/finance-transactions/cash-balance/", undefined,
        { package_id: packageId, as_of: asOf })), packageId, asOf),
    replayFinance: async (input: StructuredInput) => {
      if (input.input_version !== 2 || !input.request_id || !["field_1", "field_2"].includes(input.report_type))
        throw new Error("Identitas percobaan simpan tidak tersedia.");
      return readReport(readData(await request("post", "/v1/admin/reports/team-reports/", structuredClone(input))));
    },
    identity: async () => readReportIdentity(await request("get", "/v1/accounts/me/"), userId, role),
    catalog: async () => {
      const assignments =
        role === "staff"
          ? await allPages(
              "/v1/admin/reports/report-assignments/",
              readAssignment,
            )
          : [];
      const packages =
        role === "staff"
          ? await Promise.all(
              [
                ...new Set(
                  assignments.filter((a) => a.is_active).map((a) => a.package),
                ),
              ].map(async (id) =>
                readEditorPackage(
                  readPackageData(await request("get", `/v1/paket/${id}/`)),
                ),
              ),
            )
          : await allPages(
              "/v1/paket/",
              readEditorPackage,
              {
                is_archived: false,
              },
              readPackagePage,
            );
      return {
        assignments,
        packages: [
          ...new Map(
            packages.filter((p) => !p.is_archived).map((p) => [p.id, p]),
          ).values(),
        ],
      };
    },
    buses: async (packageId: number) =>
      (
        await allPages(
          "/v1/bus/",
          (value) => {
            if ((value as { package?: unknown })?.package !== packageId)
              throw new Error("Data bus tidak sesuai paket.");
            return readBus(value);
          },
          { package: packageId },
        )
      ).filter((bus) => bus.status !== "cancelled"),
    context: async (packageId: number, kind: Format, bus: string) =>
      readContext(
        readData(
          await request("get", "/v1/admin/reports/report-context/", undefined, {
            package_id: packageId,
            report_type: kind,
            ...(bus ? { bus_id: Number(bus) } : {}),
          }),
        ),
        packageId,
        kind,
        bus,
      ),
    save: async (
      packageId: number,
      kind: Format,
      date: string,
      draft: Draft,
      token?: string,
    ) =>
      readReport(
        readData(
          await request(
            "post",
            "/v1/admin/reports/team-reports/",
            structuredInput(packageId, kind, date, draft, token),
          ),
        ),
      ),
  };
}

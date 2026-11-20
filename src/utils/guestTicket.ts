interface TicketInvoice {
  id: number;
  invoice_number?: string;
  status?: string;
  jamaah_id?: number;
}
interface TicketPerson {
  id: number;
  package?: number | { id: number };
  status?: string;
  qr_token?: string | null;
  invoice?: TicketInvoice | null;
}
export function ticketAvailability(
  person: TicketPerson,
  selectedPackageId: number,
  invoice?: TicketInvoice | null,
) {
  const packageId =
    typeof person.package === "number" ? person.package : person.package?.id;
  const samePackage = packageId === selectedPackageId;
  const ownerInvoice =
    invoice &&
    (invoice.jamaah_id === person.id ||
      (invoice.id === person.invoice?.id &&
        invoice.invoice_number === person.invoice?.invoice_number))
      ? invoice
      : person.invoice;
  const eligible =
    samePackage &&
    ["registered", "active", "departed"].includes(person.status ?? "") &&
    ownerInvoice?.status === "fully_paid" &&
    typeof person.qr_token === "string" &&
    !!person.qr_token.trim() &&
    person.qr_token !== "PENDING";
  return {
    eligible,
    label: eligible
      ? "Siap check-in"
      : person.status === "returned"
        ? "Perjalanan selesai"
        : ["cancelled", "rejected", "blacklist"].includes(person.status ?? "")
          ? "Tidak aktif"
          : "Menunggu verifikasi",
  };
}

import AdminLayout from "../../../../layouts/AdminLayout";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../../components/ui/dialog";

import { useShallow } from "zustand/shallow";
import { useEffect } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";

import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import { Pencil, Trash } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { formatDate } from "../../../../utils/formatDate";
import type { Invoice } from "../../../../types/invoice";
import useInvoiceStore from "../../../../stores/invoiceStore";

const handleBulkStatusUpdate = async (items: Invoice[], newStatus: string) => {
  const ids = items.map((i) => i.id);

  try {
    // Contoh panggil API patch masal
    await fetch("/api/staff/bulk-update", {
      method: "PATCH",
      body: JSON.stringify({ ids, status: newStatus }),
    });
    toast.success(`${ids.length} Service berhasil diupdate ke ${newStatus}`);
    // Refresh data Anda di sini
  } catch (err) {
    toast.error("Gagal update masal");
  }
};

const myBulkActions: BulkAction<Invoice>[] = [
  {
    label: "Set Aktif",
    onAction: (items: any) => handleBulkStatusUpdate(items, "Active"),
  },
  {
    label: "Set Non-Aktif",
    onAction: (items: any) => handleBulkStatusUpdate(items, "Inactive"),
  },
  {
    label: "Hapus Permanen",
    onAction: (items: any) =>
      console.log(
        "Hapus banyak ID:",
        items.map((i: any) => i.id),
      ),
  },
];

export default async function AdminInvoicePage() {
  const navigate = useNavigate();

  const { invoices, getAllData, deleteData } = useInvoiceStore(
    useShallow((state) => ({
      invoices: state.invoices,
      isLoading: state.isLoading,
      isError: state.isError,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  const invoiceCollumn: ColumnConfig<any>[] = [
    { key: "invoice_number", label: "Number" },
    { key: "jamaah_name", label: "Jamaah" },
    { key: "package_name", label: "Paket" },
    {
      key: "total_amount",
      label: "Total Tagihan",
      render: (item) => formatRupiah(item.price),
    },
    {
      key: "dp_amount",
      label: "DP Tagihan",
      render: (item) => (item ? formatRupiah(item.price) : "-"),
    },
    {
      key: "remaining_amount",
      label: "Sisa Tagihan",
      render: (item) => {
        const dd = new Date(item.departure_date);
        const now = new Date();

        return (
          <p className={dd < now ? `text-red-400` : "`"}>
            {formatDate(item.departure_date)}
          </p>
        );
      },
    },
    { key: "due_date", label: "Tenggat Tagihan" },

    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-2">
          <Button
            className="bg-white shadow-xl border border-slate-200"
            onClick={() => {
              navigate(`/admin/invoices/form?id=${item.id}`);
            }}
          >
            <Pencil className="text-blue-500" />
          </Button>
          <Dialog>
            <DialogTrigger className="bg-white shadow-xl border border-slate-200 p-2">
              <Trash className="text-red-500 size-5 " />
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-3xl">
                  Hapus data Tagihan?
                </DialogTitle>
                <DialogDescription>
                  Data Tagihan "{item.name}" akan dihapus
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose>Batal</DialogClose>
                <Button
                  onClick={async () => {
                    await deleteData(item.id);
                  }}
                >
                  Hapus Data
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      ),
    },
  ];

  useEffect(() => {
    if (invoices.length <= 0) getAllData();
  }, []);

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">
          <h1>
            Data{" "}
            {location.pathname.split("/")[2].charAt(0).toUpperCase() +
              location.pathname.split("/")[2].slice(1)}
          </h1>
          {invoices.length <= 0 ? (
            "Tidak Ada Data"
          ) : (
            <MyTable
              columns={invoiceCollumn}
              data={invoices}
              bulkActions={myBulkActions}
              formURL="/admin/services/form"
            />
          )}
        </div>{" "}
        <MyPagination items={[1, 2, 3]} prevUrl="" nextUrl="" />
      </AdminLayout>
    </>
  );
}

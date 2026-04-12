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
import { useEffect, useState } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";

import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import { CircleX, ListFilterIcon, Pencil, Trash } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { formatRupiah } from "../../../../utils/formatRupiah";
import type { Invoice } from "../../../../types/invoice";
import useInvoiceStore from "../../../../stores/invoiceStore";
import {
  MultiActionButton,
  type ActionItem,
} from "../../../../components/Multiaction";

const handleBulkStatusUpdate = async (items: Invoice[], newStatus: string) => {
  const payload = items.map((i) => ({ id: i.id, status: newStatus }));

  try {
    await useInvoiceStore.getState().bulkUpdateData(payload);
    toast.success(`${items.length} Tagihan berhasil diupdate ke ${newStatus}`);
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

export default function AdminInvoicePage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { invoices, getAllData, deleteData } = useInvoiceStore(
    useShallow((state) => ({
      invoices: state.invoices,
      isLoading: state.isLoading,
      isError: state.isError,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  const [renderedData, setRenderedData] = useState<any[]>(invoices);

  const filterActions: ActionItem[] = [
    {
      label: "Hapus Filter",
      icon: <CircleX />,
      onAction: () => {
        setRenderedData(invoices);
      },
    },
  ];

  const invoiceCollumn: ColumnConfig<any>[] = [
    { key: "invoice_number", label: "Number" },
    { key: "jamaah_name", label: "Jamaah" },
    { key: "package_name", label: "Paket" },
    {
      key: "total_amount",
      label: "Total Tagihan",
      render: (item) => formatRupiah(item.total_amount),
    },
    {
      key: "dp_amount",
      label: "DP Tagihan",
      render: (item) => (item.dp_amount ? formatRupiah(item.dp_amount) : "-"),
    },
    {
      key: "remaining_amount",
      label: "Sisa Tagihan",
      render: (item) => formatRupiah(item.remaining_amount || 0),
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
                <DialogHeader>
                  <DialogTitle className="text-3xl">
                    Hapus data Tagihan?
                  </DialogTitle>
                  <DialogDescription>
                    Data Tagihan "{item.invoice_number}" akan dihapus
                  </DialogDescription>
                </DialogHeader>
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
    if (invoices.length <= 0) getAllData().then();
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
          <div className="flex justify-end py-2 gap-2">
            <input
              onChange={(e) => {
                const filteredData = invoices.filter((item) =>
                  item.invoice_number.toString().includes(e.target.value),
                );
                setRenderedData(filteredData);
                console.log(e.target.value);
                console.log(renderedData);
              }}
              placeholder="Search Data"
            />
            <MultiActionButton
              icon={<ListFilterIcon />}
              label="Filter"
              actions={filterActions}
            />
          </div>
          <MyTable
            columns={invoiceCollumn}
            data={
              renderedData.length === 0 && invoices.length > 0
                ? invoices
                : renderedData
            }
            bulkActions={myBulkActions}
            formURL="/admin/invoices/form"
            searchKeys={["invoice_number", "jamaah_name"]}
            searchPlaceholder="Cari tagihan..."
            detailURL="/admin/invoices"
          />
        </div>{" "}
        <MyPagination items={[1, 2, 3]} prevUrl="" nextUrl="" />
      </AdminLayout>
    </>
  );
}

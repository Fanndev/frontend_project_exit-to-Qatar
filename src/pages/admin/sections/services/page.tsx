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
} from "./../../../../components/ui/dialog";

import { useShallow } from "zustand/shallow";
import { useEffect } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";

import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import { Pencil, Trash } from "lucide-react";
import { useNavigate } from "react-router-dom";
import useServiceStore from "../../../../stores/serviceStore";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { formatDate } from "../../../../utils/formatDate";
import type { Service } from "../../../../types/service";

const handleBulkStatusUpdate = async (items: Service[], newStatus: string) => {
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

const myBulkActions: BulkAction<Service>[] = [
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

export default async function AdminServicePage() {
  const navigate = useNavigate();

  const { services, isLoading, isError, getAllData, deleteData } =
    useServiceStore(
      useShallow((state) => ({
        services: state.services,
        isLoading: state.isLoading,
        isError: state.isError,
        getAllData: state.getAllData,
        deleteData: state.deleteData,
      })),
    );

  const serviceColumn: ColumnConfig<any>[] = [
    { key: "name", label: "name" },
    {
      key: "price",
      label: "Harga",
      render: (item) => formatRupiah(item.price),
    },
    {
      key: "dp",
      label: "DP",
      render: (item) => (item ? formatRupiah(item.price) : "-"),
    },
    {
      key: "departure_date",
      label: "Keberangkatan",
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
    { key: "quota", label: "Kuota" },
    { key: "max_bus", label: "Max Bus" },

    {
      key: "is_active",
      label: "Status",
      render: (item) =>
        item.is_active ? (
          <div className="bg-green-300 rounded-2xl text-center w-fit px-5">
            Aktif
          </div>
        ) : (
          <div className="bg-red-400 rounded-2xl text-center w-fit px-5">
            Tidak Aktif
          </div>
        ),
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-2">
          <Button
            className="bg-white shadow-xl border border-slate-200"
            onClick={() => {
              navigate(`/admin/services/form?id=${item.id}`);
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
                  Hapus data Paket?
                </DialogTitle>
                <DialogDescription>
                  Data Paket "{item.name}" akan dihapus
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
    if (services.length <= 0) getAllData();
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
          {services.length <= 0 ? (
            "Tidak Ada Data"
          ) : (
            <MyTable
              columns={serviceColumn}
              data={services}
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

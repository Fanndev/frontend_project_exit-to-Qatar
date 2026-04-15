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
import { useEffect, useState } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";

import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import {
  Check,
  CircleX,
  Eye,
  ListFilterIcon,
  Pencil,
  Trash,
  Trash2,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import useServiceStore from "../../../../stores/serviceStore";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { formatDate } from "../../../../utils/formatDate";
import type { Service } from "../../../../types/service";
import MultiActionButton, {
  type ActionItem,
} from "../../../../components/Multiaction";

const handleBulkStatusUpdate = async (items: Service[], newStatus: string) => {
  const payload = items.map((i) => ({
    id: i.id,
    is_active: newStatus === "Active",
  }));

  try {
    await useServiceStore.getState().bulkUpdateData(payload);
    toast.success(`${items.length} Service berhasil diupdate ke ${newStatus}`);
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

export default function AdminServicePage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { services, getAllData, deleteData } = useServiceStore(
    useShallow((state) => ({
      services: state.services,
      isLoading: state.isLoading,
      isError: state.isError,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  const [renderedData, setRenderedData] = useState<any[]>(services);

  const filterActions: ActionItem[] = [
    {
      label: "Hapus Filter",
      icon: <Trash2 />,
      onAction: () => {
        setRenderedData(services);
      },
    },
    {
      label: "Paket Aktif",
      icon: <Check />,
      onAction: () => {
        setRenderedData(services.filter((item) => item.is_active));
      },
    },
    {
      label: "Paket Tidak Aktif",
      icon: <CircleX />,
      onAction: () => {
        setRenderedData(services.filter((item) => !item.is_active));
      },
    },
  ];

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
          <p className={dd < now ? `text-red-400` : ""}>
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
              navigate(`/admin/services/${item.id}`);
            }}
          >
            <Eye className="text-green-500" />
          </Button>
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
    setRenderedData(services);
  }, [services]);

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
                const filteredData = services.filter((item) =>
                  item.name
                    .toLowerCase()
                    .includes(e.target.value.toLowerCase()),
                );

                setRenderedData(filteredData);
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
            columns={serviceColumn}
            data={
              renderedData.length === 0 && services.length > 0
                ? services
                : renderedData
            }
            bulkActions={myBulkActions}
            formURL="/admin/services/form"
            searchKeys={["name"]}
            searchPlaceholder="Cari paket..."
            detailURL="/admin/services"
          />
        </div>{" "}
        <MyPagination items={[1, 2, 3]} prevUrl="" nextUrl="" />
      </AdminLayout>
    </>
  );
}

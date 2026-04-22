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

  await useServiceStore.getState().bulkUpdateData(payload);
};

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

  const [renderedData, setRenderedData] = useState<any[]>([]);
  const [isFiltered, setIsFiltered] = useState(false);

  // Bulk Confirmation State
  const [bulkConfirm, setBulkConfirm] = useState<{
    open: boolean;
    type: "Active" | "Inactive" | "Delete" | null;
    items: Service[];
  }>({
    open: false,
    type: null,
    items: [],
  });

  const handleExecuteBulk = async () => {
    if (!bulkConfirm.type) return;

    if (bulkConfirm.type === "Delete") {
      await useServiceStore
        .getState()
        .bulkDeleteData(bulkConfirm.items.map((i) => i.id));
    } else {
      await handleBulkStatusUpdate(bulkConfirm.items, bulkConfirm.type);
    }

    setBulkConfirm({ open: false, type: null, items: [] });
  };

  const myBulkActions: BulkAction<Service>[] = [
    {
      label: "Set Aktif",
      onAction: (items: any) =>
        setBulkConfirm({ open: true, type: "Active", items }),
    },
    {
      label: "Set Non-Aktif",
      onAction: (items: any) =>
        setBulkConfirm({ open: true, type: "Inactive", items }),
    },
    {
      label: "Hapus Permanen",
      onAction: (items: any) =>
        setBulkConfirm({ open: true, type: "Delete", items }),
    },
  ];

  const filterActions: ActionItem[] = [
    {
      label: "Hapus Filter",
      icon: <Trash2 />,
      onAction: () => {
        setRenderedData(services);
        setIsFiltered(false);
      },
    },
    {
      label: "Paket Aktif",
      icon: <Check />,
      onAction: () => {
        setRenderedData(services.filter((item) => item.is_active));
        setIsFiltered(true);
      },
    },
    {
      label: "Paket Tidak Aktif",
      icon: <CircleX />,
      onAction: () => {
        setRenderedData(services.filter((item) => !item.is_active));
        setIsFiltered(true);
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
      render: (item) => (item.dp ? formatRupiah(item.dp) : "-"),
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
            <DialogTrigger asChild>
              <Button
                className="bg-white shadow-xl border border-slate-200"
                title={item.is_active ? "Nonaktifkan Paket" : "Aktifkan Paket"}
              >
                {item.is_active ? (
                  <CircleX className="text-orange-500" />
                ) : (
                  <Check className="text-emerald-500" />
                )}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-3xl">
                  {item.is_active ? "Nonaktifkan Paket?" : "Aktifkan Paket?"}
                </DialogTitle>
                <DialogDescription>
                  Apakah Anda yakin ingin{" "}
                  {item.is_active ? "menonaktifkan" : "mengaktifkan"} paket "
                  {item.name}"?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <DialogClose>Batal</DialogClose>
                </DialogClose>
                <DialogClose asChild>
                  <Button
                    onClick={async () => {
                      await useServiceStore.getState().updateData({
                        ...item,
                        is_active: !item.is_active,
                      });
                    }}
                  >
                    Ya, {item.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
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
    if (!isFiltered) setRenderedData(services);
  }, [services, isFiltered]);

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
            data={renderedData}
            bulkActions={myBulkActions}
            formURL="/admin/services/form"
            searchKeys={["name"]}
            searchPlaceholder="Cari paket..."
            detailURL="/admin/services"
          />

          {/* Bulk Confirmation Dialog */}
          <Dialog
            open={bulkConfirm.open}
            onOpenChange={(open) =>
              !open && setBulkConfirm((p) => ({ ...p, open: false }))
            }
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-3xl">
                  {bulkConfirm.type === "Delete"
                    ? "Hapus Permanen?"
                    : bulkConfirm.type === "Active"
                      ? "Aktifkan Paket?"
                      : "Nonaktifkan Paket?"}
                </DialogTitle>
                <DialogDescription>
                  Apakah Anda yakin ingin{" "}
                  {bulkConfirm.type === "Delete"
                    ? "menghapus permanen"
                    : bulkConfirm.type === "Active"
                      ? "mengaktifkan"
                      : "menonaktifkan"}{" "}
                  {bulkConfirm.items.length} data paket terpilih?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose
                  onClick={() =>
                    setBulkConfirm({ open: false, type: null, items: [] })
                  }
                >
                  Batal
                </DialogClose>
                <Button
                  className={
                    bulkConfirm.type === "Delete"
                      ? "bg-red-500 hover:bg-red-600"
                      : ""
                  }
                  onClick={handleExecuteBulk}
                >
                  Ya, Lanjutkan
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>{" "}
        <MyPagination items={[1, 2, 3]} prevUrl="" nextUrl="" />
      </AdminLayout>
    </>
  );
}

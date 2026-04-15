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

import useStaffStore from "../../../../stores/staffStore";
import { useShallow } from "zustand/shallow";
import { useEffect, useState } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import type { Staff } from "../../../../types/staff";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";

import MyPagination from "../../../../components/MyPagination";
import { Button } from "../../../../components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import { CircleX, Eye, ListFilterIcon, Pencil, Trash } from "lucide-react";
import useBusStore from "../../../../stores/busStore";
import type { Bus } from "../../../../types/bus";
import {
  MultiActionButton,
  type ActionItem,
} from "../../../../components/Multiaction";
import api from "../../../../services/axios";

const handleBulkStatusUpdate = async (items: Staff[], newStatus: string) => {
  const payload = items.map((i) => ({
    id: i.id,
    is_active: newStatus === "Active",
  }));

  try {
    await useStaffStore.getState().bulkUpdateData(payload);
    toast.success(`${items.length} staff berhasil diupdate ke ${newStatus}`);
  } catch (err) {
    toast.error("Gagal update masal");
  }
};

const myBulkActions: BulkAction<Bus>[] = [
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

export default function AdminBusStore() {
  const navigate = useNavigate();
  const location = useLocation();

  const { buses, getAllData, deleteData, cancelBus } = useBusStore(
    useShallow((state) => ({
      buses: state.buses,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
      cancelBus: state.cancelBus,
    })),
  );
  const [renderedData, setRenderedData] = useState(buses);
  const [cancelDialog, setCancelDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);

  const filterActions: ActionItem[] = [
    {
      label: "Hapus Filter",
      icon: <CircleX />,
      onAction: () => {
        setRenderedData(buses);
      },
    },
    {
      group: "Status",
      label: "Bus Aktif",
      icon: <CircleX />,
      onAction: async () => {
        const response = await api.get("/v1/bus/?status=active");
        setRenderedData(response.data.data);
      },
    },
    {
      group: "Status",
      label: "Bus Dibatalkan",
      icon: <CircleX />,
      onAction: async () => {
        setRenderedData(buses);
        const response = await api.get("/v1/bus/?status=cancelled");
        setRenderedData(response.data.data);
      },
    },
  ];

  const BusColumn: ColumnConfig<any>[] = [
    { key: "package_name", label: "Nama Paket" },

    {
      key: "bus_number",
      label: "Nomor Bus",
    },
    {
      key: "capacity",
      label: "Kapasitas",
    },
    {
      key: "whatsapp_group",
      label: "Group Whatsapp",
    },
    {
      key: "status",
      label: " Status",
    },
    {
      key: "current_count",
      label: " Current Count",
    },
    {
      key: "is_full",
      label: " Ketersediaan",
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-2">
          <Button
            className="bg-white shadow-xl border border-slate-200"
            onClick={() => {
              navigate(`/admin/buses/${item.id}`);
            }}
          >
            <Eye className="text-green-500" />
          </Button>
          <Button
            className="bg-white shadow-xl border border-slate-200"
            onClick={() => {
              navigate(`/admin/buses/form?id=${item.id}`);
            }}
          >
            <Pencil className="text-blue-500" />
          </Button>
          <Dialog open={cancelDialog} onOpenChange={setCancelDialog}>
            <DialogTrigger className="bg-white shadow-xl border border-slate-200 p-2">
              <CircleX className="text-red-500 size-5 " />
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-3xl">Batalkan Bus?</DialogTitle>
                <DialogDescription>
                  Data bus {item.bus_number} akan dibatalkan
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose>Batal</DialogClose>
                <Button
                  onClick={async () => {
                    await cancelBus(item.id);
                    setCancelDialog(false);
                  }}
                >
                  Batalkan Bus
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
            <DialogTrigger className="bg-white shadow-xl border border-slate-200 p-2">
              <Trash className="text-red-500 size-5 " />
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-3xl">Hapus data Bus?</DialogTitle>
                <DialogDescription>
                  Data bus {item.bus_number} akan dihapus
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
    if (buses.length <= 0) getAllData();
    setRenderedData(buses);
  }, [buses]);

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
                const filteredData = buses.filter((item) =>
                  item.bus_number.toString().includes(e.target.value),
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
            columns={BusColumn}
            data={renderedData}
            bulkActions={myBulkActions}
            formURL="/admin/buses/form"
            searchPlaceholder="Cari staff..."
            detailURL="/admin/buses"
          />
        </div>{" "}
        <MyPagination items={[1, 2, 3]} prevUrl="" nextUrl="" />
      </AdminLayout>
    </>
  );
}

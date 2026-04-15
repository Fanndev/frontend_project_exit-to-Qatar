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
import {
  Check,
  CircleX,
  Eye,
  ListFilterIcon,
  Pencil,
  Trash,
  Trash2,
} from "lucide-react";
import MultiActionButton, {
  type ActionItem,
} from "../../../../components/Multiaction";
import api from "../../../../services/axios";
import debounce from "../../../../utils/debounce";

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

const myBulkActions: BulkAction<Staff>[] = [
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

export default function AdminStaffPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { staffs, getAllData, deleteData } = useStaffStore(
    useShallow((state) => ({
      staffs: state.staffs,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );
  const [renderedData, setRenderedData] = useState<Staff[]>([]);

  const filterActions: ActionItem[] = [
    {
      label: "Hapus Filter",
      icon: <Trash2 />,
      onAction: () => {
        setRenderedData(staffs);
      },
    },
    {
      label: "Staff Aktif",
      icon: <Check />,
      onAction: () => {
        setRenderedData(staffs.filter((item) => item.is_active));
      },
      group: "Keaktifan",
    },
    {
      label: "Staff Tidak Aktif",
      icon: <CircleX />,
      onAction: () => {
        setRenderedData(staffs.filter((item) => !item.is_active));
      },
      group: "Keaktifan",
    },
  ];

  const staffColumns: ColumnConfig<any>[] = [
    { key: "username", label: "Username" },
    { key: "email", label: "Email" },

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
              navigate(`/admin/staffs/${item.id}`);
            }}
          >
            <Eye className="text-green-500" />
          </Button>
          <Button
            className="bg-white shadow-xl border border-slate-200"
            onClick={() => {
              navigate(`/admin/staffs/form?id=${item.id}`);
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
                  Hapus data staff?
                </DialogTitle>
                <DialogDescription>
                  Data staff {item.username} akan dihapus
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
    if (staffs.length <= 0) getAllData();
    setRenderedData(staffs);
  }, [staffs]);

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
              onChange={async (e) =>
                debounce(async () => {
                  const response = await api.get(
                    `/v1/jamaah/?search=${e.target.value.toLowerCase()}`,
                  );
                  console.log("call api");
                  setRenderedData(response.data.data);
                }, 1000)
              }
              placeholder="Search Data"
            />{" "}
            <MultiActionButton
              icon={<ListFilterIcon />}
              label="Filter"
              actions={filterActions}
            />
          </div>

          <MyTable
            columns={staffColumns}
            data={renderedData}
            bulkActions={myBulkActions}
            formURL="/admin/staffs/form"
            searchKeys={["username", "email"]}
            searchPlaceholder="Cari staff..."
            detailURL="/admin/staffs"
          />
        </div>{" "}
        <MyPagination items={[1, 2, 3]} prevUrl="" nextUrl="" />
      </AdminLayout>
    </>
  );
}

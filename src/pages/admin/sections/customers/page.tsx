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
import {
  CircleX,
  Eye,
  ListFilterIcon,
  Luggage,
  Pencil,
  Trash,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import useCustomerStore from "../../../../stores/customerStore";
import type { Customer } from "../../../../types/customer";
import MultiActionButton, {
  type ActionItem,
} from "../../../../components/Multiaction";
import debounce from "../../../../utils/debounce";
import api from "../../../../services/axios";

const handleBulkStatusUpdate = async (items: Customer[], newStatus: string) => {
  const payload = items.map((i) => ({
    id: i.id,
    is_active: newStatus === "Active",
  }));

  try {
    await useCustomerStore.getState().bulkUpdateData(payload);
    toast.success(`${items.length} Jamaah berhasil diupdate ke ${newStatus}`);
  } catch (err) {
    toast.error("Gagal update masal");
  }
};

const myBulkActions: BulkAction<Customer>[] = [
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

export default function AdminCustomerPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { customers, getAllData, deleteData } = useCustomerStore(
    useShallow((state) => ({
      customers: state.customers,
      isLoading: state.isLoading,
      isError: state.isError,
      getAllData: state.getAllData,
      deleteData: state.deleteData,
    })),
  );

  const [renderedData, setRenderedData] = useState<Customer[]>(customers);

  const filterActions: ActionItem[] = [
    {
      label: "Hapus Filter",
      icon: <CircleX />,
      onAction: () => {
        setRenderedData(customers);
      },
    },
    {
      label: "Berdasarkan Paket",
      icon: <Luggage />,
      onAction: () => {
        setRenderedData(
          customers.filter((item) =>
            item.full_name.toString().toLocaleLowerCase().includes("cit"),
          ),
        );
      },
    },
  ];

  const CustomerColumn: ColumnConfig<any>[] = [
    { key: "full_name", label: "Nama" },
    { key: "package_name", label: "Paket" },
    { key: "ktp_number", label: "Nomor KTP" },
    {
      key: "domicile",
      label: "Domisili",
    },
    {
      key: "profession_saudi",
      label: "Profesi",
    },

    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <div className="flex gap-2">
          <Button
            className="bg-white shadow-xl border border-slate-200"
            onClick={() => {
              navigate(`/admin/customers/${item.id}`);
            }}
          >
            <Eye className="text-green-500" />
          </Button>
          <Button
            className="bg-white shadow-xl border border-slate-200"
            onClick={() => {
              navigate(`/admin/customers/form?id=${item.id}`);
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
                  Hapus data Jamaah?
                </DialogTitle>
                <DialogDescription>
                  Data Jamaah "{item.full_name}" akan dihapus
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
    if (customers.length <= 0) getAllData();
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
              onChange={debounce(async (e) => {
                const response = await api.get(
                  `/v1/jamaah/?search=${e.target.value.toLowerCase()}`,
                );
                console.log(response.data.data);
                setRenderedData(response.data.data);
              }, 1000)}
              placeholder="Search Data"
            />
            <MultiActionButton
              icon={<ListFilterIcon />}
              label="Filter"
              actions={filterActions}
            />
          </div>

          <MyTable
            columns={CustomerColumn}
            data={
              renderedData.length === 0 && customers.length > 0
                ? customers
                : renderedData
            }
            bulkActions={myBulkActions}
            formURL="/admin/customers/form"
            detailURL="/admin/customers"
          />
        </div>{" "}
        <MyPagination items={[1, 2, 3]} prevUrl="" nextUrl="" />
      </AdminLayout>
    </>
  );
}

import AdminLayout from "../../../../layouts/AdminLayout";

import useStaffStore from "../../../../stores/staffStore";
import { useShallow } from "zustand/shallow";
import { useEffect } from "react";
import type { BulkAction, ColumnConfig } from "../../../../types/table";
import type { Staff } from "../../../../types/staff";
import { toast } from "react-toastify";
import { MyTable } from "../../../../components/MyTable";
import { Divide } from "lucide-react";

const staffColumns: ColumnConfig<any>[] = [
  { key: "username", label: "Username" },
  { key: "email", label: "Email" },

  {
    key: "is_active",
    label: "Status",
    render: (item) =>
      item ? (
        <div className="bg-green-300 rounded-2xl text-center w-fit px-5">
          Aktif
        </div>
      ) : (
        <div className="bg-red-400 rounded-2xl text-center w-fit px-5">
          Tidak Aktif
        </div>
      ),
  },
  { key: "actions", label: "Aksi" },
];

const handleBulkStatusUpdate = async (items: Staff[], newStatus: string) => {
  const ids = items.map((i) => i.id);

  try {
    // Contoh panggil API patch masal
    await fetch("/api/staff/bulk-update", {
      method: "PATCH",
      body: JSON.stringify({ ids, status: newStatus }),
    });
    toast.success(`${ids.length} staff berhasil diupdate ke ${newStatus}`);
    // Refresh data Anda di sini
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
export default async function AdminCustomerPage() {
  const { staff, getAllData } = useStaffStore(
    useShallow((state) => ({
      staff: state.staff,
      getAllData: state.getAllData,
      isLoading: state.isLoading,
    })),
  );

  useEffect(() => {
    if (staff.length <= 0) getAllData();
  });

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">
          <h1>
            Data{" "}
            {location.pathname.split("/")[2].charAt(0).toUpperCase() +
              location.pathname.split("/")[2].slice(1)}
          </h1>
          <MyTable
            columns={staffColumns}
            data={staff}
            bulkActions={myBulkActions}
          />
        </div>
      </AdminLayout>
    </>
  );
}

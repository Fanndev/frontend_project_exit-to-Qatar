import { useLocation } from "react-router-dom";
import AdminLayout from "../../../../layouts/AdminLayout";
import { columns, type Payment } from "./columns";
import { DataTable } from "./data";

export default async function AdminCustomerPage() {
  const location = useLocation();

  const data: Payment[] = [
    {
      id: "728ed52f",
      amount: 100,
      status: "pending",
      email: "m@example.com",
    },
    {
      id: "728ed52f",
      amount: 100,
      status: "pending",
      email: "m@example.com",
    },
    {
      id: "728ed52f",
      amount: 100,
      status: "pending",
      email: "m@example.com",
    },
    {
      id: "728ed52f",
      amount: 100,
      status: "pending",
      email: "m@example.com",
    },
    {
      id: "728ed52f",
      amount: 100,
      status: "pending",
      email: "m@example.com",
    },
  ];
  return (
    <>
      <AdminLayout>
        <p>{location.pathname}</p>
        <h1>{location.pathname.split("/")[2].toUpperCase()} PAGE</h1>
        <div className="container mx-auto py-10">
          <DataTable columns={columns} data={data} />
        </div>
      </AdminLayout>
    </>
  );
}

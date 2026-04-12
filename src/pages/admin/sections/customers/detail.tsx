import {
  BaggageClaim,
  DollarSign,
  FileDigit,
  GroupIcon,
  IdCard,
  MapPinHouse,
  ToolboxIcon,
  User,
} from "lucide-react";
import type { DetailConfig } from "../../../../components/DetailPage";
import DynamicDetailPage from "../../../../components/DetailPage";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useShallow } from "zustand/shallow";
import useServiceStore from "../../../../stores/serviceStore";
import { formatRupiah } from "../../../../utils/formatRupiah";
import useCustomerStore from "../../../../stores/customerStore";

export default function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState({});

  const { customers } = useCustomerStore(
    useShallow((state) => ({
      customers: state.customers,
    })),
  );

  useEffect(() => {
    setCustomer(
      customers.find((item: any) => {
        console.log("item", item);
        if (item.id == id) return item;
      }) ?? {},
    );
  }, []);

  const customerConfig: DetailConfig[] = [
    {
      key: "id",
      label: "ID",
      type: "string",
      icon: <IdCard size={16} />,
    },
    {
      key: "full_name",
      label: "Full Name",
      type: "string",
      icon: <User size={16} />,
    },
    {
      key: "ktp_number",
      label: "Nomor KTP",
      type: "string",
      icon: <FileDigit size={16} />,
    },
    {
      key: "domicile",
      label: "Domisili",
      type: "string",
      icon: <MapPinHouse size={16} />,
    },
    {
      key: "profession_saudi",
      label: "Profesi Saudi",
      type: "string",
      icon: <ToolboxIcon size={16} />,
    },

    { key: "package", label: "Paket", type: "string" },
    { key: "invoice_number", label: "No. Tagihan", type: "string" },
    { key: "invoice_status", label: "Status Tagihan", type: "string" },
    { key: "bus", label: "Bus", type: "string" },
    { key: "bus_number", label: "Nomor Bus", type: "string" },
  ];

  return (
    <DynamicDetailPage
      data={customer}
      config={customerConfig}
      title={"Data Customer"}
      imageKey="hero_image"
    />
  );
}

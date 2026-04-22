import {
  FileDigit,
  IdCard,
  MapPinHouse,
  ToolboxIcon,
  User,
} from "lucide-react";
import type { DetailConfig } from "../../../../components/DetailPage";
import DynamicDetailPage from "../../../../components/DetailPage";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../../../services/axios";

export default function CustomerDetail() {
  const { id } = useParams();

  const [data, setData] = useState({});

  useEffect(() => {
    api.get(`/v1/jamaah/${id}`).then((res) => setData(res.data));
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

    { key: "phone", label: "Nomor Handphone", type: "string" },
    { key: "email", label: "Email", type: "string" },
    {
      key: "profession_saudi",
      label: "Profesi Saudi",
      type: "string",
      icon: <ToolboxIcon size={16} />,
    },

    { key: "package_name", label: "Paket", type: "string" },
    { key: "package_departure_date", label: "Keberangkatan", type: "date" },
    { key: "invoice_number", label: "No. Tagihan", type: "string" },
    { key: "invoice_status", label: "Status Tagihan", type: "string" },
    { key: "bus", label: "Bus", type: "string" },
    { key: "bus_number", label: "Nomor Bus", type: "string" },
    { key: "ktp_photo", label: "KTP Photo", type: "image" },
    { key: "passport_photo", label: "Passport Photo", type: "image" },
  ];

  return (
    <DynamicDetailPage
      data={data}
      config={customerConfig}
      title={"Data Customer"}
      imageKey="hero_image"
    />
  );
}

import {
  AtSign,
  BaggageClaim,
  DollarSign,
  GroupIcon,
  IdCard,
  PersonStanding,
  Twitch,
} from "lucide-react";
import type { DetailConfig } from "../../../../components/DetailPage";
import DynamicDetailPage from "../../../../components/DetailPage";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useShallow } from "zustand/shallow";
import useServiceStore from "../../../../stores/serviceStore";
import { formatRupiah } from "../../../../utils/formatRupiah";

export default function StaffDetail() {
  const { id } = useParams();
  const [service, setService] = useState({});

  const { services } = useServiceStore(
    useShallow((state) => ({
      services: state.services,
    })),
  );

  useEffect(() => {
    setService(
      services.find((item: any) => {
        console.log("item", item);
        if (item.id == id) return item;
      }) ?? {},
    );
  }, []);

  const ServiceConfig: DetailConfig[] = [
    {
      key: "id",
      label: "ID",
      type: "string",
      icon: <IdCard size={16} />,
    },
    {
      key: "name",
      label: "Name",
      type: "string",
      icon: <BaggageClaim size={16} />,
    },
    {
      key: "group",
      label: "Group",
      type: "string",
      icon: <GroupIcon size={16} />,
    },
    {
      key: "price",
      label: "Price",
      type: "string",
      icon: <DollarSign size={16} />,
      render: (item) => formatRupiah(item),
    },
    { key: "dp", label: "DP", type: "string" },
    { key: "departure_date", label: "Keberangakatan", type: "date" },
    { key: "quota", label: "Kuota", type: "string" },
    { key: "max_bus", label: "Max Bus", type: "string" },
    { key: "whatsapp_group", label: "Whatsapp Group", type: "string" },
    { key: "bus_count", label: "Bus Count", type: "string" },
    {
      key: "terms_and_conditions",
      label: "Syarat dan Ketentuan",
      type: "text",
    },
    { key: "is_active", label: "Keaktifan", type: "boolean" },
  ];

  return (
    <DynamicDetailPage
      data={service}
      config={ServiceConfig}
      title={"Data Service"}
      imageKey="hero_image"
    />
  );
}

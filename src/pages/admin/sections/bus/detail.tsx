import {
  Package,
  Hash,
  Users,
  MessageCircle,
  Activity,
  UserCheck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { DetailConfig } from "../../../../components/DetailPage";
import DynamicDetailPage from "../../../../components/DetailPage";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useShallow } from "zustand/shallow";
import useBusStore from "../../../../stores/busStore";

export default function BusDetail() {
  const { id } = useParams();
  const [data, setData] = useState<any>({});

  const { buses } = useBusStore(
    useShallow((state) => ({
      buses: state.buses,
    })),
  );

  useEffect(() => {
    const foundBus = buses.find((item: any) => item.id == id);
    if (foundBus) {
      setData(foundBus);
    }
  }, [id, buses]);

  const busConfig: DetailConfig[] = [
    {
      key: "package_name",
      label: "Paket",
      type: "string",
      icon: <Package size={16} />,
    },
    {
      key: "bus_number",
      label: "Nomor Bus",
      type: "string",
      icon: <Hash size={16} />,
    },
    {
      key: "capacity",
      label: "Kapasitas",
      type: "string",
      icon: <Users size={16} />,
    },
    {
      key: "current_count",
      label: "Terisi",
      type: "string",
      icon: <UserCheck size={16} />,
      render: (val) => `${val} Orang`,
    },
    {
      key: "whatsapp_group",
      label: "Group Whatsapp",
      type: "string",
      icon: <MessageCircle size={16} />,
      render: (val) =>
        val ? (
          <a href={val} target="_blank" className="text-blue-500 underline">
            Buka Link Group
          </a>
        ) : (
          "-"
        ),
    },
    {
      key: "status",
      label: "Status Operasional",
      type: "boolean",
      icon: <Activity size={16} />,
      render: (val) =>
        val ? (
          <span className="text-green-600 font-medium">Aktif</span>
        ) : (
          <span className="text-red-600 font-medium">Non-Aktif</span>
        ),
    },
    {
      key: "is_full",
      label: "Status Ketersediaan",
      type: "boolean",
      icon: <CheckCircle2 size={16} />,
      render: (val) =>
        val ? (
          <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs">
            Penuh
          </span>
        ) : (
          <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
            Tersedia
          </span>
        ),
    },
  ];

  return (
    <DynamicDetailPage
      data={data}
      config={busConfig}
      title={`Detail Bus: ${data.bus_number || ""}`}
      imageKey="hero_image"
    />
  );
}

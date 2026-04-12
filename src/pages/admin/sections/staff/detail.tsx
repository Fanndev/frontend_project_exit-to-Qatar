import { AtSign, MapPin, PersonStanding, Twitch } from "lucide-react";
import type { DetailConfig } from "../../../../components/DetailPage";
import DynamicDetailPage from "../../../../components/DetailPage";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import useStaffStore from "../../../../stores/staffStore";
import { useShallow } from "zustand/shallow";

export default function StaffDetail() {
  const { id } = useParams();
  const [staff, setStaff] = useState({});

  const { staffs } = useStaffStore(
    useShallow((state) => ({
      staffs: state.staffs,
    })),
  );

  useEffect(() => {
    setStaff(
      staffs.find((item: any) => {
        console.log("item", item);
        if (item.id == id) return item;
      }) ?? {},
    );
  }, []);

  const staffConfig: DetailConfig[] = [
    {
      key: "username",
      label: "Username",
      type: "string",
      icon: <Twitch size={16} />,
    },
    {
      key: "email",
      label: "Email",
      type: "string",
      icon: <AtSign size={16} />,
    },
    {
      key: "role",
      label: "Role",
      type: "string",
      icon: <PersonStanding size={16} />,
    },
    { key: "is_active", label: "Keaktifan", type: "boolean" },
  ];

  return (
    <DynamicDetailPage
      data={staff}
      config={staffConfig}
      title={"Data Staff"}
      imageKey="hero_image"
    />
  );
}

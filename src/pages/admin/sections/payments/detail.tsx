import {
  BadgePercent,
  Bus,
  CalendarClock,
  CreditCard,
  Fingerprint,
  Hash,
  Luggage,
  PlaneTakeoff,
  QrCode,
  Receipt,
  User,
  Wallet,
} from "lucide-react";
import type { DetailConfig } from "../../../../components/DetailPage";
import DynamicDetailPage from "../../../../components/DetailPage";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { formatRupiah } from "../../../../utils/formatRupiah";
import useInvoiceStore from "../../../../stores/invoiceStore";

export default function InvoiceDetail() {
  const { id } = useParams();
  const [data, setData] = useState({});

  const invoices = useInvoiceStore((state) => state.invoices);

  useEffect(() => {
    setData(
      invoices.find((item: any) => {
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
      icon: <Fingerprint size={16} />, // Lebih unik untuk ID sistem
    },
    {
      key: "invoice_number",
      label: "Nomor Tagihan",
      type: "string",
      icon: <Hash size={16} />, // Simbol nomor/hash
    },
    {
      key: "jamaah_name",
      label: "Jamaah",
      type: "string",
      icon: <User size={16} />, // Standar untuk profil orang
    },
    {
      key: "jamaah_ktp",
      label: "No Identitas Jamaah",
      type: "string",
      icon: <CreditCard size={16} />, // Representasi kartu identitas
    },
    {
      key: "package_name",
      label: "Paket",
      type: "string",
      icon: <Luggage size={16} />, // Visualisasi paket/box
    },
    {
      key: "package_departure_date",
      label: "Keberangkatan",
      type: "date",
      icon: <PlaneTakeoff size={16} />, // Spesifik untuk keberangkatan (travel)
    },
    {
      key: "total_amount",
      label: "Total Tagihan",
      type: "string",
      icon: <Wallet size={16} />, // Dompet untuk total uang
      render: (item) => formatRupiah(item),
    },
    {
      key: "dp_amount",
      label: "DP",
      type: "string",
      icon: <BadgePercent size={16} />, // Menunjukkan pembayaran sebagian/persentase
      render: (item) => formatRupiah(item),
    },
    {
      key: "remaining_amount",
      label: "Sisa Tagihan",
      type: "string",
      icon: <Receipt size={16} />, // Nota/sisa yang harus dibayar
      render: (item) => formatRupiah(item),
    },
    {
      key: "status",
      label: "Bus Status",
      type: "string",
      icon: <Bus size={16} />, // Sesuai label Bus Status
    },
    {
      key: "due_date",
      label: "Tenggat Waktu",
      type: "date",
      icon: <CalendarClock size={16} />, // Kalender dengan penekanan waktu/deadline
    },
    {
      key: "qr_code",
      label: "Kode QR",
      type: "string",
      icon: <QrCode size={16} />, // Sangat spesifik untuk QR
    },
  ];

  return (
    <DynamicDetailPage
      data={data}
      config={ServiceConfig}
      title={"Data Tagihan"}
      imageKey="hero_image"
    />
  );
}

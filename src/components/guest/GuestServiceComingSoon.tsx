import GuestPageHero from "./GuestPageHero";

export default function GuestServiceComingSoon({ name }: { name: string }) {
  return (
    <main className="min-h-dvh bg-brand-bg">
      <GuestPageHero
        activeKey="jadwal-bus"
        eyebrow="Segera hadir"
        title={name}
        description="Layanan ini sedang dipersiapkan dan belum tersedia untuk pemesanan."
        backTo="/jadwal-bus"
        backLabel="Lihat layanan yang tersedia"
      />
    </main>
  );
}

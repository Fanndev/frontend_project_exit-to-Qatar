import { toast } from "react-toastify";

export interface TicketData {
  fullName: string;
  packageName: string;
  passportNumber: string;
  busNumber?: string | number | null;
  seatNumber?: string | number | null;
}

/**
 * Utility to render a premium styled ticket with QR code onto a canvas
 * and trigger a browser download.
 */
export const downloadTicketImage = (svgElementId: string, data: TicketData): Promise<void> => {
  return new Promise((resolve, reject) => {
    const svg = document.getElementById(svgElementId);
    if (!svg) {
      toast.error("QR Code tidak ditemukan.");
      reject(new Error("SVG element not found"));
      return;
    }

    try {
      const svgData = new XMLSerializer().serializeToString(svg);
      
      // Create the canvas at native template dimensions
      const canvas = document.createElement("canvas");
      canvas.width = 1129;
      canvas.height = 1600;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context not available"));
        return;
      }

      // Load template image
      const templateImg = new Image();
      templateImg.src = "/images/ticket_template.png";

      templateImg.onload = () => {
        // Draw background template image at native size
        ctx.drawImage(templateImg, 0, 0, 1129, 1600);

        // Load QR Code SVG
        const qrImg = new Image();
        qrImg.onload = () => {
          // 1. Draw QR Code centered inside the white gold-bordered frame (frame y: 636 to 944, x: 396 to 734)
          // QR Code size 300x300, centered
          ctx.drawImage(qrImg, 415, 640, 300, 300);

          // 2. Draw Customer Name centered inside the navy capsule (capsule y: 1005 to 1065)
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 30px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText((data.fullName || "").toUpperCase(), 585, 1035);

          // 3. Draw Dynamic Details next to icons (X: 355)
          ctx.textAlign = "left";
          ctx.textBaseline = "alphabetic";
          ctx.fillStyle = "#111111";
          ctx.font = "bold 26px Inter, sans-serif";

          // Row 1: Paket (Value Y: 1160)
          ctx.fillText(data.packageName, 355, 1160);

          // Row 2: Nomor Paspor (Value Y: 1245)
          ctx.fillText(data.passportNumber, 355, 1245);

          // Row 3: Bus / Kursi (Value Y: 1337)
          const busVal = (data.busNumber || data.seatNumber)
            ? `${data.busNumber || "-"} — KURSI: ${data.seatNumber || "-"}`
            : "-";
          ctx.fillText(busVal, 355, 1337);

          // 4. Draw Printed Date (Value X: 230, Y: 1445)
          ctx.fillStyle = "#111111";
          ctx.font = "bold 22px Inter, sans-serif";
          ctx.fillText(new Date().toLocaleDateString('id-ID'), 230, 1445);

          // Trigger download
          const pngUrl = canvas.toDataURL("image/png");
          const downloadLink = document.createElement("a");
          downloadLink.href = pngUrl;
          downloadLink.download = `QR_Checkin_${data.fullName.replace(/\s+/g, '_') || 'jamaah'}.png`;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          downloadLink.remove();

          resolve();
        };
        qrImg.onerror = () => {
          toast.error("Gagal memuat QR Code.");
          reject(new Error("QR image load failed"));
        };
        qrImg.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
      };

      templateImg.onerror = () => {
        console.error("Gagal memuat template gambar tiket di /images/ticket_template.png");
        toast.error("Template gambar tiket tidak ditemukan. Pastikan file ticket_template.png sudah ada di folder public/images/");
        reject(new Error("Template image load failed"));
      };

    } catch (err) {
      console.error(err);
      toast.error("Gagal mendownload QR Code.");
      reject(err);
    }
  });
};

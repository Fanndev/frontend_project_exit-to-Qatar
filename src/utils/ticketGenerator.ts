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
export const downloadTicketImage = (svgElementId: string, data: TicketData) => {
  const svg = document.getElementById(svgElementId);
  if (!svg) {
    toast.error("QR Code tidak ditemukan.");
    return;
  }

  try {
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 900;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Helper to draw rounded rectangles
    const drawRoundedRect = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      width: number,
      height: number,
      radius: number,
      fill = true,
      stroke = false
    ) => {
      c.beginPath();
      c.moveTo(x + radius, y);
      c.lineTo(x + width - radius, y);
      c.quadraticCurveTo(x + width, y, x + width, y + radius);
      c.lineTo(x + width, y + height - radius);
      c.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
      c.lineTo(x + radius, y + height);
      c.quadraticCurveTo(x, y + height, x, y + height - radius);
      c.lineTo(x, y + radius);
      c.quadraticCurveTo(x, y, x + radius, y);
      c.closePath();
      if (fill) c.fill();
      if (stroke) c.stroke();
    };

    // Draw card background with rounded corners
    ctx.save();
    ctx.fillStyle = "#ffffff";
    drawRoundedRect(ctx, 0, 0, 600, 900, 30, true, false);
    ctx.clip(); // Clip everything inside the rounded card border

    // 1. Draw Navy Header Area
    const headerGrad = ctx.createLinearGradient(0, 0, 0, 180);
    headerGrad.addColorStop(0, "#0a1d37");
    headerGrad.addColorStop(1, "#051021");
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, 600, 180);

    // Draw Gold bottom border of header with elegant center point shape
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 180);
    ctx.lineTo(260, 180);
    ctx.lineTo(300, 195);
    ctx.lineTo(340, 180);
    ctx.lineTo(600, 180);
    ctx.stroke();

    // Fill white shapes on left and right borders of header to match the geometric template
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, 180);
    ctx.lineTo(100, 205);
    ctx.lineTo(0, 230);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(600, 180);
    ctx.lineTo(500, 205);
    ctx.lineTo(600, 230);
    ctx.closePath();
    ctx.fill();

    // Draw thin Gold lines along the side triangles
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 180);
    ctx.lineTo(100, 205);
    ctx.lineTo(0, 230);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(600, 180);
    ctx.lineTo(500, 205);
    ctx.lineTo(600, 230);
    ctx.stroke();

    // Draw Misykat Group Gold Logo Dome at the center of header
    ctx.fillStyle = "#d4af37";
    // Dome top
    ctx.beginPath();
    ctx.moveTo(300, 40);
    ctx.quadraticCurveTo(325, 60, 335, 95);
    ctx.lineTo(265, 95);
    ctx.quadraticCurveTo(275, 60, 300, 40);
    ctx.closePath();
    ctx.fill();

    // Draw a small diamond inside/above the dome
    ctx.fillStyle = "#051021";
    ctx.beginPath();
    ctx.moveTo(300, 72);
    ctx.lineTo(308, 80);
    ctx.lineTo(300, 88);
    ctx.lineTo(292, 80);
    ctx.closePath();
    ctx.fill();

    // Dome bottom arch line
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(260, 100);
    ctx.lineTo(340, 100);
    ctx.stroke();

    // Write "Misykat" in gold serif
    ctx.fillStyle = "#e5c158";
    ctx.font = "bold 32px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Misykat", 300, 138);

    // Write "Group" in smaller gold sans-serif under it
    ctx.fillStyle = "#d4af37";
    ctx.font = "14px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Group", 370, 150);

    // 2. Draw Title Info below header
    ctx.textAlign = "center";
    ctx.fillStyle = "#0a1d37";
    ctx.font = "bold 36px Inter, sans-serif";
    ctx.fillText("EXIT TO QATAR", 300, 260);

    ctx.fillStyle = "#888888";
    ctx.font = "normal 18px Inter, sans-serif";
    ctx.fillText("by Misykat", 300, 290);

    // Decorative line next to "by Misykat"
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(120, 284);
    ctx.lineTo(200, 284);
    ctx.moveTo(400, 284);
    ctx.lineTo(480, 284);
    ctx.stroke();

    // 3. Draw QR Code Frame (Rounded White Rectangle with Gold Border)
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 1.5;
    ctx.fillStyle = "#ffffff";
    drawRoundedRect(ctx, 185, 320, 230, 230, 15, true, true);

    // Load SVG into Image
    const img = new Image();
    img.onload = () => {
      // Draw QR Code inside the frame
      ctx.drawImage(img, 195, 330, 210, 210);

      // 4. Draw Customer Name Badge (Navy capsule)
      ctx.fillStyle = "#0a1d37";
      drawRoundedRect(ctx, 130, 580, 340, 44, 22, true, false);

      // Draw Icon User inside Badge
      ctx.fillStyle = "#ffffff";
      ctx.font = "18px FontAwesome, sans-serif";
      // We will draw a simple fallback representation of a user icon (head + shoulders)
      ctx.beginPath();
      ctx.arc(162, 597, 6, 0, Math.PI * 2); // Head
      ctx.fill();
      ctx.beginPath();
      ctx.arc(162, 614, 11, Math.PI, 0); // Shoulders
      ctx.fill();

      // Write Name
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 16px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText((data.fullName || "").toUpperCase(), 308, 608);

      // 5. Draw Details Rows (Paket, Paspor, Bus/Kursi)
      const detailsYStart = 650;
      const rowHeight = 60;
      const leftColX = 130;
      const dataColX = 195;

      const items = [
        {
          label: "PAKET",
          val: data.packageName,
          icon: "calendar"
        },
        {
          label: "NOMOR PASPOR",
          val: data.passportNumber,
          icon: "passport"
        },
        {
          label: "BUS / KURSI",
          val: (data.busNumber || data.seatNumber)
            ? `${data.busNumber || "-"} — KURSI: ${data.seatNumber || "-"}`
            : "-",
          icon: "bus"
        }
      ];

      items.forEach((item, index) => {
        const y = detailsYStart + index * rowHeight;

        // Draw small navy square background for icon
        ctx.fillStyle = "#0a1d37";
        drawRoundedRect(ctx, leftColX, y - 8, 44, 44, 10, true, false);

        // Draw custom representative icons inside the squares
        ctx.fillStyle = "#e5c158";
        if (item.icon === "calendar") {
          // Calendar Icon
          ctx.fillRect(leftColX + 13, y + 5, 18, 16);
          ctx.fillStyle = "#0a1d37";
          ctx.fillRect(leftColX + 16, y + 9, 4, 4);
          ctx.fillRect(leftColX + 24, y + 9, 4, 4);
        } else if (item.icon === "passport") {
          // Passport Icon
          ctx.fillRect(leftColX + 15, y + 2, 14, 20);
          ctx.fillStyle = "#0a1d37";
          ctx.beginPath();
          ctx.arc(leftColX + 22, y + 12, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (item.icon === "bus") {
          // Bus Icon
          ctx.fillRect(leftColX + 13, y + 6, 18, 16);
          ctx.fillStyle = "#0a1d37";
          ctx.fillRect(leftColX + 16, y + 9, 4, 4);
          ctx.fillRect(leftColX + 24, y + 9, 4, 4);
          // wheels
          ctx.fillStyle = "#e5c158";
          ctx.beginPath();
          ctx.arc(leftColX + 17, y + 23, 3, 0, Math.PI * 2);
          ctx.arc(leftColX + 27, y + 23, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw Labels & Values
        ctx.textAlign = "left";
        ctx.fillStyle = "#666666";
        ctx.font = "bold 11px Inter, sans-serif";
        ctx.fillText(item.label, dataColX, y + 8);

        ctx.fillStyle = "#111111";
        ctx.font = "bold 14px Inter, sans-serif";
        ctx.fillText(item.val, dataColX, y + 26);

        // Divider lines between rows (except last)
        if (index < 2) {
          ctx.strokeStyle = "#eeeeee";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(leftColX, y + 42);
          ctx.lineTo(470, y + 42);
          ctx.stroke();
        }
      });

      // 6. Draw Footer Info & Stempel
      const footerY = 825;

      // Draw dashed line above footer
      ctx.strokeStyle = "#dddddd";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(40, 800);
      ctx.lineTo(560, 800);
      ctx.stroke();
      ctx.setLineDash([]); // Reset line dash

      // DICETAK
      // Calendar icon
      ctx.fillStyle = "#0a1d37";
      drawRoundedRect(ctx, 60, footerY - 15, 36, 36, 8, true, false);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(78, 825, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0a1d37";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(78, 825);
      ctx.lineTo(78, 821);
      ctx.lineTo(82, 825);
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#888888";
      ctx.font = "bold 9px Inter, sans-serif";
      ctx.fillText("DICETAK", 106, footerY - 4);
      ctx.fillStyle = "#111111";
      ctx.font = "bold 12px Inter, sans-serif";
      ctx.fillText(new Date().toLocaleDateString('id-ID'), 106, footerY + 12);

      // SCAN CHECK-IN
      ctx.fillStyle = "#0a1d37";
      drawRoundedRect(ctx, 230, footerY - 15, 36, 36, 8, true, false);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.strokeRect(238, 818, 20, 14);

      ctx.fillStyle = "#888888";
      ctx.font = "bold 9px Inter, sans-serif";
      ctx.fillText("TUNJUKKAN QR CODE INI", 276, footerY - 4);
      ctx.fillText("kepada petugas saat check-in.", 276, footerY + 8);

      // Draw Gold Stamp "SAFE TRIP" on right bottom
      ctx.save();
      ctx.translate(490, footerY);
      ctx.rotate(-0.15);
      ctx.strokeStyle = "rgba(212, 175, 55, 0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(212, 175, 55, 0.4)";
      ctx.font = "bold 7px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SAFE TRIP", 0, -4);
      ctx.fillText("MISYKAT GROUP", 0, 6);
      ctx.restore();

      // 7. Draw Navy Bottom strip
      ctx.fillStyle = "#0a1d37";
      ctx.fillRect(0, 876, 600, 24);

      // Bottom banner text in gold
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 10px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("—  EXIT HEMAT, PERJALANAN HEBAT  —", 300, 892);

      ctx.restore(); // Restore state from card clipping

      // Trigger download
      const pngUrl = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `QR_Checkin_${data.fullName.replace(/\s+/g, '_') || 'jamaah'}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  } catch (err) {
    console.error(err);
    toast.error("Gagal mendownload QR Code.");
  }
};

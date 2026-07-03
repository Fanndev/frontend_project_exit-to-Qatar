import React, { useEffect, useRef, useState } from "react";

interface LeafletMapProps {
  lat: number | null;
  lng: number | null;
  address: string;
  onChange: (address: string, lat: number, lng: number) => void;
  height?: string;
}

declare global {
  interface Window {
    L: any;
  }
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  lat,
  lng,
  onChange,
  height = "250px",
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerInstanceRef = useRef<any>(null);
  const [libsLoaded, setLibsLoaded] = useState(false);

  // Default center: Jakarta
  const defaultLat = -6.2000;
  const defaultLng = 106.8166;

  // 1. Dynamically Load Leaflet CSS and JS CDN links
  useEffect(() => {
    if (window.L) {
      setLibsLoaded(true);
      return;
    }

    // Load CSS
    const linkId = "leaflet-css-cdn";
    let link = document.getElementById(linkId) as HTMLLinkElement;
    if (!link) {
      link = document.createElement("link");
      link.id = linkId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // Load JS
    const scriptId = "leaflet-js-cdn";
    let script = document.getElementById(scriptId) as HTMLScriptElement;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.async = true;
      script.onload = () => setLibsLoaded(true);
      document.body.appendChild(script);
    } else {
      script.addEventListener("load", () => setLibsLoaded(true));
    }
  }, []);

  // 2. Initialize Map once library is loaded
  useEffect(() => {
    if (!libsLoaded || !mapContainerRef.current || mapInstanceRef.current) return;

    const L = window.L;
    
    // Set initial coordinates
    const initialLat = lat || defaultLat;
    const initialLng = lng || defaultLng;

    // Create map instance
    const map = L.map(mapContainerRef.current, {
      zoomControl: false, // Custom position control later
    }).setView([initialLat, initialLng], 13);

    // Standard OpenStreetMap Tiles
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    // Add Zoom control at topright
    L.control.zoom({ position: "topright" }).addTo(map);

    // Custom Maroon Pin Icon using SVG
    const maroonIcon = L.divIcon({
      html: `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#8A1538" class="w-8 h-8 filter drop-shadow-md">
          <path fill-rule="evenodd" d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd" />
        </svg>
      `,
      className: "custom-leaflet-maroon-pin",
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });

    // Create draggable marker
    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: maroonIcon,
    }).addTo(map);

    // Reverse Geocoding helper using open OpenStreetMap Nominatim API
    const reverseGeocode = async (newLat: number, newLng: number) => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${newLat}&lon=${newLng}&accept-language=id`
        );
        const data = await res.json();
        if (data && data.display_name) {
          onChange(data.display_name, newLat, newLng);
        } else {
          onChange(`Koordinat: ${newLat.toFixed(5)}, ${newLng.toFixed(5)}`, newLat, newLng);
        }
      } catch (err) {
        console.error("Reverse geocoding error", err);
        onChange(`Koordinat: ${newLat.toFixed(5)}, ${newLng.toFixed(5)}`, newLat, newLng);
      }
    };

    // Marker Drag event handler
    marker.on("dragend", () => {
      const position = marker.getLatLng();
      reverseGeocode(position.lat, position.lng);
    });

    // Map Click event handler (moves marker to click location)
    map.on("click", (e: any) => {
      const position = e.latlng;
      marker.setLatLng(position);
      reverseGeocode(position.lat, position.lng);
    });

    mapInstanceRef.current = map;
    markerInstanceRef.current = marker;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerInstanceRef.current = null;
    };
  }, [libsLoaded]);

  // Update marker position if coordinates change externally
  useEffect(() => {
    if (!mapInstanceRef.current || !markerInstanceRef.current || !lat || !lng) return;
    const markerLatLng = markerInstanceRef.current.getLatLng();
    if (markerLatLng.lat !== lat || markerLatLng.lng !== lng) {
      markerInstanceRef.current.setLatLng([lat, lng]);
      mapInstanceRef.current.setView([lat, lng], mapInstanceRef.current.getZoom());
    }
  }, [lat, lng]);

  return (
    <div className="space-y-2">
      <div
        ref={mapContainerRef}
        style={{ height }}
        className="w-full rounded-[24px] overflow-hidden border-2 border-[#8A1538]/10 shadow-sm relative z-0"
      />
      <div className="flex items-center justify-between px-2 text-[11px] font-bold text-gray-400">
        <span>📍 Geser pin untuk mengubah koordinat lokasi secara presisi</span>
        {lat && lng && (
          <span className="text-[#8A1538] font-mono">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
        )}
      </div>
    </div>
  );
};

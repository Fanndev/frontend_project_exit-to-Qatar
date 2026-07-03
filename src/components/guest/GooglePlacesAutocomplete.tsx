import React, { useRef, useEffect, useState } from "react";

interface GooglePlacesAutocompleteProps {
  value: string;
  onChange: (address: string, lat: number | null, lng: number | null) => void;
  placeholder?: string;
  icon?: React.ReactNode;
}

declare global {
  interface Window {
    google: any;
  }
}

export const GooglePlacesAutocomplete: React.FC<GooglePlacesAutocompleteProps> = ({
  value,
  onChange,
  placeholder = "Alamat lengkap...",
  icon,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    // Check if google maps script is already loaded
    if (window.google?.maps?.places) {
      setScriptLoaded(true);
      return;
    }

    const existingScript = document.getElementById("google-maps-places-script");
    if (existingScript) {
      const handleLoad = () => setScriptLoaded(true);
      existingScript.addEventListener("load", handleLoad);
      return () => {
        existingScript.removeEventListener("load", handleLoad);
      };
    }

    const script = document.createElement("script");
    script.id = "google-maps-places-script";
    // Using empty key so it degrades gracefully to standard input if key not set
    script.src = `https://maps.googleapis.com/maps/api/js?key=&libraries=places`;
    script.async = true;
    script.defer = true;
    script.addEventListener("load", () => setScriptLoaded(true));
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!scriptLoaded || !inputRef.current || !window.google?.maps?.places) return;

    const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
      types: ["address"],
    });

    const listener = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      if (place.geometry && place.geometry.location) {
        const address = place.formatted_address || place.name || "";
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        onChange(address, lat, lng);
      } else {
        onChange(inputRef.current?.value || "", null, null);
      }
    });

    // Clean up
    return () => {
      if (window.google?.maps?.event && listener) {
        window.google.maps.event.removeListener(listener);
      }
    };
  }, [scriptLoaded, onChange]);

  return (
    <div className="relative flex bg-gray-50 rounded-[22px] overflow-hidden border border-gray-100 focus-within:ring-2 focus-within:ring-[#8B1E3F]/20 focus-within:border-[#8B1E3F]/40 transition-all items-start">
      {icon && (
        <div className="pl-5 pt-4.5 flex items-center justify-center text-gray-400">
          {icon}
        </div>
      )}
      <textarea
        ref={inputRef as any}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value, null, null)}
        rows={2}
        className="w-full bg-transparent border-none py-4 pl-3 pr-6 outline-none font-bold text-gray-900 placeholder:text-gray-300 resize-none"
      />
    </div>
  );
};

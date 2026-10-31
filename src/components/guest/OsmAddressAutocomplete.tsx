import React, { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Search, Loader2 } from "lucide-react";

interface OsmAddressAutocompleteProps {
  value: string;
  lat: number | null;
  lng: number | null;
  onChange: (address: string, lat: number | null, lng: number | null) => void;
  placeholder?: string;
}

interface Suggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export const OsmAddressAutocomplete: React.FC<OsmAddressAutocompleteProps> = ({
  value,
  lat,
  lng,
  onChange,
  placeholder = "Masukkan alamat...",
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [inputValue, setInputValue] = useState(value);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const defaultLat = -6.2000;
  const defaultLng = 106.8166;

  // Sync external value changes to local input value
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Click outside to close suggestions dropdown
  useEffect(() => {
    const clickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", clickOutside);
    return () => document.removeEventListener("mousedown", clickOutside);
  }, []);

  // 1. Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = lat || defaultLat;
    const initialLng = lng || defaultLng;

    // Create Leaflet Map Instance
    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
    }).setView([initialLat, initialLng], 13);

    // Free OpenStreetMap Tiles
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    L.control.zoom({ position: "topright" }).addTo(map);

    // Premium Maroon Pin Icon using inline SVG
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

    // Create Draggable Marker
    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: maroonIcon,
    }).addTo(map);

    // Reverse Geocoding helper using Nominatim API
    const reverseGeocode = async (newLat: number, newLng: number) => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${newLat}&lon=${newLng}&accept-language=id`
        );
        const data = await response.json();
        if (data && data.display_name) {
          onChangeRef.current(data.display_name, newLat, newLng);
          setInputValue(data.display_name);
        } else {
          const coordStr = `${newLat.toFixed(5)}, ${newLng.toFixed(5)}`;
          onChangeRef.current(coordStr, newLat, newLng);
          setInputValue(coordStr);
        }
      } catch (err) {
        console.error("Reverse geocoding error", err);
      }
    };

    // Listen to Drag End event
    marker.on("dragend", () => {
      const position = marker.getLatLng();
      reverseGeocode(position.lat, position.lng);
    });

    // Move marker and geocode on clicking the map
    map.on("click", (e: any) => {
      const position = e.latlng;
      marker.setLatLng(position);
      reverseGeocode(position.lat, position.lng);
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Update marker position externally (e.g. from Autocomplete selection)
  useEffect(() => {
    if (!mapInstanceRef.current || !markerRef.current || !lat || !lng) return;
    const currentMarkerLatLng = markerRef.current.getLatLng();
    if (currentMarkerLatLng.lat !== lat || currentMarkerLatLng.lng !== lng) {
      markerRef.current.setLatLng([lat, lng]);
      mapInstanceRef.current.setView([lat, lng], 15);
    }
  }, [lat, lng]);

  // 2. Fetch Nominatim Suggestions with 500ms Debounce
  const debounceFetch = useRef<any>(null);

  const performSearch = useCallback(async (query: string) => {
    if (query.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    setLoadingSuggestions(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}&limit=5&accept-language=id`
      );
      const data = await response.json();
      setSuggestions(data || []);
      setShowDropdown(true);
    } catch (err) {
      console.error("Nominatim search error", err);
    } finally {
      setLoadingSuggestions(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);

    if (debounceFetch.current) {
      clearTimeout(debounceFetch.current);
    }

    debounceFetch.current = setTimeout(() => {
      performSearch(val);
    }, 500);
  };

  const handleSelectSuggestion = (s: Suggestion) => {
    const newLat = parseFloat(s.lat);
    const newLng = parseFloat(s.lon);
    onChange(s.display_name, newLat, newLng);
    setInputValue(s.display_name);
    setShowDropdown(false);
  };

  return (
    <div className="space-y-3 relative" ref={dropdownRef}>
      {/* Search Address Input bar */}
      <div className="relative flex bg-white rounded-[24px] overflow-visible border border-gray-300 focus-within:ring-2 focus-within:ring-[#8A1538]/20 focus-within:border-[#8A1538] transition-all items-center h-[56px] px-6 gap-3">
        <MapPin size={18} className="text-gray-400 shrink-0" />
        <input
          type="text"
          placeholder={placeholder}
          value={inputValue}
          onChange={handleInputChange}
          className="w-full !bg-transparent !border-0 !outline-none font-bold text-gray-900 placeholder:text-gray-450 text-[14px] !p-0 !min-h-0 !shadow-none focus:!ring-0"
        />
        {loadingSuggestions ? (
          <Loader2 size={16} className="animate-spin text-[#8A1538] shrink-0" />
        ) : (
          <Search size={16} className="text-gray-400 shrink-0" />
        )}

        {/* Suggestion Dropdown Panel */}
        {showDropdown && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-[64px] bg-white rounded-[20px] border border-gray-200 shadow-2xl z-[9999] overflow-hidden py-2 max-h-[250px] overflow-y-auto no-scrollbar animate-in fade-in slide-in-from-top-2 duration-200">
            {suggestions.map((s) => (
              <button
                key={s.place_id}
                type="button"
                onClick={() => handleSelectSuggestion(s)}
                className="w-full flex items-start gap-3 text-left px-5 py-3.5 bg-transparent rounded-none hover:bg-[#8A1538]/10 hover:text-[#8A1538] text-[13px] font-bold text-gray-800 transition-all border-b border-gray-100 last:border-none group"
              >
                <MapPin size={16} className="text-[#8A1538] shrink-0 mt-0.5 transition-colors" />
                <span className="flex-1 text-gray-900 group-hover:text-[#8A1538] transition-colors whitespace-normal break-words leading-relaxed">{s.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Embedded Leaflet Map Widget container */}
      <div className="relative">
        <div
          ref={mapContainerRef}
          className="w-full h-[250px] rounded-[24px] overflow-hidden border-2 border-[#8B1E3F]/10 shadow-sm relative z-0"
        />
        <div className="flex items-center justify-between px-2 mt-1 text-[11px] font-bold text-gray-600">
          <span>📍 Geser pin merah untuk menandai koordinat lokasi presisi Anda</span>
          {lat && lng && (
            <span className="text-[#8B1E3F] font-mono">
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

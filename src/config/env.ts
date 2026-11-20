/**
 * Centralized Environment Configuration & Media URL Resolver
 * Standardized across all admin and guest portals
 */

// Base API URL configuration
export const API_BASE_URL: string = import.meta.env.VITE_API_URL || "/api";

// Backend host URL (stripping trailing /api to access media files)
export const BACKEND_HOST_URL: string = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api"
).replace(/\/api\/?$/, "");

/**
 * Resolves a media file path (e.g. /media/image/passport/...) into an absolute URL.
 * Safely handles full URLs, empty strings, and relative Django media paths.
 */
export function getMediaUrl(src?: string | null): string {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("blob:") || src.startsWith("data:")) {
    return src;
  }
  const cleanPath = src.startsWith("/") ? src : `/${src}`;
  return `${BACKEND_HOST_URL}${cleanPath}`;
}

export default function decodeToken(token: string) {
  if (!token || typeof token !== "string") {
    return {};
  }
  try {
    const parts = token.split(".");
    const base64Url = parts[1] || token;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, "=");
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error("Error decoding token:", error);
    try {
      const parts = token.split(".");
      const payload = parts[1] || token;
      return JSON.parse(atob(payload));
    } catch {
      return {};
    }
  }
}


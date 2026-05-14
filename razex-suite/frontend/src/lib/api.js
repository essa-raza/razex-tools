export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const fallbackBaseUrl =
    hostname === "tools.razexsolutions.com" ? "https://api.razexsolutions.com/tools" : "/api";
  const baseUrl = configured || fallbackBaseUrl;
  return baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
}

export function apiUrl(path = "") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

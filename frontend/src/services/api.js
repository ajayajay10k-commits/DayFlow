const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function apiAvailable() {
  return Boolean(API_URL);
}

export async function apiRequest(path, options = {}) {
  if (!API_URL) throw new Error("API URL is not configured.");
  const token = localStorage.getItem("dayflow_token");
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (response.status === 204) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    if (response.ok) throw new Error("The server returned an invalid response.");
    data = {};
  }
  if (!response.ok) {
    const error = new Error(data.message || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return data;
}

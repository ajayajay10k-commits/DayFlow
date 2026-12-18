const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const inFlightRequests = new Map();

export function apiAvailable() {
  return Boolean(API_URL);
}

export async function apiRequest(path, options = {}) {
  if (!API_URL) throw new Error("API URL is not configured.");
  const {
    timeout = 15000,
    ...fetchOptions
  } = options;
  const method = (fetchOptions.method || "GET").toUpperCase();
  const token = localStorage.getItem("dayflow_token");
  const requestKey = method === "GET"
    ? `${method}:${path}:${token || ""}`
    : null;

  if (requestKey && inFlightRequests.has(requestKey)) {
    return inFlightRequests.get(requestKey);
  }

  const request = (async () => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(`${API_URL}${path}`, {
        ...fetchOptions,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(fetchOptions.headers || {}),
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
    } catch (error) {
      if (error?.name === "AbortError") {
        const timeoutError = new Error("The request timed out. Please try again.");
        timeoutError.status = 408;
        throw timeoutError;
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  })();

  if (requestKey) {
    inFlightRequests.set(requestKey, request);
    const clearRequest = () => {
      if (inFlightRequests.get(requestKey) === request) {
        inFlightRequests.delete(requestKey);
      }
    };
    request.then(clearRequest, clearRequest);
  }

  return request;
}

import { createAvailabilityGate } from "./availabilityGate";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const inFlightRequests = new Map();
const availability = createAvailabilityGate();
export const API_REQUEST_TIMEOUT = 75000;

export function apiAvailable() {
  return Boolean(API_URL);
}

export async function apiRequest(path, options = {}) {
  if (!API_URL) throw new Error("API URL is not configured.");
  const {
    timeout = API_REQUEST_TIMEOUT,
    retries,
    startupRetries = 20,
    retryDelay = 500,
    ...fetchOptions
  } = options;
  const method = (fetchOptions.method || "GET").toUpperCase();
  const requestRetries = Number.isInteger(retries) ? retries : method === "GET" ? 2 : 0;
  const token = localStorage.getItem("dayflow_token");
  const requestKey = method === "GET"
    ? `${method}:${path}:${token || ""}`
    : null;

  if (requestKey && inFlightRequests.has(requestKey)) {
    return inFlightRequests.get(requestKey);
  }

  const ticket = availability.acquire();
  if (!ticket) {
    const error = new Error("DayFlow is temporarily unavailable. Please try again shortly.");
    error.status = 503;
    throw error;
  }
  const request = (async () => {
    const attempts = requestRetries + startupRetries + 1;
    let lastError;

    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), timeout);
      try {
        const response = await fetch(`${API_URL}${path}`, {
          ...fetchOptions,
          signal: controller.signal,
          headers: {
            ...(fetchOptions.body !== undefined ? { "Content-Type": "application/json" } : {}),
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
          error.retryAfter = response.headers.get("Retry-After");
          throw error;
        }
        return data;
      } catch (error) {
        lastError = error;
        if (error?.name === "AbortError") {
          const timeoutError = new Error("The request timed out. Please try again.");
          timeoutError.status = 408;
          lastError = timeoutError;
        }
        const readinessRetry = lastError.status === 503 && Boolean(lastError.retryAfter);
        const ordinaryRetry = attempt < requestRetries && (!lastError.status ||
          lastError.status === 408 || lastError.status === 429 || lastError.status >= 500);
        if ((!readinessRetry && !ordinaryRetry) || attempt === attempts - 1) throw lastError;
        const retryAfterSeconds = Number(lastError.retryAfter);
        const delay = readinessRetry && Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
          ? Math.min(10000, retryAfterSeconds * 1000)
          : retryDelay * (attempt + 1);
        await new Promise((resolve) => {
          window.setTimeout(resolve, delay);
        });
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    throw lastError;
  })().then(data => {
    availability.success(ticket);
    return data;
  }, error => {
    if (!error.status || [408, 502, 503, 504].includes(error.status)) availability.failure(ticket);
    else availability.success(ticket);
    throw error;
  });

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

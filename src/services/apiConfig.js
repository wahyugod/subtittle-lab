export const API_URL_STORAGE_KEY = "subtitle_lab_api_url";

export class BackendUnavailableError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "BackendUnavailableError";
  }
}

function isLocalHostname(hostname) {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return normalized === "localhost"
    || normalized.endsWith(".localhost")
    || normalized === "::1"
    || /^127(?:\.\d{1,3}){3}$/.test(normalized);
}

export function normalizeApiUrl(value) {
  const input = typeof value === "string" ? value.trim() : "";
  if (!input) {
    throw new Error("Enter your backend API URL.");
  }
  if (!/^https?:\/\//i.test(input)) {
    throw new Error("Include the protocol: use https:// for public URLs or http://localhost for local development.");
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    throw new Error("Enter a valid backend URL, for example https://example.trycloudflare.com.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Backend URLs must use HTTPS, or HTTP for localhost.");
  }
  if (!parsed.hostname) {
    throw new Error("Enter a backend URL with a valid hostname.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Do not include credentials in the backend URL.");
  }
  if (parsed.search || parsed.hash) {
    throw new Error("Backend URLs cannot contain a query string or fragment.");
  }
  if (parsed.protocol === "http:" && !isLocalHostname(parsed.hostname)) {
    throw new Error("Public backend URLs must use HTTPS. HTTP is allowed only for localhost.");
  }

  const path = parsed.pathname.replace(/\/+$/, "");
  return `${parsed.origin}${path}`;
}

export function getApiUrl() {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(API_URL_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export async function testApiConnection(value) {
  const url = normalizeApiUrl(value);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);

  try {
    let response;
    try {
      response = await fetch(`${url}/health`, {
        method: "GET",
        signal: controller.signal,
        cache: "no-store",
      });
    } catch (error) {
      if (error?.name === "AbortError") {
        throw new BackendUnavailableError("The backend health check timed out. Confirm that the Colab runtime and tunnel are running.", { cause: error });
      }
      throw new BackendUnavailableError("Could not reach the backend. Check that it is running and that its CORS settings allow this frontend.", { cause: error });
    }

    if (!response.ok) {
      throw new Error(`Backend health check failed with HTTP ${response.status}.`);
    }

    let health;
    try {
      health = await response.json();
    } catch (error) {
      throw new Error("The backend returned an invalid health response. Expected JSON with status set to online.", { cause: error });
    }

    if (!health || typeof health !== "object" || typeof health.status !== "string") {
      throw new Error("The backend returned an invalid health response. Expected JSON with status set to online.");
    }
    if (health.status !== "online") {
      throw new Error(`The backend is not online${health.status ? ` (status: ${health.status})` : ""}.`);
    }

    return { url, health };
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function setApiUrl(value) {
  const verified = await testApiConnection(value);
  try {
    window.localStorage.setItem(API_URL_STORAGE_KEY, verified.url);
  } catch (error) {
    throw new Error("The backend is online, but this browser could not save the URL. Check its storage settings and try again.", { cause: error });
  }
  return verified;
}

export function clearApiUrl() {
  try {
    window.localStorage.removeItem(API_URL_STORAGE_KEY);
  } catch (error) {
    throw new Error("This browser could not remove the saved backend URL.", { cause: error });
  }
}

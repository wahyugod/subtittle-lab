import { validateTranscriptionSettings } from "../utils/transcriptionSettings";
import {
  BackendUnavailableError,
  getApiUrl,
  normalizeApiUrl,
  testApiConnection,
} from "./apiConfig";

async function handleResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || `API error (${response.status})`);
  }
  return data;
}

function getCurrentApiUrl() {
  const savedUrl = getApiUrl();
  if (!savedUrl) {
    throw new Error("No backend URL is connected. Connect a backend before using Subtitle Lab.");
  }
  return normalizeApiUrl(savedUrl);
}

async function requestBackend(path, options) {
  const apiUrl = getCurrentApiUrl();
  try {
    return await fetch(`${apiUrl}${path}`, options);
  } catch (error) {
    throw new BackendUnavailableError(
      "Could not reach the backend. Check that it is running and that its CORS settings allow this frontend.",
      { cause: error },
    );
  }
}

export async function checkBackend() {
  const result = await testApiConnection(getCurrentApiUrl());
  return result.health;
}

export async function uploadMedia(file, settings) {
  if (!file || typeof file.size !== "number") {
    throw new Error("Pilih file media sebelum memulai transkripsi.");
  }
  const settingsError = validateTranscriptionSettings(settings);
  if (settingsError) throw new Error(settingsError);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("language", settings.language);
  formData.append("beam_size", String(settings.beamSize));
  formData.append("word_timestamps", String(settings.wordTimestamps));
  formData.append("vad_filter", String(settings.vadFilter));
  formData.append("max_chars", String(settings.maxChars));
  formData.append("max_duration", String(settings.maxDuration));

  const response = await requestBackend("/transcribe", {
    method: "POST",
    body: formData,
  });
  return handleResponse(response);
}

export async function getTaskStatus(taskId) {
  const response = await requestBackend(`/status/${encodeURIComponent(taskId)}`);
  return handleResponse(response);
}

export async function getResult(taskId) {
  const response = await requestBackend(`/result/${encodeURIComponent(taskId)}`);
  return handleResponse(response);
}

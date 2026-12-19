import {
  DEFAULT_TRANSCRIPTION_SETTINGS,
  validateTranscriptionSettings,
} from "./transcriptionSettings";

export const TRANSCRIPTION_SETTINGS_STORAGE_KEY = "subtitle_lab_transcription_settings";
export const APP_PREFERENCES_STORAGE_KEY = "subtitle_lab_preferences";

export const DEFAULT_APP_PREFERENCES = Object.freeze({
  uiStyle: "neubrutalism",
  preview: Object.freeze({
    fontSize: 22,
    position: "bottom",
    maxWidth: 100,
    videoTextColor: "#ffffff",
    videoBackgroundColor: "#000000",
    audioTextColor: "#000000",
    audioBackgroundColor: "#ffffff",
  }),
  editor: Object.freeze({
    autoScrollActive: true,
    highlightActiveSegment: true,
  }),
  export: Object.freeze({
    fileName: "subtitles",
    format: "srt",
  }),
});

function readStoredObject(key) {
  if (typeof window === "undefined") return null;
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "null");
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function saveStoredObject(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep the current session usable if storage is disabled or full.
  }
}

export function createDefaultAppPreferences() {
  return {
    uiStyle: DEFAULT_APP_PREFERENCES.uiStyle,
    preview: { ...DEFAULT_APP_PREFERENCES.preview },
    editor: { ...DEFAULT_APP_PREFERENCES.editor },
    export: { ...DEFAULT_APP_PREFERENCES.export },
  };
}

export function loadTranscriptionSettings() {
  const stored = readStoredObject(TRANSCRIPTION_SETTINGS_STORAGE_KEY);
  if (!stored) return { ...DEFAULT_TRANSCRIPTION_SETTINGS };

  const settings = { ...DEFAULT_TRANSCRIPTION_SETTINGS, ...stored };
  return validateTranscriptionSettings(settings)
    ? { ...DEFAULT_TRANSCRIPTION_SETTINGS }
    : settings;
}

export function saveTranscriptionSettings(settings) {
  saveStoredObject(TRANSCRIPTION_SETTINGS_STORAGE_KEY, settings);
}

export function loadAppPreferences() {
  const stored = readStoredObject(APP_PREFERENCES_STORAGE_KEY) || {};
  const preview = stored.preview && typeof stored.preview === "object" ? stored.preview : {};
  const editor = stored.editor && typeof stored.editor === "object" ? stored.editor : {};
  const exportSettings = stored.export && typeof stored.export === "object" ? stored.export : {};

  const fontSize = Number(preview.fontSize);
  const maxWidth = Number(preview.maxWidth);
  const colors = [
    "videoTextColor",
    "videoBackgroundColor",
    "audioTextColor",
    "audioBackgroundColor",
  ];
  const normalizedColors = Object.fromEntries(colors.map((key) => {
    const value = preview[key];
    return [key, typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
      ? value
      : DEFAULT_APP_PREFERENCES.preview[key]];
  }));

  return {
    uiStyle: ["neubrutalism", "swiss-modernism", "cyberpunk"].includes(stored.uiStyle)
      ? stored.uiStyle
      : DEFAULT_APP_PREFERENCES.uiStyle,
    preview: {
      ...DEFAULT_APP_PREFERENCES.preview,
      ...normalizedColors,
      fontSize: Number.isInteger(fontSize) && fontSize >= 16 && fontSize <= 48
        ? fontSize
        : DEFAULT_APP_PREFERENCES.preview.fontSize,
      position: ["top", "middle", "bottom"].includes(preview.position)
        ? preview.position
        : DEFAULT_APP_PREFERENCES.preview.position,
      maxWidth: Number.isInteger(maxWidth) && maxWidth >= 40 && maxWidth <= 100
        ? maxWidth
        : DEFAULT_APP_PREFERENCES.preview.maxWidth,
    },
    editor: {
      autoScrollActive: typeof editor.autoScrollActive === "boolean"
        ? editor.autoScrollActive
        : DEFAULT_APP_PREFERENCES.editor.autoScrollActive,
      highlightActiveSegment: typeof editor.highlightActiveSegment === "boolean"
        ? editor.highlightActiveSegment
        : DEFAULT_APP_PREFERENCES.editor.highlightActiveSegment,
    },
    export: {
      fileName: typeof exportSettings.fileName === "string"
        ? exportSettings.fileName.slice(0, 80)
        : DEFAULT_APP_PREFERENCES.export.fileName,
      format: ["srt", "vtt"].includes(exportSettings.format)
        ? exportSettings.format
        : DEFAULT_APP_PREFERENCES.export.format,
    },
  };
}

export function saveAppPreferences(preferences) {
  saveStoredObject(APP_PREFERENCES_STORAGE_KEY, preferences);
}

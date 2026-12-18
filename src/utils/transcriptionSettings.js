export const TRANSCRIPTION_MODEL = "large-v3-turbo";

export const DEFAULT_TRANSCRIPTION_SETTINGS = Object.freeze({
  language: "id",
  beamSize: 5,
  wordTimestamps: true,
  vadFilter: true,
  maxChars: 42,
  maxDuration: 5,
});

export const TRANSCRIPTION_LANGUAGES = Object.freeze([
  { value: "id", label: "Indonesian" },
  { value: "en", label: "English" },
  { value: "ms", label: "Malay" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "zh", label: "Chinese" },
  { value: "ar", label: "Arabic" },
  { value: "auto", label: "Auto Detect" },
]);

const supportedLanguages = new Set(TRANSCRIPTION_LANGUAGES.map(({ value }) => value));

export function validateTranscriptionSettings(settings) {
  if (!settings || typeof settings !== "object") {
    return "Transcription settings are missing.";
  }
  if (!supportedLanguages.has(settings.language)) {
    return "Choose a supported audio language.";
  }
  if (!Number.isInteger(settings.beamSize) || settings.beamSize < 1 || settings.beamSize > 10) {
    return "Beam size must be an integer from 1 to 10.";
  }
  if (typeof settings.wordTimestamps !== "boolean" || typeof settings.vadFilter !== "boolean") {
    return "Word timestamps and VAD filter must be enabled or disabled.";
  }
  if (!Number.isInteger(settings.maxChars) || settings.maxChars < 10 || settings.maxChars > 100) {
    return "Maximum characters must be an integer from 10 to 100.";
  }
  if (!Number.isFinite(settings.maxDuration) || settings.maxDuration < 0.5 || settings.maxDuration > 30) {
    return "Maximum duration must be between 0.5 and 30 seconds.";
  }
  return null;
}

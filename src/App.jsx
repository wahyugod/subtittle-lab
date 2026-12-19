import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AudioWaveform,
  Languages,
  Sparkles,
  Download,
  Copy,
  Wifi,
  WifiOff,
  RotateCcw,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";

import UploadPanel from "./components/UploadPanel";
import VideoPreview from "./components/VideoPreview";
import SubtitleEditor from "./components/SubtitleEditor";
import ProcessingStatus from "./components/ProcessingStatus";
import BackendConnectionScreen from "./components/BackendConnectionScreen";
import AppSettingsDialog from "./components/AppSettingsDialog";

import {
  checkBackend,
  uploadMedia,
  getTaskStatus,
  getResult,
} from "./services/api";
import {
  BackendUnavailableError,
  getApiUrl,
  normalizeApiUrl,
} from "./services/apiConfig";
import {
  generateSRT,
  generateVTT,
  downloadSubtitle,
} from "./utils/subtitleExport";
import {
  DEFAULT_TRANSCRIPTION_SETTINGS,
  TRANSCRIPTION_LANGUAGES,
  TRANSCRIPTION_MODEL,
  validateTranscriptionSettings,
} from "./utils/transcriptionSettings";
import {
  createDefaultAppPreferences,
  loadAppPreferences,
  loadTranscriptionSettings,
  saveAppPreferences,
  saveTranscriptionSettings,
} from "./utils/appPreferences";

function getActiveSegmentIndex(segments, currentTime) {
  return segments.findIndex((segment) => {
    const start = Number(segment.start);
    const end = Number(segment.end);
    return Number.isFinite(start) && Number.isFinite(end) && currentTime >= start && currentTime < end;
  });
}

function safeExportBaseName(fileName) {
  const safeName = String(fileName || "")
    .replace(/\.(srt|vtt)$/i, "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/[. ]+$/g, "")
    .trim();
  return safeName || "subtitles";
}

export default function App() {
  const [backend, setBackend] = useState("checking");
  const [activeApiUrl, setActiveApiUrl] = useState(() => getApiUrl());
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [isCheckingSavedBackend, setIsCheckingSavedBackend] = useState(() => Boolean(getApiUrl()));
  const [startupConnectionError, setStartupConnectionError] = useState("");
  const [backendRequestError, setBackendRequestError] = useState(false);
  const [isBackendSettingsOpen, setIsBackendSettingsOpen] = useState(false);
  const [isAppSettingsOpen, setIsAppSettingsOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [settings, setSettings] = useState(loadTranscriptionSettings);
  const [appPreferences, setAppPreferences] = useState(loadAppPreferences);
  const [taskId, setTaskId] = useState(null);
  const [status, setStatus] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [segments, setSegments] = useState([]);
  const [copyFeedback, setCopyFeedback] = useState("");
  const [duration, setDuration] = useState(0);
  const [mediaTime, setMediaTime] = useState(0);
  const mediaRef = useRef(null);
  const settingsError = validateTranscriptionSettings(settings);
  const activeSegmentIndex = getActiveSegmentIndex(segments, mediaTime);

  useEffect(() => {
    saveTranscriptionSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveAppPreferences(appPreferences);
  }, [appPreferences]);

  useLayoutEffect(() => {
    document.documentElement.dataset.uiStyle = appPreferences.uiStyle;
  }, [appPreferences.uiStyle]);

  function updateSetting(key, value) {
    setSettings((previous) => ({ ...previous, [key]: value }));
  }

  function updateAppPreference(group, key, value) {
    setAppPreferences((previous) => ({
      ...previous,
      [group]: { ...previous[group], [key]: value },
    }));
  }

  function updateUiStyle(uiStyle) {
    setAppPreferences((previous) => ({ ...previous, uiStyle }));
  }

  function openTranscriptionSettings() {
    setIsAppSettingsOpen(false);
    window.requestAnimationFrame(() => {
      document.getElementById("transcription-settings")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    });
  }

  function resetTranscriptionSettings() {
    setSettings({ ...DEFAULT_TRANSCRIPTION_SETTINGS });
  }

  function resetAllSettings() {
    setAppPreferences(createDefaultAppPreferences());
    resetTranscriptionSettings();
  }

  function downloadExport(format) {
    const baseName = safeExportBaseName(appPreferences.export.fileName);
    if (format === "vtt") {
      downloadSubtitle(generateVTT(segments), `${baseName}.vtt`, "text/vtt");
      return;
    }
    downloadSubtitle(generateSRT(segments), `${baseName}.srt`, "text/plain");
  }

  useEffect(() => {
    let active = true;
    const savedUrl = getApiUrl();
    if (!savedUrl) {
      setBackend("offline");
      setIsCheckingSavedBackend(false);
      return () => {
        active = false;
      };
    }

    setBackend("checking");
    checkBackend()
      .then(() => {
        if (!active) return;
        setBackend("online");
        setActiveApiUrl(normalizeApiUrl(getApiUrl() || savedUrl));
        setIsBackendConnected(true);
        setBackendRequestError(false);
      })
      .catch((err) => {
        if (!active) return;
        setBackend("offline");
        setStartupConnectionError(err.message);
      })
      .finally(() => {
        if (active) setIsCheckingSavedBackend(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!taskId) return;

    let cancelled = false;
    let timer;

    async function poll() {
      try {
        const data = await getTaskStatus(taskId);
        if (cancelled) return;

        setBackend("online");
        setBackendRequestError(false);
        setError("");
        setStatus(data.status);
        setProgress(data.progress || 0);

        if (data.status === "completed") {
          const result = await getResult(taskId);

          if (cancelled) return;

          setBackend("online");
          setBackendRequestError(false);
          const subtitleSegments = Array.isArray(result?.segments)
            ? result.segments
            : [];

          setSegments(subtitleSegments);
          setDuration(result.duration || 0);
          setProgress(100);

          return;
        }

        if (data.status === "failed") {
          setError(data.error || "Transkripsi gagal.");
          return;
        }

        timer = setTimeout(poll, 2000);
      } catch (err) {
        if (cancelled) return;
        setError(err.message);
        if (err instanceof BackendUnavailableError) {
          setBackend("offline");
          setBackendRequestError(true);
        }
        timer = setTimeout(poll, 4000);
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [taskId]);

  function handleFileChange(newFile) {
    setFile(newFile);
    setSegments([]);
    setCopyFeedback("");
    setTaskId(null);
    setStatus(null);
    setProgress(0);
    setError("");
    setDuration(0);
    setMediaTime(0);
  }

  function handleSegmentsChange(nextSegments) {
    setSegments(nextSegments);
    setCopyFeedback("");
  }

  async function handleCopySrt() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API is unavailable.");
      }
      await navigator.clipboard.writeText(generateSRT(segments));
      setCopyFeedback("Isi SRT berhasil disalin.");
    } catch {
      setCopyFeedback("SRT gagal disalin. Pastikan clipboard diizinkan oleh browser.");
    }
  }

  function handleBackendConnected(url) {
    setActiveApiUrl(url);
    setBackend("online");
    setIsBackendConnected(true);
    setIsCheckingSavedBackend(false);
    setStartupConnectionError("");
    setBackendRequestError(false);
    setError("");
    setIsBackendSettingsOpen(false);
  }

  function handleBackendDisconnected() {
    setActiveApiUrl("");
    setBackend("offline");
    setIsBackendConnected(false);
    setIsCheckingSavedBackend(false);
    setStartupConnectionError("");
    setBackendRequestError(false);
    setIsBackendSettingsOpen(false);
  }

  async function handleTranscribe() {
    if (!file) return;
    const validationError = validateTranscriptionSettings(settings);
    if (validationError) {
      setStatus("failed");
      setError(validationError);
      return;
    }

    setError("");
    setCopyFeedback("");
    setProgress(0);
    setTaskId(null);
    setStatus("queued");

    try {
      const result = await uploadMedia(file, settings);
      setBackend("online");
      setBackendRequestError(false);
      setTaskId(result.task_id);
      setStatus(result.status);
    } catch (err) {
      setStatus("failed");
      setError(err.message);
      if (err instanceof BackendUnavailableError) {
        setBackend("offline");
        setBackendRequestError(true);
      }
    }
  }

  function seekMedia(seconds) {
    if (!mediaRef.current) return;
    mediaRef.current.currentTime = seconds;
    mediaRef.current.play().catch(() => {});
  }

  const busy = status === "queued" || status === "processing";

  if (!isBackendConnected) {
    return (
      <BackendConnectionScreen
        initialUrl={activeApiUrl}
        currentUrl={activeApiUrl}
        initialStatus={isCheckingSavedBackend ? "checking" : startupConnectionError ? "failed" : "idle"}
        initialError={startupConnectionError}
        isCheckingSavedBackend={isCheckingSavedBackend}
        onConnected={handleBackendConnected}
        onDisconnect={handleBackendDisconnected}
      />
    );
  }

  return (
    <div className="app-shell min-h-screen">
      <header className="app-header sticky top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="brand-mark p-2">
              <AudioWaveform size={22} aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-bold tracking-tight">Subtitle Lab</h1>
              <p className="brand-subtitle text-xs">
                AI-powered subtitle generator
              </p>
            </div>
          </div>
          <div className="backend-header-actions flex flex-wrap items-center justify-end gap-3">
            <div className="backend-indicator backend-header-item flex items-center gap-2 px-3 py-2 text-xs" data-status={backend}>
              {backend === "online" ? (
                <Wifi size={14} aria-hidden="true" />
              ) : (
                <WifiOff size={14} aria-hidden="true" />
              )}
              <span>
                {backend === "checking"
                  ? "Checking..."
                  : backend === "online"
                    ? "Online"
                    : "Offline"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsAppSettingsOpen(true)}
              className="nb-button nb-button-blue backend-header-item inline-flex items-center gap-2 px-3 py-2 text-xs"
            >
              <SlidersHorizontal size={15} aria-hidden="true" /> Settings
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main mx-auto max-w-5xl px-5 py-8">
        <div className="mb-8">
          <div className="hero-tag mb-3 inline-flex items-center gap-2 px-3 py-1 text-xs">
            <Sparkles size={13} aria-hidden="true" /> Powered by Faster-Whisper
          </div>
          <h2 className="hero-title text-3xl font-bold tracking-tight md:text-4xl">
            Generate subtitles <span className="hero-highlight">with AI.</span>
          </h2>
          <p className="hero-copy mt-2 max-w-xl text-sm leading-6">
            Upload media, generate subtitles, edit the transcription, and export
            to SRT or VTT.
          </p>
        </div>

        <div className="dashboard-grid grid grid-cols-1 gap-6">
          <section className="dashboard-primary space-y-5">
            <UploadPanel file={file} onFileChange={handleFileChange} />

            <div id="transcription-settings" className="nb-panel settings-panel rounded-xl border p-5">
              <div className="settings-panel-heading mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Languages size={18} className="section-icon" aria-hidden="true" />
                  <h3 className="panel-title font-semibold">Transcription settings</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSettings({ ...DEFAULT_TRANSCRIPTION_SETTINGS })}
                  className="nb-button nb-button-yellow reset-settings-button inline-flex items-center gap-2 px-3 py-2 text-sm"
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Reset to Defaults
                </button>
              </div>

              <section className="setting-group" aria-labelledby="model-language-heading">
                <h4 id="model-language-heading" className="setting-group-title">Model &amp; Language</h4>
                <p className="setting-group-description">Choose the language and model used for this transcription.</p>

                <div className="setting-field mt-4">
                  <label htmlFor="transcription-model" className="setting-label">Model</label>
                  <input
                    id="transcription-model"
                    className="nb-control setting-control transcription-setting-control w-full p-3 text-sm"
                    value={TRANSCRIPTION_MODEL}
                    readOnly
                    aria-readonly="true"
                  />
                  <p className="setting-help">The Colab GPU runtime is initialized with this model.</p>
                </div>

                <div className="setting-field mt-4">
                  <label htmlFor="audio-language" className="setting-label">Audio language</label>
                  <select
                    id="audio-language"
                    value={settings.language}
                    onChange={(event) => updateSetting("language", event.target.value)}
                    className="nb-control setting-control transcription-setting-control w-full p-3 text-sm"
                  >
                    {TRANSCRIPTION_LANGUAGES.map(({ value, label }) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                  <p className="setting-help">Use Auto Detect to let Whisper identify the spoken language.</p>
                </div>
              </section>

              <details className="advanced-settings mt-5" open>
                <summary className="advanced-settings-summary">
                  <span>Advanced Transcription Settings</span>
                  <ChevronDown className="advanced-settings-chevron" size={18} aria-hidden="true" />
                </summary>

                <div className="advanced-settings-content">
                  <section className="setting-group" aria-labelledby="whisper-parameters-heading">
                    <h4 id="whisper-parameters-heading" className="setting-group-title">Whisper Parameters</h4>
                    <p className="setting-group-description">Tune decoding quality and speech detection.</p>

                    <div className="setting-field mt-4">
                      <div className="setting-value-row">
                        <label htmlFor="beam-size" className="setting-label">Beam size</label>
                        <output htmlFor="beam-size" className="setting-value">{settings.beamSize}</output>
                      </div>
                      <input
                        id="beam-size"
                        type="range"
                        min="1"
                        max="10"
                        step="1"
                        value={settings.beamSize}
                        onChange={(event) => updateSetting("beamSize", Number(event.target.value))}
                        aria-describedby="beam-size-help"
                        className="setting-range mt-3 w-full"
                      />
                      <p id="beam-size-help" className="setting-help">Higher values can improve decoding accuracy and may take longer.</p>
                    </div>

                    <div className="settings-toggles mt-4">
                      <label className="settings-toggle">
                        <span className="settings-toggle-copy">
                          <span className="setting-label">Word timestamps</span>
                          <span id="word-timestamps-help" className="setting-help">Include word-level timing in the transcription.</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={settings.wordTimestamps}
                          onChange={(event) => updateSetting("wordTimestamps", event.target.checked)}
                          aria-label="Word timestamps"
                          aria-describedby="word-timestamps-help"
                          className="settings-checkbox"
                        />
                        <span className={`toggle-state ${settings.wordTimestamps ? "is-on" : "is-off"}`} aria-hidden="true">
                          {settings.wordTimestamps ? "ON" : "OFF"}
                        </span>
                      </label>

                      <label className="settings-toggle">
                        <span className="settings-toggle-copy">
                          <span className="setting-label">VAD filter</span>
                          <span id="vad-filter-help" className="setting-help">Filter out non-speech sections before transcription.</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={settings.vadFilter}
                          onChange={(event) => updateSetting("vadFilter", event.target.checked)}
                          aria-label="VAD filter"
                          aria-describedby="vad-filter-help"
                          className="settings-checkbox"
                        />
                        <span className={`toggle-state ${settings.vadFilter ? "is-on" : "is-off"}`} aria-hidden="true">
                          {settings.vadFilter ? "ON" : "OFF"}
                        </span>
                      </label>
                    </div>
                  </section>

                  <section className="setting-group mt-5" aria-labelledby="subtitle-formatting-heading">
                    <h4 id="subtitle-formatting-heading" className="setting-group-title">Subtitle Formatting</h4>
                    <p className="setting-group-description">Control how the transcript is split into subtitle segments.</p>

                    <div className="setting-field mt-4">
                      <div className="setting-value-row">
                        <label htmlFor="max-chars" className="setting-label">Maximum characters</label>
                        <output htmlFor="max-chars" className="setting-value">{settings.maxChars}</output>
                      </div>
                      <input
                        id="max-chars"
                        type="range"
                        min="10"
                        max="100"
                        step="1"
                        value={settings.maxChars}
                        onChange={(event) => updateSetting("maxChars", Number(event.target.value))}
                        aria-describedby="max-chars-help"
                        className="setting-range mt-3 w-full"
                      />
                      <p id="max-chars-help" className="setting-help">Maximum number of characters in each subtitle segment.</p>
                    </div>

                    <div className="setting-field mt-4">
                      <div className="setting-value-row">
                        <label htmlFor="max-duration" className="setting-label">Maximum duration</label>
                        <output htmlFor="max-duration" className="setting-value">{settings.maxDuration.toFixed(1)} s</output>
                      </div>
                      <input
                        id="max-duration"
                        type="range"
                        min="0.5"
                        max="30"
                        step="0.5"
                        value={settings.maxDuration}
                        onChange={(event) => updateSetting("maxDuration", Number(event.target.value))}
                        aria-describedby="max-duration-help"
                        className="setting-range mt-3 w-full"
                      />
                      <p id="max-duration-help" className="setting-help">Maximum duration in seconds for one subtitle segment.</p>
                    </div>
                  </section>
                </div>
              </details>

              <button
                onClick={handleTranscribe}
                disabled={!file || busy || backend !== "online" || Boolean(settingsError)}
                className="nb-button nb-button-primary mt-5 flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Sparkles size={17} aria-hidden="true" />
                {busy ? "Processing..." : "Generate subtitles"}
              </button>

              {settingsError && (
                <p className="error-note mt-3 text-xs" role="alert">{settingsError}</p>
              )}

              {backend === "offline" && (
                <p className="error-note mt-3 text-xs">
                  Backend tidak tersedia. Periksa URL Cloudflare dan runtime
                  Colab.
                </p>
              )}
            </div>

            <ProcessingStatus
              status={status}
              progress={progress}
              error={error}
              onChangeBackend={backendRequestError ? () => setIsBackendSettingsOpen(true) : null}
            />
          </section>

          <section className="dashboard-secondary space-y-5">
            <div className="nb-panel preview-panel rounded-xl border p-5">
              <h3 className="panel-title mb-4 font-semibold">Media preview</h3>
              <VideoPreview
                file={file}
                previewUrl={previewUrl}
                videoRef={mediaRef}
                onDuration={setDuration}
                onTimeUpdate={setMediaTime}
                currentTime={mediaTime}
                segments={segments}
                activeSegmentIndex={activeSegmentIndex}
                previewSettings={appPreferences.preview}
              />
              {duration > 0 && (
                <p className="duration-note mt-3 text-xs">
                  Duration: {duration.toFixed(2)} seconds
                </p>
              )}
            </div>

            <div className="nb-panel editor-panel rounded-xl border p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="panel-title font-semibold">Subtitle editor</h3>
                <span className="segment-count text-xs">
                  {segments.length} segments
                </span>
              </div>

              <div className="max-h-[500px] space-y-3 overflow-y-auto pr-1">
                <SubtitleEditor
                  segments={segments}
                  onChange={handleSegmentsChange}
                  onSeek={seekMedia}
                  activeSegmentIndex={activeSegmentIndex}
                  autoScrollActive={appPreferences.editor.autoScrollActive}
                  highlightActiveSegment={appPreferences.editor.highlightActiveSegment}
                />
              </div>

              {segments.length > 0 && (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    onClick={() => downloadExport(appPreferences.export.format)}
                    className={`nb-button ${appPreferences.export.format === "srt" ? "nb-button-red" : "nb-button-yellow"} flex items-center justify-center gap-2 px-3 py-3 text-sm font-semibold`}
                  >
                    <Download size={16} aria-hidden="true" /> Export {appPreferences.export.format.toUpperCase()} <span className="default-format-tag">Default</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopySrt}
                    className="nb-button nb-button-blue flex items-center justify-center gap-2 px-3 py-3 text-sm font-semibold"
                    aria-label="Salin isi SRT"
                  >
                    <Copy size={16} aria-hidden="true" /> Salin
                  </button>
                  <button
                    onClick={() => downloadExport(appPreferences.export.format === "srt" ? "vtt" : "srt")}
                    className={`nb-button ${appPreferences.export.format === "srt" ? "nb-button-yellow" : "nb-button-red"} flex items-center justify-center gap-2 px-3 py-3 text-sm font-semibold`}
                  >
                    <Download size={16} aria-hidden="true" /> Export {appPreferences.export.format === "srt" ? "VTT" : "SRT"}
                  </button>
                </div>
              )}
              {copyFeedback && (
                <p className="copy-feedback mt-3 text-center text-xs" role="status" aria-live="polite">
                  {copyFeedback}
                </p>
              )}
            </div>
          </section>
        </div>

        <footer className="app-footer mt-12 pt-5 text-center text-xs">
          Subtitle Lab · Local development build
        </footer>
      </main>
      {isBackendSettingsOpen && (
        <BackendConnectionScreen
          key="backend-settings"
          initialUrl={activeApiUrl}
          currentUrl={activeApiUrl}
          isModal
          isEditing
          onConnected={handleBackendConnected}
          onDisconnect={handleBackendDisconnected}
          onCancel={() => setIsBackendSettingsOpen(false)}
        />
      )}
      {isAppSettingsOpen && (
        <AppSettingsDialog
          preferences={appPreferences}
          updatePreference={updateAppPreference}
          onChangeUiStyle={updateUiStyle}
          transcriptionSettings={settings}
          onOpenTranscription={openTranscriptionSettings}
          onResetTranscription={resetTranscriptionSettings}
          currentBackendUrl={activeApiUrl}
          onConfigureBackend={() => {
            setIsAppSettingsOpen(false);
            setIsBackendSettingsOpen(true);
          }}
          onResetAll={resetAllSettings}
          onClose={() => setIsAppSettingsOpen(false)}
        />
      )}
    </div>
  );
}

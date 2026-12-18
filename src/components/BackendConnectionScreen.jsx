import { useEffect, useState } from "react";
import { AlertCircle, AudioWaveform, CheckCircle2, ChevronRight, LoaderCircle, Wifi, X } from "lucide-react";
import { clearApiUrl, setApiUrl, testApiConnection } from "../services/apiConfig";

const STATUS_LABELS = {
  idle: "Not connected",
  checking: "Checking...",
  connected: "Connected",
  failed: "Connection Failed",
};

export default function BackendConnectionScreen({
  initialUrl = "",
  currentUrl = "",
  initialStatus = "idle",
  initialError = "",
  isCheckingSavedBackend = false,
  isModal = false,
  isEditing = false,
  onConnected,
  onDisconnect,
  onCancel,
}) {
  const [draftUrl, setDraftUrl] = useState(initialUrl || currentUrl);
  const [status, setStatus] = useState(initialStatus);
  const [feedback, setFeedback] = useState(initialError);
  const [busy, setBusy] = useState(initialStatus === "checking");

  useEffect(() => {
    setDraftUrl(initialUrl || currentUrl);
  }, [initialUrl, currentUrl]);

  useEffect(() => {
    setStatus(initialStatus);
    setFeedback(initialError);
    setBusy(initialStatus === "checking");
  }, [initialStatus, initialError]);

  function handleDraftChange(event) {
    setDraftUrl(event.target.value);
    setStatus("idle");
    setFeedback("");
  }

  async function handleTestConnection() {
    setBusy(true);
    setStatus("checking");
    setFeedback("");
    try {
      const result = await testApiConnection(draftUrl);
      setDraftUrl(result.url);
      setStatus("connected");
      setFeedback(result.health.model
        ? `Health check passed. Model: ${result.health.model}.`
        : "Health check passed.");
    } catch (error) {
      setStatus("failed");
      setFeedback(error.message || "Connection failed. Check the URL and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setStatus("checking");
    setFeedback("");
    try {
      const result = await setApiUrl(draftUrl);
      onConnected?.(result.url);
    } catch (error) {
      setStatus("failed");
      setFeedback(error.message || "Connection failed. The URL was not saved.");
    } finally {
      setBusy(false);
    }
  }

  function handleDisconnect() {
    try {
      clearApiUrl();
      onDisconnect?.();
    } catch (error) {
      setStatus("failed");
      setFeedback(error.message);
    }
  }

  const StatusIcon = status === "checking"
    ? LoaderCircle
    : status === "connected"
      ? CheckCircle2
      : status === "failed"
        ? AlertCircle
        : Wifi;

  const card = (
    <section
      className="connection-card"
      role={isModal ? "dialog" : undefined}
      aria-modal={isModal ? "true" : undefined}
      aria-labelledby="connection-title"
    >
      <div className="connection-brand">
        <div className="brand-mark connection-brand-mark p-2">
          <AudioWaveform size={22} aria-hidden="true" />
        </div>
        <div>
          <p className="connection-brand-name">Subtitle Lab</p>
          <p className="connection-brand-caption">AI-powered subtitle generator</p>
        </div>
        {isModal && onCancel && (
          <button type="button" className="icon-button connection-close" onClick={onCancel} aria-label="Close backend settings">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="connection-intro">
        <span className="connection-kicker">BACKEND CONNECTION</span>
        <h2 id="connection-title">Connect to Backend</h2>
        <p>
          Enter an active Subtitle Lab API endpoint. The app checks the backend before saving this address.
        </p>
      </div>

      {currentUrl && (
        <div className="current-backend">
          <span className="setting-label">Current backend URL</span>
          <code>{currentUrl}</code>
        </div>
      )}

      <form className="connection-form" onSubmit={handleSubmit} noValidate>
        <div className="setting-field">
          <label htmlFor="backend-api-url" className="setting-label">Backend API URL</label>
          <input
            id="backend-api-url"
            type="url"
            inputMode="url"
            autoComplete="url"
            value={draftUrl}
            onChange={handleDraftChange}
            placeholder="https://example.trycloudflare.com"
            aria-describedby="backend-url-help"
            className="nb-control connection-url-input w-full p-3"
            required
            disabled={busy}
          />
          <p id="backend-url-help" className="setting-help">
            Public endpoints must use HTTPS. HTTP is allowed for localhost. Make sure backend CORS allows this site.
          </p>
        </div>

        <div className={`connection-status connection-status-${status}`} role="status" aria-live="polite">
          <StatusIcon size={18} aria-hidden="true" className={status === "checking" ? "animate-spin" : ""} />
          <span className="connection-status-label">{STATUS_LABELS[status] || STATUS_LABELS.idle}</span>
          {feedback && <span className="connection-feedback">{feedback}</span>}
        </div>

        <div className="connection-actions">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={busy || !draftUrl.trim()}
            className="nb-button nb-button-red connection-action-button"
          >
            Test Connection
          </button>
          <button
            type="submit"
            disabled={busy || !draftUrl.trim() || isCheckingSavedBackend}
            className="nb-button nb-button-primary connection-action-button"
          >
            {isEditing ? "Save Backend URL" : "Connect & Continue"}
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </div>

        {isCheckingSavedBackend && (
          <p className="setting-help">Checking the saved backend before opening Subtitle Lab…</p>
        )}
      </form>

      {(currentUrl || (!isModal && initialUrl)) && onDisconnect && (
        <button type="button" onClick={handleDisconnect} disabled={busy} className="connection-disconnect-button">
          Disconnect and remove saved URL
        </button>
      )}
    </section>
  );

  if (isModal) {
    return <div className="connection-overlay">{card}</div>;
  }

  return <main className="connection-shell">{card}</main>;
}

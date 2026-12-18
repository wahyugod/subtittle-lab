import { LoaderCircle, CheckCircle2, AlertCircle } from "lucide-react";

export default function ProcessingStatus({ status, progress, error, onChangeBackend }) {
  if (!status) return null;

  const config = {
    queued: { label: "Menunggu antrean", icon: LoaderCircle },
    processing: { label: "Sedang memproses audio", icon: LoaderCircle },
    completed: { label: "Transkripsi selesai", icon: CheckCircle2 },
    failed: { label: "Transkripsi gagal", icon: AlertCircle },
  };

  const current = config[status] || config.queued;
  const Icon = current.icon;

  return (
    <div className="nb-panel processing-card p-4" data-status={status}>
      <div className="flex items-center gap-3">
        <Icon
          size={20}
          aria-hidden="true"
          className={status === "completed" ? "status-icon" : status === "failed" ? "status-icon" : "status-icon animate-spin"}
        />
        <div className="flex-1">
          <p className="status-label text-sm font-medium">{current.label}</p>
          {error && <p className="error-copy mt-1 break-all text-xs">{error}</p>}
          {error && onChangeBackend && (
            <button
              type="button"
              onClick={onChangeBackend}
              className="nb-button nb-button-yellow mt-3 px-3 py-2 text-xs"
            >
              Reconnect / Change Backend URL
            </button>
          )}
        </div>
      </div>

      {status === "processing" && (
        <>
          <div className="progress-track mt-4 h-3 overflow-hidden">
            <div className="progress-fill h-full" style={{ width: `${progress}%` }} />
          </div>
          <p className="progress-label mt-2 text-right text-xs">{progress}%</p>
        </>
      )}
    </div>
  );
}

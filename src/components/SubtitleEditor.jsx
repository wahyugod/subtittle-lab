import { useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";

function timestamp(seconds) {
  const value = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(value / 60);
  const remaining = (value % 60).toFixed(2);
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(5, "0")}`;
}

export default function SubtitleEditor({
  segments,
  onChange,
  onSeek,
  activeSegmentIndex = -1,
  autoScrollActive = false,
  highlightActiveSegment = true,
}) {
  const activeRowRef = useRef(null);

  useEffect(() => {
    if (!autoScrollActive || activeSegmentIndex < 0) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeRowRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
  }, [activeSegmentIndex, autoScrollActive]);

  function updateSegment(index, field, value) {
    onChange(segments.map((segment, i) =>
      i === index ? { ...segment, [field]: value } : segment
    ));
  }

  function removeSegment(index) {
    onChange(segments.filter((_, i) => i !== index));
  }

  if (!segments.length) {
    return (
      <div className="subtitle-empty p-8 text-center text-sm">
        Hasil subtitle akan muncul di sini.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {segments.map((segment, index) => (
        <div
          key={`${index}-${segment.start}`}
          ref={index === activeSegmentIndex ? activeRowRef : null}
          className={`subtitle-row p-4${highlightActiveSegment && index === activeSegmentIndex ? " is-active" : ""}`}
          aria-current={index === activeSegmentIndex ? "true" : undefined}
        >
          <div className="mb-3 flex items-center justify-between">
            <button onClick={() => onSeek(segment.start)} className="timestamp-button text-xs font-medium">
              #{index + 1} · {timestamp(segment.start)}
            </button>
            <button onClick={() => removeSegment(index)} className="icon-button danger-icon" title="Hapus subtitle" aria-label={`Hapus subtitle ${index + 1}`}>
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>

          <textarea
            aria-label={`Teks subtitle ${index + 1}`}
            value={segment.text}
            onChange={(event) => updateSegment(index, "text", event.target.value)}
            rows={2}
            className="nb-control subtitle-textarea w-full resize-y p-3 text-sm"
          />

          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="field-label text-xs">
              Start (detik)
              <input
                type="number"
                step="0.01"
                min="0"
                value={segment.start}
                onChange={(event) => updateSegment(index, "start", Number(event.target.value))}
                className="nb-control time-input mt-1 w-full p-2 text-sm"
              />
            </label>
            <label className="field-label text-xs">
              End (detik)
              <input
                type="number"
                step="0.01"
                min="0"
                value={segment.end}
                onChange={(event) => updateSegment(index, "end", Number(event.target.value))}
                className="nb-control time-input mt-1 w-full p-2 text-sm"
              />
            </label>
          </div>
        </div>
      ))}
    </div>
  );
}

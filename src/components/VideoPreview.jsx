import { Video, Music } from "lucide-react";

function SubtitleCaption({ segment }) {
  if (!segment?.text?.trim()) return null;

  return (
    <div className="subtitle-preview-overlay" aria-live="off">
      <span className="subtitle-preview-text">{segment.text}</span>
    </div>
  );
}

export default function VideoPreview({
  file,
  previewUrl,
  videoRef,
  onDuration,
  onTimeUpdate,
  currentTime = 0,
  segments = [],
}) {
  function syncMediaTime(event) {
    onTimeUpdate?.(event.currentTarget.currentTime || 0);
  }

  function syncDuration(event) {
    onDuration?.(event.currentTarget.duration);
    syncMediaTime(event);
  }

  const activeSegment = segments.find((segment) => {
    const start = Number(segment.start);
    const end = Number(segment.end);
    return Number.isFinite(start)
      && Number.isFinite(end)
      && currentTime >= start
      && currentTime < end;
  });

  if (!file) {
    return (
      <div className="media-empty flex aspect-video flex-col items-center justify-center">
        <Video size={42} strokeWidth={1.3} aria-hidden="true" />
        <p className="mt-3 text-sm">Preview media akan muncul di sini</p>
      </div>
    );
  }

  if (file.type.startsWith("video/")) {
    return (
      <div className="media-stage media-video-stage">
        <video
          ref={videoRef}
          src={previewUrl}
          controls
          onLoadedMetadata={syncDuration}
          onTimeUpdate={syncMediaTime}
          onSeeked={syncMediaTime}
          onPlay={syncMediaTime}
          className="media-video-element"
        />
        <SubtitleCaption segment={activeSegment} />
      </div>
    );
  }

  if (file.type.startsWith("audio/")) {
    return (
      <div className="audio-preview media-stage flex aspect-video flex-col items-center justify-center">
        <Music size={48} aria-hidden="true" />
        <p className="mt-4 max-w-[80%] truncate text-sm">{file.name}</p>
        <audio
          ref={videoRef}
          src={previewUrl}
          controls
          onLoadedMetadata={syncDuration}
          onTimeUpdate={syncMediaTime}
          onSeeked={syncMediaTime}
          onPlay={syncMediaTime}
          className="mt-5 w-[85%]"
        />
        <SubtitleCaption segment={activeSegment} />
      </div>
    );
  }

  return <p className="error-note">Format media tidak didukung.</p>;
}

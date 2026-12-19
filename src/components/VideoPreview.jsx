import { Video, Music } from "lucide-react";

function SubtitleCaption({ segment, settings, isAudio = false }) {
  if (!segment?.text?.trim()) return null;

  const positionStyles = {
    top: { top: "8%", bottom: "auto", transform: "none" },
    middle: { top: "50%", bottom: "auto", transform: "translateY(-50%)" },
    bottom: { top: "auto", bottom: "8%", transform: "none" },
  };

  return (
    <div className="subtitle-preview-overlay" aria-live="off" style={positionStyles[settings.position]}>
      <span
        className="subtitle-preview-text"
        style={{
          maxWidth: `${settings.maxWidth}%`,
          fontSize: `${settings.fontSize}px`,
          color: isAudio ? settings.audioTextColor : settings.videoTextColor,
          backgroundColor: isAudio ? settings.audioBackgroundColor : settings.videoBackgroundColor,
        }}
      >
        {segment.text}
      </span>
    </div>
  );
}

export default function VideoPreview({
  file,
  previewUrl,
  videoRef,
  onDuration,
  onTimeUpdate,
  segments = [],
  activeSegmentIndex = -1,
  previewSettings = {
    fontSize: 22,
    position: "bottom",
    maxWidth: 100,
    videoTextColor: "#ffffff",
    videoBackgroundColor: "#000000",
    audioTextColor: "#000000",
    audioBackgroundColor: "#ffffff",
  },
}) {
  function syncMediaTime(event) {
    onTimeUpdate?.(event.currentTarget.currentTime || 0);
  }

  function syncDuration(event) {
    onDuration?.(event.currentTarget.duration);
    syncMediaTime(event);
  }

  const activeSegment = segments[activeSegmentIndex];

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
        <SubtitleCaption segment={activeSegment} settings={previewSettings} />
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
        <SubtitleCaption segment={activeSegment} settings={previewSettings} isAudio />
      </div>
    );
  }

  return <p className="error-note">Format media tidak didukung.</p>;
}

import { Video, Music } from "lucide-react";

export default function VideoPreview({ file, previewUrl, videoRef, onDuration }) {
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
      <video
        ref={videoRef}
        src={previewUrl}
        controls
        onLoadedMetadata={(event) => onDuration?.(event.currentTarget.duration)}
        className="media-video aspect-video w-full object-contain"
      />
    );
  }

  if (file.type.startsWith("audio/")) {
    return (
      <div className="audio-preview flex aspect-video flex-col items-center justify-center">
        <Music size={48} aria-hidden="true" />
        <p className="mt-4 max-w-[80%] truncate text-sm">{file.name}</p>
        <audio
          ref={videoRef}
          src={previewUrl}
          controls
          onLoadedMetadata={(event) => onDuration?.(event.currentTarget.duration)}
          className="mt-5 w-[85%]"
        />
      </div>
    );
  }

  return <p className="error-note">Format media tidak didukung.</p>;
}

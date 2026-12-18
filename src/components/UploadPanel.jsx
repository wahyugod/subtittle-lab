import { useRef } from "react";
import { Upload, FileVideo, X } from "lucide-react";

export default function UploadPanel({ file, onFileChange }) {
  const inputRef = useRef(null);

  function handleFile(selectedFile) {
    if (!selectedFile) return;
    const valid = selectedFile.type.startsWith("video/") || selectedFile.type.startsWith("audio/");
    if (!valid) {
      alert("Pilih file video atau audio.");
      return;
    }
    onFileChange(selectedFile);
  }

  return (
    <div className="nb-panel upload-panel rounded-xl border p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="panel-title font-semibold">Media source</h2>
        {file && (
          <button onClick={() => onFileChange(null)} className="icon-button" aria-label="Hapus file">
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="video/*,audio/*"
        hidden
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <button
        onClick={() => inputRef.current?.click()}
        className="upload-target flex w-full flex-col items-center justify-center px-4 py-10"
      >
        {file ? (
          <>
            <FileVideo size={32} className="upload-icon" aria-hidden="true" />
            <span className="upload-file-name mt-3 max-w-full truncate text-sm">{file.name}</span>
            <span className="upload-file-size mt-1 text-xs">{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
          </>
        ) : (
          <>
            <Upload size={32} className="upload-icon" aria-hidden="true" />
            <span className="upload-prompt mt-3 text-sm">Klik untuk memilih media</span>
            <span className="upload-file-size mt-1 text-xs">Video atau audio</span>
          </>
        )}
      </button>
    </div>
  );
}

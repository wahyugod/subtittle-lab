function formatTime(seconds, separator = ",") {
  const totalMs = Math.max(0, Math.round(Number(seconds) * 1000));
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}${separator}${String(ms).padStart(3, "0")}`;
}

export function generateSRT(segments) {
  return segments.map((segment, index) =>
    `${index + 1}\n${formatTime(segment.start)} --> ${formatTime(segment.end)}\n${segment.text}`
  ).join("\n\n");
}

export function generateVTT(segments) {
  const body = segments.map(segment =>
    `${formatTime(segment.start, ".")} --> ${formatTime(segment.end, ".")}\n${segment.text}`
  ).join("\n\n");
  return `WEBVTT\n\n${body}`;
}

export function downloadSubtitle(content, filename, mimeType) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

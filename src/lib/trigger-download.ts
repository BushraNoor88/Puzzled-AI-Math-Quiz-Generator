/** Triggers a browser file download from an in-memory Blob, then cleans up the object URL. */
export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Turns a quiz title into a safe, lowercase, hyphenated filename stem (no extension). */
export function filenameStem(quizTitle: string): string {
  return quizTitle.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
}

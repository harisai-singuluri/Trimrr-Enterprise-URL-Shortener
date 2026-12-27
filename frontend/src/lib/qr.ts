export function downloadQrPng(dataUri: string | null | undefined, filePrefix: string): void {
  if (!dataUri || typeof document === "undefined") {
    return;
  }

  const sanitized = (filePrefix || "trimrr-qr")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/^_+|_+$/g, "");

  const anchor = document.createElement("a");
  anchor.href = dataUri;
  anchor.download = `${sanitized || "trimrr"}-qr.png`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

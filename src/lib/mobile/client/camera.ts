export interface CameraCaptureResult {
  blob: Blob;
  mimeType: string;
  width?: number;
  height?: number;
}

export function isCameraSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

export async function captureFromFileInput(file: File): Promise<CameraCaptureResult> {
  return {
    blob: file,
    mimeType: file.type || "image/jpeg",
  };
}

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const CAMERA_ACCEPT = "image/*,application/pdf";
export const RECEIPT_ACCEPT = "image/*,application/pdf";

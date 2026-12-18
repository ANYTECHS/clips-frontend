"use client";

export interface UploadCoreOptions {
  url: string;
  method: "POST" | "PUT";
  body: XMLHttpRequestBodyInit;
  headers?: Record<string, string>;
  onProgress?: (pct: number) => void;
  networkErrorMessage?: string;
  successErrorMessage?: string;
}

export interface UploadCoreResponse {
  status: number;
  responseText: string;
}

export function uploadWithProgress({
  url,
  method,
  body,
  headers,
  onProgress,
  networkErrorMessage = "Network error during upload. Please check your connection.",
  successErrorMessage = "Upload could not be completed. Please try again.",
}: UploadCoreOptions): Promise<UploadCoreResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    Object.entries(headers ?? {}).forEach(([key, value]) => {
      xhr.setRequestHeader(key, value);
    });

    xhr.upload.onprogress = (event) => {
      onProgress?.(
        event.lengthComputable
          ? Math.round((event.loaded / event.total) * 100)
          : -1,
      );
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ status: xhr.status, responseText: xhr.responseText });
        return;
      }
      reject(new Error(successErrorMessage));
    };
    xhr.onerror = () => reject(new Error(networkErrorMessage));
    xhr.send(body);
  });
}

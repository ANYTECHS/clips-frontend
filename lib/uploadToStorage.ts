"use client";

import apiClient from "./apiClient";
import { uploadToCloudinary, type CloudinaryUploadResult } from "./uploadToCloudinary";
import { uploadWithProgress } from "./uploadCore";

// Files <95MB upload to Cloudinary; >=95MB stream directly to Cloudflare R2
export const HYBRID_UPLOAD_THRESHOLD_BYTES = 95 * 1024 * 1024;
export const MAX_VIDEO_FILE_SIZE_BYTES = 1024 * 1024 * 1024; // 1 GB limit

export interface StorageUploadResult {
  url: string;
  publicId: string;
  bytes: number;
  duration: number | null;
  storageProvider: "cloudinary" | "r2";
  videoId?: string;
}

function sendPutWithProgress(
  targetUrl: string,
  file: File,
  contentType: string,
  onProgress: (pct: number) => void,
) {
  return uploadWithProgress({
    url: targetUrl,
    method: "PUT",
    body: file,
    headers: contentType ? { "Content-Type": contentType } : undefined,
    onProgress,
    networkErrorMessage: "NETWORK_OR_CORS_ERROR",
  });
}

export async function uploadVideoToStorage(
  file: File,
  onProgress: (pct: number) => void
): Promise<StorageUploadResult> {
  if (file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
    throw new Error(
      `File size ${(file.size / (1024 * 1024)).toFixed(1)} MB exceeds the maximum 1 GB upload limit.`
    );
  }

  if (file.size < HYBRID_UPLOAD_THRESHOLD_BYTES) {
    const result: CloudinaryUploadResult = await uploadToCloudinary(file, onProgress);
    return {
      url: result.secureUrl,
      publicId: result.publicId,
      bytes: result.bytes,
      duration: result.duration,
      storageProvider: "cloudinary",
    };
  }

  const contentType = file.type || "video/mp4";

  const response = await apiClient.post("/videos/r2/presign-upload", {
    fileName: file.name,
    contentType,
    fileSize: file.size,
  });

  const data = response.data?.data || response.data;
  const uploadUrl: string = data?.uploadUrl || data?.presignedUrl || data?.url;
  const publicUrl: string | undefined =
    data?.publicUrl ||
    data?.sourceUrl ||
    data?.fileUrl ||
    (typeof uploadUrl === "string" ? uploadUrl.split("?")[0] : undefined);
  const publicId: string =
    data?.publicId || data?.key || data?.objectKey || `r2_${Date.now()}_${file.name}`;

  if (!uploadUrl) {
    throw new Error("Unable to initialize upload. Please try again.");
  }

  try {
    await sendPutWithProgress(uploadUrl, file, contentType, onProgress);
  } catch (err: any) {
    if (err.message === "NETWORK_OR_CORS_ERROR") {
      const proxyUrl = `/api/r2-proxy?url=${encodeURIComponent(uploadUrl)}`;
      try {
        await sendPutWithProgress(proxyUrl, file, contentType, onProgress);
      } catch {
        throw new Error("Video upload failed. Please check your internet connection and try again.");
      }
    } else {
      throw err;
    }
  }

  return {
    url: publicUrl || uploadUrl.split("?")[0],
    publicId,
    bytes: file.size,
    duration: null,
    storageProvider: "r2",
  };
}

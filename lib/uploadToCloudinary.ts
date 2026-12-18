"use client";

import { uploadWithProgress } from "./uploadCore";

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  originalFilename: string;
  duration: number | null;
  bytes: number;
  resourceType: string;
}

// Uploads a File directly from the browser to Cloudinary via unsigned preset
export function uploadToCloudinary(
  file: File,
  onProgress: (pct: number) => void
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const cloudName    = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      reject(
        new Error(
          "Cloudinary is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and " +
          "NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET in your environment variables."
        )
      );
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);
    formData.append("folder", "clipcash_videos");

    void uploadWithProgress({
      url: `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
      method: "POST",
      body: formData,
      onProgress,
    }).then((response) => {
        try {
          const data = JSON.parse(response.responseText);
          resolve({
            secureUrl:        data.secure_url,
            publicId:         data.public_id,
            originalFilename: data.original_filename ?? file.name,
            duration:         typeof data.duration === "number" ? data.duration : null,
            bytes:            data.bytes ?? file.size,
            resourceType:     data.resource_type ?? "video",
          });
        } catch {
          reject(new Error("Failed to parse Cloudinary response."));
        }
    }).catch((error: Error) => reject(error));
  });
}

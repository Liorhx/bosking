export interface PreparedImageResult {
  file: Blob;
  ext: string;
  contentType: string;
  originalBytes: number;
  compressedBytes: number;
  width?: number;
  height?: number;
  wasCompressed: boolean;
}

export interface PreparedVideoResult {
  file: File;
  ext: string;
  contentType: string;
  bytes: number;
  width: number;
  height: number;
  posterBlob: Blob | null;
}

const MAX_IMAGE_EDGE = 1080;
const MAX_VIDEO_DURATION_SEC = 25;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read image file."));
    img.src = src;
  });
}

export async function compressReviewImage(
  file: File
): Promise<PreparedImageResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(
      1,
      MAX_IMAGE_EDGE / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const width = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 800) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      return {
        file,
        ext,
        contentType: file.type || "image/jpeg",
        originalBytes: file.size,
        compressedBytes: file.size,
        wasCompressed: false,
      };
    }

    ctx.drawImage(img, 0, 0, width, height);

    const blob =
      (await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.8)
      )) ||
      (await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.8)
      ));

    if (!blob || blob.size >= file.size) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      return {
        file,
        ext,
        contentType: file.type || "image/jpeg",
        originalBytes: file.size,
        compressedBytes: file.size,
        width: img.naturalWidth,
        height: img.naturalHeight,
        wasCompressed: false,
      };
    }

    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return {
      file: blob,
      ext,
      contentType: blob.type || "image/webp",
      originalBytes: file.size,
      compressedBytes: blob.size,
      width,
      height,
      wasCompressed: true,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Validates short review clips (<= 25s, <= 25MB) and extracts a tiny WebP poster
 * frame in ~80ms instead of blocking the user's phone with 1x JS video re-encoding.
 */
export async function prepareReviewVideo(
  file: File
): Promise<PreparedVideoResult> {
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error(
      "Keep review videos under 25 MB (about 15–25 seconds) for fast upload."
    );
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const info = await new Promise<{
      width: number;
      height: number;
      duration: number;
      posterBlob: Blob | null;
    }>((resolve, reject) => {
      const video = document.createElement("video");
      video.preload = "auto";
      video.muted = true;
      video.playsInline = true;

      let settled = false;
      const done = (posterBlob: Blob | null) => {
        if (settled) return;
        settled = true;
        resolve({
          width: video.videoWidth || 720,
          height: video.videoHeight || 1280,
          duration: Number.isFinite(video.duration) ? video.duration : 0,
          posterBlob,
        });
      };

      video.onerror = () => {
        if (!settled) {
          settled = true;
          reject(new Error("Could not read video file."));
        }
      };

      video.onloadedmetadata = () => {
        if (
          Number.isFinite(video.duration) &&
          video.duration > MAX_VIDEO_DURATION_SEC
        ) {
          settled = true;
          reject(
            new Error(
              `Please upload a short clip under ${MAX_VIDEO_DURATION_SEC} seconds (yours is ${Math.ceil(
                video.duration
              )}s).`
            )
          );
          return;
        }
        try {
          video.currentTime = Math.min(0.2, (video.duration || 1) / 4);
        } catch {
          done(null);
        }
      };

      video.onseeked = () => {
        try {
          const w = video.videoWidth || 480;
          const h = video.videoHeight || 854;
          const scale = Math.min(1, 480 / Math.max(w, h));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            done(null);
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => done(blob), "image/webp", 0.75);
        } catch {
          done(null);
        }
      };

      // Safety fallback if browser does not fire onseeked quickly
      window.setTimeout(() => done(null), 1500);
      video.src = objectUrl;
    });

    const rawExt = file.name.split(".").pop()?.toLowerCase() || "mp4";
    const ext = ["mp4", "webm", "mov", "m4v"].includes(rawExt) ? rawExt : "mp4";

    return {
      file,
      ext,
      contentType: file.type || (ext === "webm" ? "video/webm" : "video/mp4"),
      bytes: file.size,
      width: info.width,
      height: info.height,
      posterBlob: info.posterBlob,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

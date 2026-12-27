export interface CompressedMediaResult {
  file: Blob;
  filename: string;
  originalBytes: number;
  compressedBytes: number;
  width?: number;
  height?: number;
  wasCompressed: boolean;
}

const MAX_IMAGE_EDGE = 1400;
const MAX_VIDEO_EDGE = 720;
const MAX_VIDEO_DURATION_SEC = 60;
const MAX_RAW_VIDEO_BYTES = 60 * 1024 * 1024;
const SKIP_VIDEO_COMPRESSION_UNDER_BYTES = 2.5 * 1024 * 1024;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read image file."));
    img.src = src;
  });
}

function loadVideoMetadata(
  src: string
): Promise<{ video: HTMLVideoElement; width: number; height: number; duration: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;

    const cleanupError = () => reject(new Error("Could not read video file."));
    video.onerror = cleanupError;
    video.onloadedmetadata = () => {
      resolve({
        video,
        width: video.videoWidth || 720,
        height: video.videoHeight || 1280,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
      });
    };
    video.src = src;
  });
}

export async function compressReviewImage(
  file: File
): Promise<CompressedMediaResult> {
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
      return {
        file,
        filename: file.name,
        originalBytes: file.size,
        compressedBytes: file.size,
        wasCompressed: false,
      };
    }

    ctx.drawImage(img, 0, 0, width, height);

    const blob =
      (await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.82)
      )) ||
      (await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.82)
      ));

    if (!blob || blob.size >= file.size) {
      return {
        file,
        filename: file.name,
        originalBytes: file.size,
        compressedBytes: file.size,
        width: img.naturalWidth,
        height: img.naturalHeight,
        wasCompressed: false,
      };
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return {
      file: blob,
      filename: `${baseName}.${ext}`,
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

function getSupportedRecorderMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return null;
}

export async function compressReviewVideo(
  file: File,
  onProgress?: (pct: number) => void
): Promise<CompressedMediaResult> {
  if (file.size > MAX_RAW_VIDEO_BYTES) {
    throw new Error("Video must be 60 MB or smaller before compression.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const { video, width, height, duration } = await loadVideoMetadata(objectUrl);
    if (duration > MAX_VIDEO_DURATION_SEC) {
      throw new Error(
        `Please upload a video under ${MAX_VIDEO_DURATION_SEC} seconds (yours is ${Math.ceil(
          duration
        )}s).`
      );
    }

    const scale = Math.min(1, MAX_VIDEO_EDGE / Math.max(width, height));
    const targetW = Math.max(2, Math.round((width * scale) / 2) * 2);
    const targetH = Math.max(2, Math.round((height * scale) / 2) * 2);

    const mimeType = getSupportedRecorderMimeType();
    const canCaptureCanvas =
      typeof HTMLCanvasElement !== "undefined" &&
      "captureStream" in HTMLCanvasElement.prototype;

    const shouldSkipCompression =
      (file.size <= SKIP_VIDEO_COMPRESSION_UNDER_BYTES && scale === 1) ||
      !mimeType ||
      !canCaptureCanvas;

    if (shouldSkipCompression) {
      onProgress?.(100);
      return {
        file,
        filename: file.name,
        originalBytes: file.size,
        compressedBytes: file.size,
        width,
        height,
        wasCompressed: false,
      };
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        file,
        filename: file.name,
        originalBytes: file.size,
        compressedBytes: file.size,
        width,
        height,
        wasCompressed: false,
      };
    }

    const canvasStream = canvas.captureStream(24);
    const captureFn = (
      video as HTMLVideoElement & { captureStream?: () => MediaStream }
    ).captureStream;
    if (typeof captureFn === "function") {
      try {
        const videoStream = captureFn.call(video);
        for (const audioTrack of videoStream.getAudioTracks()) {
          canvasStream.addTrack(audioTrack);
        }
      } catch {
        // Proceed with video-only track if audio stream cannot be captured
      }
    }

    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(canvasStream, {
      mimeType,
      videoBitsPerSecond: 850_000,
      audioBitsPerSecond: 96_000,
    });

    const recordedBlob = await new Promise<Blob>((resolve, reject) => {
      let rafId = 0;
      let finished = false;

      const finish = () => {
        if (finished) return;
        finished = true;
        cancelAnimationFrame(rafId);
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      };

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: mimeType }));
      };
      recorder.onerror = () => {
        cancelAnimationFrame(rafId);
        reject(new Error("Video compression failed."));
      };

      const renderFrame = () => {
        if (video.paused || video.ended) {
          finish();
          return;
        }
        ctx.drawImage(video, 0, 0, targetW, targetH);
        if (duration > 0) {
          onProgress?.(
            Math.min(99, Math.round((video.currentTime / duration) * 100))
          );
        }
        rafId = requestAnimationFrame(renderFrame);
      };

      video.onended = finish;
      recorder.start(250);
      video.currentTime = 0;
      video
        .play()
        .then(() => {
          rafId = requestAnimationFrame(renderFrame);
        })
        .catch(() => {
          finish();
          reject(new Error("Browser blocked offscreen video playback."));
        });
    }).catch(() => null);

    onProgress?.(100);

    if (
      !recordedBlob ||
      recordedBlob.size === 0 ||
      recordedBlob.size >= file.size
    ) {
      return {
        file,
        filename: file.name,
        originalBytes: file.size,
        compressedBytes: file.size,
        width,
        height,
        wasCompressed: false,
      };
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    const ext = mimeType.includes("mp4") ? "mp4" : "webm";
    return {
      file: recordedBlob,
      filename: `${baseName}.${ext}`,
      originalBytes: file.size,
      compressedBytes: recordedBlob.size,
      width: targetW,
      height: targetH,
      wasCompressed: true,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function optimizeCloudinaryDeliveryUrl(
  secureUrl: string,
  type: "image" | "video"
): { url: string; posterUrl?: string } {
  if (!secureUrl.includes("res.cloudinary.com") || !secureUrl.includes("/upload/")) {
    return { url: secureUrl };
  }

  if (type === "image") {
    return {
      url: secureUrl.replace("/upload/", "/upload/f_auto,q_auto:good,w_1000,c_limit/"),
    };
  }

  const optimizedVideoUrl = secureUrl.replace(
    "/upload/",
    "/upload/vc_auto,q_auto:good,w_720,c_limit/"
  );
  const posterUrl = secureUrl
    .replace("/upload/", "/upload/so_0,f_jpg,q_auto,w_480,c_limit/")
    .replace(/\.(mp4|webm|mov|m4v)(\?.*)?$/i, ".jpg$2");

  return {
    url: optimizedVideoUrl,
    posterUrl,
  };
}

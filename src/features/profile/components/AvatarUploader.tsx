"use client";

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent } from "react";
import { Camera, RotateCw } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useNotification } from "@/components/Notification/NotificationProvider";
import { useUploadAvatarMutation } from "@/redux/queries/profile";
import { avatarUrl } from "@/lib/avatar-url";
import { getApiErrorMessage } from "@/lib/get-api-error";

const SIZE = 512; // interactive cropper preview resolution
const ICON_SIZE = 192; // crisp square icon size for profile (<=144px) & navbar (36px)
const FALLBACK_ICON_SIZE = 128;
const TARGET_BYTES = 35 * 1024; // aim under 35 KB (most avatars end up 4–12 KB)
const MAX_BYTES = 64 * 1024; // hard limit matching the backend

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

function resizeCanvas(source: HTMLCanvasElement, size: number) {
  const out = document.createElement("canvas");
  out.width = size;
  out.height = size;
  const ctx = out.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, size, size);
  return out;
}

async function optimizeAvatarIcon(source: HTMLCanvasElement): Promise<Blob | null> {
  // Prefer WebP (30–50% smaller than JPEG); fall back to JPEG if unsupported.
  const resized = resizeCanvas(source, ICON_SIZE);
  if (!resized) return null;

  const probe = await canvasToBlob(resized, "image/webp", 0.8);
  const mimeType = probe?.type === "image/webp" ? "image/webp" : "image/jpeg";

  const qualities = [0.82, 0.72, 0.62, 0.52];
  let best: Blob | null = null;

  for (const quality of qualities) {
    const blob = await canvasToBlob(resized, mimeType, quality);
    if (!blob) continue;
    best = blob;
    if (blob.size <= TARGET_BYTES) return blob;
  }

  // Extra safety for very detailed/noisy images: step down to 128x128 icon.
  const small = resizeCanvas(source, FALLBACK_ICON_SIZE);
  if (small) {
    for (const quality of [0.75, 0.6, 0.5]) {
      const blob = await canvasToBlob(small, mimeType, quality);
      if (!blob) continue;
      best = blob;
      if (blob.size <= TARGET_BYTES) return blob;
    }
  }

  return best;
}

export function AvatarUploader({ avatar, name }: { avatar?: string | null; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [image, setImage] = useState<ImageBitmap | null>(null);
  const [view, setView] = useState({ zoom: 1, turns: 0, x: 0, y: 0 });
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [upload, { isLoading }] = useUploadAvatarMutation();
  const isBusy = isOptimizing || isLoading;
  const { notification } = useNotification();

  // Draw the picture again after every adjustment.
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !image) return;
    const scale = (SIZE / Math.min(image.width, image.height)) * view.zoom;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.save();
    ctx.translate(SIZE / 2 + view.x, SIZE / 2 + view.y);
    ctx.rotate((view.turns * Math.PI) / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(image, -image.width / 2, -image.height / 2);
    ctx.restore();
  }, [image, view]);

  // Keep the picture covering the whole circle.
  const clamp = (next: typeof view) => {
    if (!image) return next;
    const scale = (SIZE / Math.min(image.width, image.height)) * next.zoom;
    const sideways = next.turns % 2 === 1;
    const maxX = ((sideways ? image.height : image.width) * scale - SIZE) / 2;
    const maxY = ((sideways ? image.width : image.height) * scale - SIZE) / 2;
    return {
      ...next,
      x: Math.max(-maxX, Math.min(maxX, next.x)),
      y: Math.max(-maxY, Math.min(maxY, next.y)),
    };
  };
  const move = (dx: number, dy: number) =>
    setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allows choosing the same file again
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
      notification.error({ title: "Choose another file", description: "Use a JPG, PNG or WebP up to 5 MB." });
      return;
    }
    try {
      setImage(await createImageBitmap(file));
      setView({ zoom: 1, turns: 0, x: 0, y: 0 });
    } catch {
      notification.error({ title: "Cannot open image", description: "The file may be damaged." });
    }
  };

  const drag = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return;
    const ratio = SIZE / event.currentTarget.clientWidth;
    move((event.clientX - last.current.x) * ratio, (event.clientY - last.current.y) * ratio);
    last.current = { x: event.clientX, y: event.clientY };
  };

  const nudge = (event: KeyboardEvent) => {
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16],
    };
    if (!step[event.key]) return;
    event.preventDefault();
    move(...step[event.key]);
  };

  const save = async () => {
    if (!canvas.current) return;
    setIsOptimizing(true);
    try {
      const blob = await optimizeAvatarIcon(canvas.current);
      if (!blob) {
        notification.error({ title: "Optimization failed", description: "Could not process this image." });
        return;
      }
      if (blob.size > MAX_BYTES) {
        notification.error({
          title: "Image too detailed",
          description: "Zoom in or choose a simpler photo so it fits under 64 KB.",
        });
        return;
      }
      await upload(blob).unwrap();
      setImage(null);
      const sizeKb = Math.max(1, Math.round(blob.size / 1024));
      notification.success({
        title: "Picture saved",
        description: `Your profile icon is updated (${sizeKb} KB).`,
      });
    } catch (error) {
      notification.error({ title: "Upload failed", description: getApiErrorMessage(error) });
    } finally {
      setIsOptimizing(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />

      {!image ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label="Change profile picture"
          className="group relative rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          <Avatar className="size-32 sm:size-36">
            <AvatarImage src={avatarUrl(avatar)} alt={name} className="object-cover" />
            <AvatarFallback className="text-4xl">{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="absolute right-1 bottom-1 rounded-full border bg-background p-2 group-hover:bg-muted">
            <Camera className="size-4" aria-hidden />
          </span>
        </button>
      ) : (
        <div className="flex w-full max-w-72 flex-col gap-3">
          <div className="relative overflow-hidden rounded-xl">
            <canvas
              ref={canvas}
              width={SIZE}
              height={SIZE}
              tabIndex={0}
              aria-label="Drag or use arrow keys to position your picture"
              className="aspect-square w-full cursor-grab touch-none active:cursor-grabbing"
              onKeyDown={nudge}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                last.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={drag}
              onPointerUp={() => (last.current = null)}
              onPointerCancel={() => (last.current = null)}
            />
            {/* Shows what the round avatar will keep */}
            <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgba(0,0,0,0.55)]" />
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range" min={1} max={3} step={0.01} value={view.zoom} aria-label="Zoom"
              className="w-full accent-primary"
              onChange={(e) => {
                const zoom = Number(e.target.value);
                setView((v) => clamp({ ...v, zoom }));
              }}
            />
            <Button type="button" variant="outline" size="icon" aria-label="Rotate"
              onClick={() => setView((v) => clamp({ ...v, turns: (v.turns + 1) % 4, x: 0, y: 0 }))}>
              <RotateCw />
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" disabled={isBusy} onClick={() => setImage(null)}>Cancel</Button>
            <Button type="button" disabled={isBusy} onClick={save}>{isOptimizing ? "Optimizing..." : isLoading ? "Saving..." : "Save picture"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

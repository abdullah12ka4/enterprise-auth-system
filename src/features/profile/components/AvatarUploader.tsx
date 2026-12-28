"use client";

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent } from "react";
import { Camera, RotateCw } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useNotification } from "@/components/Notification/NotificationProvider";
import { useUploadAvatarMutation } from "@/redux/queries/profile";
import { avatarUrl } from "@/lib/avatar-url";
import { getApiErrorMessage } from "@/lib/get-api-error";

const SIZE = 512; // size of the saved picture

export function AvatarUploader({ avatar, name }: { avatar?: string | null; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [image, setImage] = useState<ImageBitmap | null>(null);
  const [view, setView] = useState({ zoom: 1, turns: 0, x: 0, y: 0 });
  const [upload, { isLoading }] = useUploadAvatarMutation();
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

  const save = () =>
    canvas.current?.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await upload(blob).unwrap();
        setImage(null);
        notification.success({ title: "Picture saved", description: "Your profile picture is updated." });
      } catch (error) {
        notification.error({ title: "Upload failed", description: getApiErrorMessage(error) });
      }
    }, "image/jpeg", 0.9);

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
            <Button type="button" variant="outline" disabled={isLoading} onClick={() => setImage(null)}>Cancel</Button>
            <Button type="button" disabled={isLoading} onClick={save}>{isLoading ? "Saving..." : "Save picture"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

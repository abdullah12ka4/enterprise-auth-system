// Uploaded icons are stored as compact data URLs; cloud/other avatars are full links or legacy API paths.
export function avatarUrl(avatar?: string | null) {
  if (!avatar) return undefined;
  if (
    avatar.startsWith("data:image/webp;base64,") ||
    avatar.startsWith("data:image/jpeg;base64,") ||
    avatar.startsWith("http://") ||
    avatar.startsWith("https://")
  ) {
    return avatar;
  }
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
  return avatar.startsWith("/") ? `${base}${avatar}` : undefined;
}

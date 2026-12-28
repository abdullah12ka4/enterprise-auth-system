// Uploaded pictures are stored as paths on the API; other avatars are full links.
export function avatarUrl(avatar?: string | null) {
  if (!avatar) return undefined;
  return avatar.startsWith("/")
    ? `${process.env.NEXT_PUBLIC_API_URL}${avatar}`
    : avatar;
}

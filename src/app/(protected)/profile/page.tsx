// REPLACED: the old page with the profile screen.
// WHY: The form is a client component, and this page stays a server component for "instant".
import { ProfileView } from "@/features/profile/components/ProfileView";

export const instant = false;

export default function ProfilePage() {
  return <ProfileView />;
}

"use client";

import Link from "next/link";
import {
  LayoutDashboard,
  User,
  LogOut,
  ChevronDown,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// ADDED: avatarUrl helper.
// WHY: Uploaded pictures are saved as API paths.
import { avatarUrl } from "@/lib/avatar-url";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useAppSelector } from "@/redux/hooks";
import { ModeToggle } from "@/components/theme/mode-toggle";

export function UserMenu() {
  const { user } = useAppSelector((state) => state.auth);
  const { logout, isLoading } = useLogout();

  const initials = user?.firstName?.charAt(0)?.toUpperCase() || "U";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild className="cursor-pointer">
        <button
          className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Open user menu"
        >
          <Avatar className="h-9 w-9">
            <AvatarImage
              // REPLACED: the avatar src value.
              // WHY: Adds the API address so the picture loads in the menu.
              src={avatarUrl(user?.avatar)}
              alt={user?.firstName ?? "User"}
            />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>

          {/* <span className="hidden text-sm font-medium sm:block">
            {user?.firstName}
          </span> */}

          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56 cursor-pointer">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-1">
            <span className="font-medium">{user?.firstName}</span>
            <span className="text-xs text-muted-foreground">{user?.email}</span>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem asChild className="cursor-pointer">
            <Link href="/dashboard">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Dashboard
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem asChild className="cursor-pointer">
            <Link href="/profile">
              <User className="mr-2 h-4 w-4" />
              My Profile
            </Link>
          </DropdownMenuItem>

        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem className="flex justify-between cursor-pointer">
          Mode Toggle
          <ModeToggle />
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          onSelect={(event) => {
            event.preventDefault();
            if (!isLoading) logout();
          }}
          disabled={isLoading}
          className="text-destructive focus:text-destructive cursor-pointer"
        >
          <LogOut className="mr-2 h-4 w-4" />
          {isLoading ? "Signing out..." : "Logout"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

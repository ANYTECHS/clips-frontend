import React from "react";
import Image from "next/image";

interface UserAvatarProps {
  user: any;
  size?: "sm" | "md" | "lg";
  className?: string;
  /**
   * #1587: overrides the alt text's display name. Defaults to the same
   * username/fullName/email chain already used to seed the placeholder
   * avatar, so every existing caller gets a meaningful alt without a
   * call-site change.
   */
  name?: string;
}

export default function UserAvatar({ user, size = "md", className = "", name }: UserAvatarProps) {
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-12 h-12"
  };

  const seed = user?.username || user?.profile?.username || user?.fullName || user?.email || "Guest";
  const avatarUrl = user?.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
  const displayName = name || seed;

  return (
    <div className={`${sizeClasses[size]} rounded-full border border-white/10 overflow-hidden bg-zinc-800 relative ${className}`}>
      <Image
        src={avatarUrl}
        alt={`${displayName}'s avatar`}
        fill
        sizes="(max-width: 768px) 32px, 48px"
        className="object-cover"
        unoptimized
      />
    </div>
  );
}

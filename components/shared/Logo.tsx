import React from "react";
import Link from "next/link";
import Image from "next/image";

interface LogoProps {
  variant?: "simple" | "full";
  className?: string;
  size?: number;
}

export default function Logo({ variant = "full", className = "", size = 32 }: LogoProps) {
  if (variant === "simple") {
    return (
      <div
        className={`relative rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <Image
          src="/logo.webp"
          alt="enclips"
          width={size}
          height={size}
          className="object-contain w-full h-full rounded-lg"
          priority
        />
      </div>
    );
  }

  return (
    // #1597: aria-label names the link once ("enclips home") so a screen
    // reader doesn't also narrate the image's own alt text plus the
    // visible "en"/"clips" spans — the image below is aria-hidden and has
    // no alt (purely decorative once the link itself is labeled).
    <Link
      href="/"
      aria-label="enclips home"
      className={`flex items-center gap-2.5 text-[20px] font-extrabold tracking-tight text-[#B6FF4A] hover:opacity-90 transition-opacity ${className}`}
    >
      <div
        className="relative rounded-[8px] overflow-hidden flex-shrink-0"
        style={{ width: size, height: size }}
      >
        <Image
          src="/logo.webp"
          alt=""
          aria-hidden="true"
          width={size}
          height={size}
          className="object-contain w-full h-full rounded-[8px]"
          priority
        />
      </div>
      <span aria-hidden="true">
      <span className="font-extrabold tracking-tight text-white">en</span>
      <span className="font-extrabold tracking-tight text-[#B6FF4A]">clips</span>
      </span>
    </Link>
  );
}

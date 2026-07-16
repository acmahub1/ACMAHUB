import React from "react";
import acmaLogoImg from "../assets/images/acma_logo_1783841163568.jpg";

interface AcmaHubLogoProps {
  variant?: "full" | "compact" | "icon";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

export default function AcmaHubLogo({ variant = "full", size = "md", className = "" }: AcmaHubLogoProps) {
  // We use the original uploaded image file directly, as requested by the user, keeping the exact design
  // The height for "md" is exactly h-12 (48px) to satisfy the navbar layout requirement
  const heightClass = {
    sm: "h-8",
    md: "h-12", // 48px
    lg: "h-16",
    xl: "h-20"
  }[size];

  return (
    <div id="acma-logo-root" className={`flex items-center justify-start ${className}`}>
      <img
        src={acmaLogoImg}
        alt="ACMA Hub Logo"
        className={`${heightClass} w-auto object-contain rounded-lg shadow-md mix-blend-multiply`}
        style={{ mixBlendMode: "multiply" }}
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

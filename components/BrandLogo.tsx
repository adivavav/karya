import React from "react";

interface BrandLogoProps {
  inverted?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Minimalist architectural K-monogram mark:
 * Precision vertical pillar + two interlocking geometric facets.
 */
export function BrandLogo({
  inverted = false,
  compact = false,
  className = "",
}: BrandLogoProps) {
  const primary = inverted ? "#FFFFFF" : "#111111";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        aria-hidden="true"
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        className="shrink-0"
      >
        {/* Crisp vertical stem */}
        <rect x="3" y="3" width="4.5" height="22" rx="1.5" fill={primary} />
        {/* Upper diagonal precision arm */}
        <path d="M10.5 14L20.5 3H25L15 14H10.5Z" fill={primary} />
        {/* Lower cobalt accent facet */}
        <path d="M12.5 14L25 25H19.8L10.5 16.5L12.5 14Z" fill="#2E4BFF" />
      </svg>
      {!compact && (
        <span
          className={`font-serif text-[25px] leading-none tracking-[-0.01em] transition-colors duration-300 ${
            inverted ? "text-white" : "text-[#111111]"
          }`}
        >
          KARYA
        </span>
      )}
    </span>
  );
}

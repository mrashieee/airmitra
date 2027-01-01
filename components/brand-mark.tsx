import { cn } from "@/lib/ui";

/** AirMitra brand mark: a house with an air line. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      role="img"
      aria-label="AirMitra"
      className={cn("shrink-0", className)}
    >
      <rect width="512" height="512" rx="112" fill="#0B3B36" />
      <path
        d="M112 274 256 142l144 132"
        fill="none"
        stroke="#F3EFE5"
        strokeWidth="34"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M156 318h188c30 0 54 20 54 44s-24 44-54 44"
        fill="none"
        stroke="#7DD3C7"
        strokeWidth="28"
        strokeLinecap="round"
      />
      <path
        d="M196 360h112"
        fill="none"
        stroke="#F3EFE5"
        strokeWidth="18"
        strokeLinecap="round"
        opacity=".8"
      />
    </svg>
  );
}

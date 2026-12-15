import { cn } from "@/lib/utils";

/**
 * Four-pointed star mark used to brand Dox AI.
 * Renders in `currentColor`, so wrap it in a colored surface to tint it.
 */
export function GeminiMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path d="M12 1c.7 6.1 4.9 10.3 11 11-6.1.7-10.3 4.9-11 11-.7-6.1-4.9-10.3-11-11C7.1 11.3 11.3 7.1 12 1Z" />
    </svg>
  );
}

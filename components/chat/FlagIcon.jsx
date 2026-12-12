import { cn } from "cn";

export function FlagIcon({ code, className }) {
  if (code === "id") {
    return (
      <svg
        viewBox="0 0 24 16"
        aria-hidden="true"
        className={cn("h-3.5 w-5 shrink-0 rounded-[2px] border border-border/60", className)}
      >
        <rect width="24" height="8" y="0" fill="#CE1126" />
        <rect width="24" height="8" y="8" fill="#FFFFFF" />
      </svg>
    );
  }

  if (code === "en") {
    return (
      <svg
        viewBox="0 0 24 16"
        aria-hidden="true"
        className={cn("h-3.5 w-5 shrink-0 rounded-[2px] border border-border/60", className)}
      >
        <rect width="24" height="16" fill="#FFFFFF" />
        <rect width="24" height="2.3" y="0" fill="#B22234" />
        <rect width="24" height="2.3" y="4.6" fill="#B22234" />
        <rect width="24" height="2.3" y="9.2" fill="#B22234" />
        <rect width="24" height="2.3" y="13.7" fill="#B22234" />
        <rect width="10.5" height="9.2" fill="#3C3B6E" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 16"
      aria-hidden="true"
      className={cn("h-3.5 w-5 shrink-0 rounded-[2px] border border-border/60", className)}
    >
      <rect width="24" height="16" fill="#FFFFFF" />
      <circle cx="12" cy="8" r="4.5" fill="#BC002D" />
    </svg>
  );
}

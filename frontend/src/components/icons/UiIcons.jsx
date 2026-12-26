function StrokeIcon({
  children,
  className = "h-5 w-5",
  strokeWidth = 2,
  viewBox = "0 0 24 24",
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function EyeIcon({ className = "h-5 w-5", strokeWidth = 1.8 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </StrokeIcon>
  );
}

export function EyeOffIcon({ className = "h-5 w-5", strokeWidth = 1.8 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </StrokeIcon>
  );
}

export function CheckIcon({ className = "h-4 w-4", strokeWidth = 2.5 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <path d="M20 6 9 17l-5-5" />
    </StrokeIcon>
  );
}

export function ArrowRightIcon({ className = "h-4 w-4", strokeWidth = 2.5 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </StrokeIcon>
  );
}

export function ChevronUpIcon({ className = "h-5 w-5", strokeWidth = 2.5 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <path d="m18 15-6-6-6 6" />
    </StrokeIcon>
  );
}

export function ChevronDownIcon({ className = "h-4 w-4", strokeWidth = 1.8 }) {
  return (
    <StrokeIcon
      className={className}
      strokeWidth={strokeWidth}
      viewBox="0 0 20 20"
    >
      <path d="m5 7.5 5 5 5-5" />
    </StrokeIcon>
  );
}

export function LogOutIcon({ className = "h-4 w-4", strokeWidth = 1.8 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
    </StrokeIcon>
  );
}

export function ThumbsUpIcon({ className = "h-4 w-4", strokeWidth = 1.8 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </StrokeIcon>
  );
}

export function ThumbsDownIcon({ className = "h-4 w-4", strokeWidth = 1.8 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <path d="M17 14V2" />
      <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" />
    </StrokeIcon>
  );
}

export function MailIcon({ className = "h-4 w-4", strokeWidth = 2 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </StrokeIcon>
  );
}

export function InfoCircleIcon({ className = "h-4 w-4", strokeWidth = 2 }) {
  return (
    <StrokeIcon className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" />
    </StrokeIcon>
  );
}

export function HomeIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M11.47 3.84a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 1-1.06 1.06l-.97-.97V19.5a1.5 1.5 0 0 1-1.5 1.5h-3a.75.75 0 0 1-.75-.75V16.5h-3v3.75a.75.75 0 0 1-.75.75h-3a1.5 1.5 0 0 1-1.5-1.5v-6.88l-.97.97a.75.75 0 0 1-1.06-1.06l8.69-8.69Z" />
    </svg>
  );
}

export function FacebookIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 8h3V4h-3c-3.31 0-6 2.69-6 6v2H5v4h3v6h4v-6h3.3l.7-4h-4v-2c0-1.1.9-2 2-2Z" />
    </svg>
  );
}

export function YouTubeIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
    </svg>
  );
}

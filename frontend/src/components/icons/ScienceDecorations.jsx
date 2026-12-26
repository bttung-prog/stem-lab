export function MoleculeDecoration({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <circle cx="24" cy="48" r="7" />
      <circle cx="62" cy="26" r="7" />
      <circle cx="92" cy="54" r="7" />
      <path d="M30 44 56 30M68 31 86 49" />
    </svg>
  );
}

export function FlaskDecoration({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <path d="M28 16h24M34 16v30l-18 42a8 8 0 0 0 7.4 11h33.2a8 8 0 0 0 7.4-11L46 46V16" />
      <path d="M23 76h34" />
    </svg>
  );
}

export function AtomDecoration({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <ellipse cx="50" cy="50" rx="36" ry="14" transform="rotate(30 50 50)" />
      <ellipse cx="50" cy="50" rx="36" ry="14" transform="rotate(-30 50 50)" />
      <ellipse cx="50" cy="50" rx="36" ry="14" transform="rotate(90 50 50)" />
      <circle cx="50" cy="50" r="4" fill="currentColor" />
    </svg>
  );
}

export function AtomCoreDecoration({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={className}
    >
      <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(30 60 60)" />
      <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(-30 60 60)" />
      <ellipse cx="60" cy="60" rx="46" ry="18" transform="rotate(90 60 60)" />
      <circle cx="24" cy="36" r="3" fill="currentColor" />
      <circle cx="96" cy="84" r="3" fill="currentColor" />
      <circle cx="88" cy="28" r="2.5" fill="currentColor" />
    </svg>
  );
}

export function LeafDecoration({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <path d="M18 62C18 32 42 16 64 16c0 24-16 46-46 46Z" />
      <path d="M18 62 48 32" />
    </svg>
  );
}

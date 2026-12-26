import { EyeOffIcon } from "@/components/icons/UiIcons";

function FeatureStrokeIcon({ children, className = "h-5 w-5", strokeWidth = 2 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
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

export function FlaskIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <path d="M9 3h6" />
      <path d="M10 3v5.6a2 2 0 0 1-.4 1.2L5.2 16a3 3 0 0 0 2.4 4.8h8.8a3 3 0 0 0 2.4-4.8l-4.4-6.2a2 2 0 0 1-.4-1.2V3" />
      <path d="M7.5 15h9" />
    </FeatureStrokeIcon>
  );
}

export function BookOpenIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <path d="M12 7v14" />
      <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
    </FeatureStrokeIcon>
  );
}

export function BookXIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
      <path d="m14.5 7-5 5" />
      <path d="m9.5 7 5 5" />
    </FeatureStrokeIcon>
  );
}

export function MonitorPlayIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <polygon
        points="10 7.5 15 10 10 12.5 10 7.5"
        fill="currentColor"
        stroke="none"
      />
    </FeatureStrokeIcon>
  );
}

export function PointerIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <path d="M14 4.1 12 6" />
      <path d="m5.1 8-2.9-.8" />
      <path d="m6 12-1.9 2" />
      <path d="M7.2 2.2 8 5.1" />
      <path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z" />
    </FeatureStrokeIcon>
  );
}

export function ScanEyeIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <path d="M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0" />
    </FeatureStrokeIcon>
  );
}

export function LightbulbIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </FeatureStrokeIcon>
  );
}

export function ClipboardCheckIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="m9 12 2 2 4-4" />
      <path d="M9 17h6" />
    </FeatureStrokeIcon>
  );
}

export function HelpCircleIcon({ className = "h-5 w-5" }) {
  return (
    <FeatureStrokeIcon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </FeatureStrokeIcon>
  );
}

function FeatureEyeOffIcon(props) {
  return <EyeOffIcon strokeWidth={2} {...props} />;
}

const STEM_ICON_MAP = {
  "book-x": BookXIcon,
  "monitor-play": MonitorPlayIcon,
  flask: FlaskIcon,
  "flask-gear": FlaskIcon,
  pointer: PointerIcon,
  "eye-off": FeatureEyeOffIcon,
  "scan-eye": ScanEyeIcon,
  "book-open": BookOpenIcon,
  "book-bulb": BookOpenIcon,
  lightbulb: LightbulbIcon,
  "clipboard-steps": ClipboardCheckIcon,
  "quiz-badge": HelpCircleIcon,
};

export function StemIcon({ name, fallback = "lightbulb", className = "h-5 w-5" }) {
  const Icon = STEM_ICON_MAP[name] || STEM_ICON_MAP[fallback] || LightbulbIcon;
  return <Icon className={className} />;
}

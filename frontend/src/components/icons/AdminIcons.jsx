function AdminIconBase({
  children,
  className = "h-5 w-5",
  strokeWidth = 1.85,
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

export function OverviewIcon({ className = "h-5 w-5", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </AdminIconBase>
  );
}

export function GradesIcon({ className = "h-5 w-5", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M12 3 3 7.5 12 12l9-4.5L12 3Z" />
      <path d="M3 12.5 12 17l9-4.5" />
      <path d="M3 17.5 12 22l9-4.5" />
    </AdminIconBase>
  );
}

export function TopicsIcon({ className = "h-5 w-5", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H9l2 2.5h7.5A2.5 2.5 0 0 1 21 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11Z" />
      <path d="M7.5 12h9" />
      <path d="M7.5 15.5h6" />
    </AdminIconBase>
  );
}

export function LessonsIcon({ className = "h-5 w-5", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M9 7.5h6.5" />
      <path d="M9 11h4.5" />
    </AdminIconBase>
  );
}

export function QuizBankIcon({ className = "h-5 w-5", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8" />
      <path d="M8 12h5" />
      <path d="m8 16 1.5 1.5L12.5 14.5" />
    </AdminIconBase>
  );
}

export function AttemptsIcon({ className = "h-5 w-5", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M12 7v5l3 2" />
      <circle cx="12" cy="12" r="8.5" />
    </AdminIconBase>
  );
}

export function UsersIcon({ className = "h-5 w-5", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" />
      <path d="M16 5.5a3 3 0 0 1 0 5.5" />
      <path d="M18 14.5a5 5 0 0 1 3.5 5" />
    </AdminIconBase>
  );
}

export function SidebarCollapseIcon({ className = "h-4 w-4", strokeWidth = 1.9 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      <path d="m15 9-3 3 3 3" />
    </AdminIconBase>
  );
}

export function SidebarExpandIcon({ className = "h-4 w-4", strokeWidth = 1.9 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      <path d="m13 9 3 3-3 3" />
    </AdminIconBase>
  );
}

export function MenuIcon({ className = "h-5 w-5", strokeWidth = 2 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </AdminIconBase>
  );
}

export function CloseIcon({ className = "h-5 w-5", strokeWidth = 2 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </AdminIconBase>
  );
}

export function PlusIcon({ className = "h-4 w-4", strokeWidth = 2.1 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </AdminIconBase>
  );
}

export function SearchIcon({ className = "h-4 w-4", strokeWidth = 1.9 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </AdminIconBase>
  );
}

export function EditIcon({ className = "h-4 w-4", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
    </AdminIconBase>
  );
}

export function TrashIcon({ className = "h-4 w-4", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </AdminIconBase>
  );
}

export function BarChartIcon({ className = "h-4 w-4", strokeWidth = 1.9 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M4 20h16" />
      <path d="M7 20v-7" />
      <path d="M12 20V7" />
      <path d="M17 20v-11" />
    </AdminIconBase>
  );
}

export function ExternalSiteIcon({ className = "h-4 w-4", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </AdminIconBase>
  );
}

export function ArrowLeftIcon({ className = "h-4 w-4", strokeWidth = 2 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </AdminIconBase>
  );
}

export function ArrowUpIcon({ className = "h-4 w-4", strokeWidth = 2 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M12 19V5" />
      <path d="m5 12 7-7 7 7" />
    </AdminIconBase>
  );
}

export function ArrowDownIcon({ className = "h-4 w-4", strokeWidth = 2 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M12 5v14" />
      <path d="m19 12-7 7-7-7" />
    </AdminIconBase>
  );
}

export function LockIcon({ className = "h-4 w-4", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 1 1 8 0v4" />
    </AdminIconBase>
  );
}

export function UnlockIcon({ className = "h-4 w-4", strokeWidth = 1.85 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 7.4-2" />
    </AdminIconBase>
  );
}

export function AlertIcon({ className = "h-4 w-4", strokeWidth = 2 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16.5h.01" />
    </AdminIconBase>
  );
}

export function CheckCircleIcon({ className = "h-4 w-4", strokeWidth = 2 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.2 2.3 2.3 4.7-5" />
    </AdminIconBase>
  );
}

export function UploadListIcon({ className = "h-4 w-4", strokeWidth = 1.9 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M12 3v11" />
      <path d="m8 7 4-4 4 4" />
      <path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
    </AdminIconBase>
  );
}

export function ShieldIcon({ className = "h-4 w-4", strokeWidth = 1.9 }) {
  return (
    <AdminIconBase className={className} strokeWidth={strokeWidth}>
      <path d="M12 3 4 6.5V12c0 4.8 3.4 8.2 8 9.5 4.6-1.3 8-4.7 8-9.5V6.5L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </AdminIconBase>
  );
}

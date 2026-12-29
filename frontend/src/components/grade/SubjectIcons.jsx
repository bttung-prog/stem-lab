export function SubjectIcon({ subjectId, className = "h-6 w-6" }) {
  const props = {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
  };

  switch (subjectId) {
    case "khtn":
      return (
        <svg {...props}>
          <path d="M9 3h6" />
          <path d="M10 3v5.6a2 2 0 0 1-.4 1.2L5.2 16a3 3 0 0 0 2.4 4.8h8.8a3 3 0 0 0 2.4-4.8l-4.4-6.2a2 2 0 0 1-.4-1.2V3" />
          <path d="M7.5 15h9" />
          <circle cx="11" cy="18" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="14" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );
    case "cong-nghe":
    case "co-khi":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );
    case "ve-ky-thuat":
      return (
        <svg {...props}>
          <path d="M3 20h18L3 4v16Z" />
          <path d="M7 16h5.5L7 10.5V16Z" />
        </svg>
      );
    case "vat-ly":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(90 12 12)" />
        </svg>
      );
    case "hoa-hoc":
      return (
        <svg {...props}>
          <path d="M9 3h6" />
          <path d="M10 3v5.6a2 2 0 0 1-.4 1.2L5.2 16a3 3 0 0 0 2.4 4.8h8.8a3 3 0 0 0 2.4-4.8l-4.4-6.2a2 2 0 0 1-.4-1.2V3" />
          <path d="M7.5 15h9" />
        </svg>
      );
    case "sinh-hoc":
      return (
        <svg {...props}>
          <path d="M6 18h8" />
          <path d="M3 22h18" />
          <path d="M14 22a7 7 0 1 0 0-14h-1" />
          <path d="M9 14h2" />
          <path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z" />
          <path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3" />
        </svg>
      );
    case "xac-suat":
      return (
        <svg {...props}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <circle cx="9" cy="9" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="9" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="9" cy="15" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="15" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "dai-so":
      return (
        <svg {...props}>
          <path d="M3 19h18" />
          <path d="M5 21V3" />
          <path d="M7 16q4-10 12-10" />
        </svg>
      );
    case "toan":
    case "toan-hoc":
    case "hinh-hoc":
    default:
      return (
        <svg {...props}>
          <path d="M12 3v18" strokeDasharray="3 3" />
          <path d="M9 6 4 12l5 6" />
          <path d="m15 6 5 6-5 6" />
        </svg>
      );
  }
}

export function ExperimentIllustration({ name }) {
  switch (name) {
    // ===== LỚP 6 =====
    case "measurement":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="18" y="64" width="96" height="22" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M32 64v8M44 64v5M56 64v8M68 64v5M80 64v8M92 64v5M104 64v8" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <rect x="124" y="16" width="16" height="58" rx="8" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <circle cx="132" cy="78" r="11" fill="#F97316" stroke="#0284C7" strokeWidth="2.5" />
          <rect x="129.5" y="34" width="5" height="38" rx="2.5" fill="#F97316" />
          <circle cx="56" cy="36" r="18" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="2.5" />
          <path d="M52 14h8M56 14v4M56 36V26M56 36l8 5" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "phase-change":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="16" y="42" width="32" height="32" rx="6" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M24 50h16M24 58h10" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M52 58h12m-4-4 4 4-4 4" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M84 34c0 0-16 20-16 30a16 16 0 0 0 32 0c0-10-16-30-16-30Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M78 62a6 6 0 0 0 6 6" stroke="#E0F2FE" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M104 58h12m-4-4 4 4-4 4" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M126 68h20a10 10 0 0 0 1-19.9A12 12 0 0 0 124 46a9 9 0 0 0 2 22Z" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M128 32c2-4-2-6 0-10M140 30c2-4-2-6 0-10" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "force-spring":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M36 16h56" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
          <path d="M64 16v8l-10 6 20 8-20 8 20 8-10 6v8" stroke="#0284C7" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="48" y="68" width="32" height="24" rx="5" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" />
          <text x="64" y="84" textAnchor="middle" fill="#854D0E" fontSize="11" fontWeight="700">100g</text>
          <path d="M108 66V38m-5 6 5-6 5 6" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M124 54v28m-5-6 5 6 5-6" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "oxygen-air":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M26 70h108v18a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8V70Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M58 88V24a8 8 0 0 1 8-8h28a8 8 0 0 1 8 8v64" fill="#FFFFFF" fillOpacity="0.6" stroke="#475569" strokeWidth="2.5" />
          <rect x="60" y="72" width="40" height="16" fill="#38BDF8" fillOpacity="0.55" />
          <path d="M94 32h8M94 45h8M94 58h8M94 71h8" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <rect x="74" y="54" width="12" height="32" rx="2" fill="#FED7AA" stroke="#EA580C" strokeWidth="2" />
          <path d="M80 35c0 0-7 8-7 13a7 7 0 0 0 14 0c0-5-7-13-7-13Z" fill="#F97316" />
          <path d="M80 42c0 0-3 3.5-3 6a3 3 0 0 0 6 0c0-2.5-3-6-3-6Z" fill="#FDE047" />
        </svg>
      );
    case "separation":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M40 20h50L70 50v18h-10V50L40 20Z" fill="#FFEDD5" stroke="#EA580C" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="58" cy="34" r="2.2" fill="#9A3412" />
          <circle cx="66" cy="36" r="2.2" fill="#9A3412" />
          <circle cx="72" cy="32" r="2.2" fill="#9A3412" />
          <circle cx="65" cy="74" r="2.5" fill="#0EA5E9" />
          <path d="M52 78h26l8 18a4 4 0 0 1-3.6 5.6H47.6A4 4 0 0 1 44 96l8-18Z" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M104 68h40a20 18 0 0 1-40 0Z" fill="#FFFFFF" stroke="#EA580C" strokeWidth="2.5" />
          <path d="M116 56c2-5-2-7 0-12M128 54c2-5-2-7 0-12" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
          <path d="M114 92c3-6 17-6 20 0" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "microscope":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M46 94h68" stroke="#166534" strokeWidth="5" strokeLinecap="round" />
          <path d="M84 94a28 28 0 0 0 0-56h-6" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
          <rect x="64" y="20" width="16" height="36" rx="4" transform="rotate(-12 64 20)" fill="#DCFCE7" stroke="#166534" strokeWidth="2.5" />
          <path d="M54 68h36" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
          <rect x="62" y="63" width="20" height="4" rx="1.5" fill="#FACC15" />
          <circle cx="105" cy="54" r="6" fill="#FFFFFF" stroke="#166534" strokeWidth="2.5" />
        </svg>
      );
    case "cells":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="22" y="24" width="52" height="62" rx="10" fill="#BBF7D0" stroke="#15803D" strokeWidth="3" />
          <rect x="28" y="30" width="40" height="50" rx="6" fill="#DCFCE7" stroke="#22C55E" strokeWidth="1.5" />
          <ellipse cx="48" cy="48" rx="11" ry="13" fill="#86EFAC" />
          <circle cx="48" cy="68" r="7" fill="#166534" />
          <ellipse cx="116" cy="55" rx="26" ry="24" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.5" />
          <circle cx="116" cy="55" r="9" fill="#EA580C" />
          <circle cx="102" cy="44" r="2.5" fill="#CA8A04" />
          <circle cx="130" cy="66" r="2.5" fill="#CA8A04" />
        </svg>
      );
    case "microbes":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <circle cx="80" cy="55" r="42" fill="#ECFDF5" stroke="#16A34A" strokeWidth="2.5" strokeDasharray="5 4" />
          <rect x="52" y="36" width="22" height="8" rx="4" transform="rotate(-20 52 36)" fill="#22C55E" />
          <rect x="86" y="34" width="20" height="8" rx="4" transform="rotate(25 86 34)" fill="#16A34A" />
          <ellipse cx="78" cy="66" rx="22" ry="11" transform="rotate(-12 78 66)" fill="#A7F3D0" stroke="#059669" strokeWidth="2.2" />
          <circle cx="74" cy="66" r="4" fill="#047857" />
          <circle cx="88" cy="63" r="2.5" fill="#059669" />
        </svg>
      );
    case "symmetry":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M80 14v82" stroke="#7C3AED" strokeWidth="2.5" strokeDasharray="5 4" strokeLinecap="round" />
          <path d="M76 54C56 26 28 24 30 48c2 16 24 14 46 10Z" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="2.5" />
          <path d="M84 54c20-28 48-30 46-6-2 16-24 14-46 10Z" fill="#C4B5FD" stroke="#7C3AED" strokeWidth="2.5" />
          <path d="M76 58c-16 8-30 22-22 30 8 8 18-4 22-24Z" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.5" />
          <path d="M84 58c16 8 30 22 22 30-8 8-18-4-22-24Z" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="2.5" />
          <circle cx="80" cy="56" r="4" fill="#F97316" />
        </svg>
      );

    // ===== LỚP 7 =====
    case "speed-graph":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M26 88h110M30 92V20" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M30 88 74 52h26l28-24" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="74" cy="52" r="4.5" fill="#F97316" />
          <circle cx="100" cy="52" r="4.5" fill="#0EA5E9" />
          <circle cx="128" cy="28" r="4.5" fill="#16A34A" />
          <text x="18" y="24" fill="#64748B" fontSize="11" fontWeight="700">s</text>
          <text x="132" y="102" fill="#64748B" fontSize="11" fontWeight="700">t</text>
        </svg>
      );
    case "sound-wave":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M18 55h124" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M18 55c8-30 16-30 24 0s16 30 24 0 16-30 24 0 16 30 24 0 16-30 24 0" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
          <path d="M18 55c8-14 16-14 24 0s16 14 24 0 16-14 24 0 16 14 24 0 16-14 24 0" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "light-mirror":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="24" y="82" width="112" height="8" rx="3" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <path d="M80 22v60" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 4" />
          <path d="M32 26 80 82 128 26" stroke="#F97316" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M52 49l6 7-8-2M106 51l6-7-2 8" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "electromagnet":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="34" y="42" width="92" height="22" rx="6" fill="#E2E8F0" stroke="#475569" strokeWidth="2.5" />
          <path d="M52 38c-4 14-4 18 0 30M66 38c-4 14-4 18 0 30M80 38c-4 14-4 18 0 30M94 38c-4 14-4 18 0 30M108 38c-4 14-4 18 0 30" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
          <path d="M52 68v16h56V68" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="70" y="78" width="20" height="12" rx="3" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
          <path d="M22 34c8-12 108-12 116 0" stroke="#38BDF8" strokeWidth="2" strokeDasharray="4 4" />
        </svg>
      );
    case "bohr-atom":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <circle cx="80" cy="55" r="38" stroke="#FB923C" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="80" cy="55" r="24" stroke="#F97316" strokeWidth="2" />
          <circle cx="80" cy="55" r="10" fill="#EA580C" />
          <text x="80" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">+6</text>
          <circle cx="80" cy="31" r="4" fill="#0284C7" />
          <circle cx="80" cy="79" r="4" fill="#0284C7" />
          <circle cx="42" cy="55" r="4" fill="#0284C7" />
          <circle cx="118" cy="55" r="4" fill="#0284C7" />
          <circle cx="80" cy="17" r="4" fill="#0284C7" />
          <circle cx="80" cy="93" r="4" fill="#0284C7" />
        </svg>
      );
    case "molecule-bond":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M50 70 80 42 110 70" stroke="#475569" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="80" cy="40" r="18" fill="#FB923C" stroke="#C2410C" strokeWidth="2.5" />
          <text x="80" y="45" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800">O</text>
          <circle cx="46" cy="74" r="13" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <text x="46" y="78" textAnchor="middle" fill="#0369A1" fontSize="11" fontWeight="800">H</text>
          <circle cx="114" cy="74" r="13" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <text x="114" y="78" textAnchor="middle" fill="#0369A1" fontSize="11" fontWeight="800">H</text>
        </svg>
      );
    case "photosynthesis":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <circle cx="34" cy="28" r="12" fill="#FACC15" />
          <path d="M34 10v4M34 42v4M16 28h4M48 28h4M21 15l3 3M44 38l3 3" stroke="#EAB308" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M62 84C62 46 92 26 126 26c0 34-24 58-64 58Z" fill="#86EFAC" stroke="#15803D" strokeWidth="2.6" />
          <path d="M62 84 110 42" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="114" cy="76" r="4" fill="#38BDF8" />
          <circle cx="126" cy="66" r="3" fill="#38BDF8" />
        </svg>
      );
    case "cellular-respiration":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="44" y="24" width="72" height="68" rx="14" fill="#ECFDF5" stroke="#15803D" strokeWidth="2.5" />
          <ellipse cx="66" cy="72" rx="9" ry="6" fill="#4ADE80" stroke="#166534" strokeWidth="2" />
          <ellipse cx="86" cy="76" rx="9" ry="6" fill="#22C55E" stroke="#166534" strokeWidth="2" />
          <ellipse cx="96" cy="64" rx="8" ry="5.5" fill="#4ADE80" stroke="#166534" strokeWidth="2" />
          <path d="M72 52c2-6-2-8 0-14M88 50c2-6-2-8 0-14" stroke="#F97316" strokeWidth="2.4" strokeLinecap="round" />
          <text x="80" y="20" textAnchor="middle" fill="#15803D" fontSize="10" fontWeight="700">CO₂ + Nhiệt</text>
        </svg>
      );
    case "plant-water":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M56 64h48l-6 30H62l-6-30Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M80 86V32" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
          <path d="M80 48c-16-4-24-14-24-22 14 0 22 8 24 22Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
          <path d="M80 42c16-4 24-14 24-22-14 0-22 8-24 22Z" fill="#86EFAC" stroke="#15803D" strokeWidth="2" />
          <path d="M76 74V56m-3 4 3-4 3 4" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "triangle-concurrency":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <polygon points="80,18 28,90 132,90" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M80 18v72M28 90 106 54M132 90 54 54" stroke="#A78BFA" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="80" cy="66" r="5" fill="#F97316" />
        </svg>
      );
    case "prism-3d":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <polygon points="36,38 78,22 124,38 82,54" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="36,38 82,54 82,92 36,76" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="124,38 82,54 82,92 124,76" fill="#C4B5FD" stroke="#7C3AED" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );

    // ===== LỚP 8 =====
    case "density-measure":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          {/* Cân điện tử + khối vật mẫu */}
          <rect x="18" y="70" width="66" height="22" rx="6" fill="#E2E8F0" stroke="#475569" strokeWidth="2.4" />
          <rect x="30" y="76" width="42" height="10" rx="2.5" fill="#FFFFFF" />
          <text x="51" y="84" textAnchor="middle" fill="#0284C7" fontSize="8.5" fontWeight="800">54.0 g</text>
          <rect x="37" y="42" width="28" height="26" rx="4" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.4" />
          {/* Bình chia độ đo thể tích */}
          <rect x="104" y="20" width="32" height="72" rx="5" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.4" />
          <rect x="106.5" y="48" width="27" height="41.5" rx="3" fill="#BAE6FD" />
          <path d="M106 34h8M106 46h11M106 58h8M106 70h11" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <text x="120" y="15" textAnchor="middle" fill="#0369A1" fontSize="9.5" fontWeight="800">m / V</text>
        </svg>
      );
    case "liquid-pressure":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          {/* Bình trụ chứa chất lỏng */}
          <rect x="30" y="22" width="64" height="72" rx="6" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
          <rect x="32.5" y="34" width="59" height="57.5" rx="4" fill="#BAE6FD" />
          {/* Độ sâu h */}
          <path d="M44 36v36" stroke="#0369A1" strokeWidth="2" strokeDasharray="3 3" />
          <text x="38" y="58" fill="#0369A1" fontSize="10" fontWeight="800">h</text>
          {/* Đầu dò áp suất nối đồng hồ áp kế */}
          <circle cx="62" cy="72" r="7" fill="#F97316" stroke="#C2410C" strokeWidth="2.2" />
          <path d="M62 65V34c0-10 12-16 26-16h18v16" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="118" cy="52" r="20" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M118 52l9-8" stroke="#EA580C" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="118" cy="52" r="3" fill="#475569" />
          <text x="118" y="65" textAnchor="middle" fill="#0369A1" fontSize="8.5" fontWeight="800">Pa</text>
        </svg>
      );
    case "archimedes":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="34" y="42" width="92" height="52" rx="6" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
          <rect x="64" y="34" width="32" height="30" rx="5" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" />
          <path d="M80 76V58m-5 5 5-5 5 5" stroke="#16A34A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M80 14v18m-5-5 5 5 5-5" stroke="#F97316" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "lever-moment":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <polygon points="80,62 66,90 94,90" fill="#CBD5E1" stroke="#475569" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 62h116" stroke="#0284C7" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="28" y="38" width="24" height="22" rx="4" fill="#F97316" />
          <rect x="112" y="46" width="18" height="14" rx="4" fill="#16A34A" />
        </svg>
      );
    case "simple-circuit":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="28" y="24" width="104" height="62" rx="10" stroke="#0284C7" strokeWidth="2.8" />
          <circle cx="80" cy="24" r="12" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.4" />
          <path d="M75 19l10 10M85 19 75 29" stroke="#CA8A04" strokeWidth="2" />
          <circle cx="28" cy="55" r="11" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2.4" />
          <text x="28" y="59" textAnchor="middle" fill="#15803D" fontSize="11" fontWeight="800">A</text>
          <circle cx="132" cy="55" r="11" fill="#FFFFFF" stroke="#F97316" strokeWidth="2.4" />
          <text x="132" y="59" textAnchor="middle" fill="#EA580C" fontSize="11" fontWeight="800">V</text>
        </svg>
      );
    case "thermal-expansion":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="22" y="28" width="106" height="12" rx="4" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
          <rect x="22" y="48" width="94" height="12" rx="4" fill="#FED7AA" stroke="#EA580C" strokeWidth="2" />
          <rect x="22" y="68" width="82" height="12" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
          <path d="M132 34h12m-4-4 4 4-4 4" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "mass-conservation":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="28" y="68" width="104" height="24" rx="6" fill="#E2E8F0" stroke="#475569" strokeWidth="2.5" />
          <rect x="54" y="74" width="52" height="12" rx="3" fill="#FFFFFF" />
          <text x="80" y="83" textAnchor="middle" fill="#16A34A" fontSize="9.5" fontWeight="800">125.0 g</text>
          <path d="M54 32h20l6 32H48l6-32Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.2" />
          <path d="M88 32h20l6 32H82l6-32Z" fill="#FED7AA" stroke="#EA580C" strokeWidth="2.2" />
        </svg>
      );
    case "solution-rate":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M32 30h38l8 56a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6l8-56Z" fill="#FFEDD5" stroke="#EA580C" strokeWidth="2.4" />
          <circle cx="44" cy="70" r="3" fill="#F97316" />
          <circle cx="54" cy="60" r="3.5" fill="#F97316" />
          <circle cx="50" cy="48" r="2.5" fill="#FB923C" />
          <path d="M96 30h38l8 56a6 6 0 0 1-6 6H94a6 6 0 0 1-6-6l8-56Z" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2.4" />
          <circle cx="110" cy="76" r="2.5" fill="#16A34A" />
          <circle cx="120" cy="68" r="2.5" fill="#16A34A" />
        </svg>
      );
    case "ph-scale":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="16" y="48" width="18" height="28" rx="4" fill="#EF4444" />
          <rect x="37" y="48" width="18" height="28" rx="4" fill="#F97316" />
          <rect x="58" y="48" width="18" height="28" rx="4" fill="#FACC15" />
          <rect x="79" y="48" width="18" height="28" rx="4" fill="#22C55E" />
          <rect x="100" y="48" width="18" height="28" rx="4" fill="#3B82F6" />
          <rect x="121" y="48" width="18" height="28" rx="4" fill="#7C3AED" />
          <text x="25" y="40" textAnchor="middle" fill="#DC2626" fontSize="10" fontWeight="700">Acid</text>
          <text x="88" y="40" textAnchor="middle" fill="#15803D" fontSize="10" fontWeight="700">pH 7</text>
          <text x="130" y="40" textAnchor="middle" fill="#6D28D9" fontSize="10" fontWeight="700">Base</text>
        </svg>
      );
    case "gear-mechanism":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <circle cx="58" cy="58" r="24" fill="#CCFBF1" stroke="#0D9488" strokeWidth="4" strokeDasharray="7 5" />
          <circle cx="58" cy="58" r="8" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2.5" />
          <circle cx="104" cy="48" r="18" fill="#FFEDD5" stroke="#EA580C" strokeWidth="4" strokeDasharray="6 4" />
          <circle cx="104" cy="48" r="6" fill="#FFFFFF" stroke="#EA580C" strokeWidth="2.5" />
        </svg>
      );
    case "orthographic-view":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="24" y="20" width="46" height="34" rx="3" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.2" />
          <rect x="82" y="20" width="46" height="34" rx="3" fill="#FFEDD5" stroke="#EA580C" strokeWidth="2.2" />
          <rect x="24" y="64" width="46" height="28" rx="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.2" />
          <path d="M70 37h12M47 54v10" stroke="#94A3B8" strokeWidth="1.8" strokeDasharray="3 3" />
        </svg>
      );
    case "linear-graph":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M22 64h116M74 16v78" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          <path d="M28 88 132 22" stroke="#7C3AED" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="74" cy="59" r="4.5" fill="#F97316" />
          <text x="116" y="42" fill="#6D28D9" fontSize="10" fontWeight="700">y = ax+b</text>
        </svg>
      );
    case "thales-theorem":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <polygon points="80,18 28,90 132,90" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M51 58h58" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
          <circle cx="51" cy="58" r="4" fill="#EA580C" />
          <circle cx="109" cy="58" r="4" fill="#EA580C" />
        </svg>
      );
    case "pythagore-similar":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <polygon points="56,34 56,78 106,78" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="26" y="34" width="30" height="44" fill="#BAE6FD" fillOpacity="0.65" stroke="#0284C7" strokeWidth="2" />
          <rect x="56" y="78" width="50" height="18" fill="#BBF7D0" fillOpacity="0.7" stroke="#16A34A" strokeWidth="2" />
          <rect x="56" y="68" width="10" height="10" stroke="#7C3AED" strokeWidth="2" />
        </svg>
      );

    // ===== LỚP 9 =====
    case "mechanical-energy":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M22 28c16 62 100 62 116 0" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="44" cy="60" r="9" fill="#F97316" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M54 66 68 74m-6 1 6-1-2-6" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "ohm-circuit":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="26" y="24" width="108" height="62" rx="10" stroke="#0284C7" strokeWidth="2.6" />
          <rect x="54" y="16" width="52" height="16" rx="4" fill="#FED7AA" stroke="#EA580C" strokeWidth="2.4" />
          <text x="80" y="27.5" textAnchor="middle" fill="#9A3412" fontSize="10" fontWeight="800">R</text>
          <text x="80" y="60" textAnchor="middle" fill="#0369A1" fontSize="13" fontWeight="800">I = U / R</text>
        </svg>
      );
    case "electromagnetic-induction":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="20" y="42" width="24" height="22" rx="3" fill="#EF4444" />
          <rect x="44" y="42" width="24" height="22" rx="3" fill="#3B82F6" />
          <text x="32" y="57" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">N</text>
          <text x="56" y="57" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">S</text>
          <path d="M84 34c-6 14-6 24 0 38M98 34c-6 14-6 24 0 38M112 34c-6 14-6 24 0 38" stroke="#EA580C" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="132" cy="53" r="12" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.4" />
        </svg>
      );
    case "optics-lens":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M16 55h128" stroke="#94A3B8" strokeWidth="1.8" strokeDasharray="4 4" />
          <path d="M80 18c14 22 14 52 0 74-14-22-14-52 0-74Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M22 36h58l54 34M22 74h58l54-34" stroke="#F97316" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="107" cy="55" r="4" fill="#DC2626" />
        </svg>
      );
    case "metal-reactivity":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="34" y="22" width="22" height="66" rx="11" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.4" />
          <rect x="69" y="22" width="22" height="66" rx="11" fill="#FFEDD5" stroke="#EA580C" strokeWidth="2.4" />
          <rect x="104" y="22" width="22" height="66" rx="11" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2.4" />
          <circle cx="45" cy="48" r="3" fill="#0284C7" />
          <circle cx="45" cy="36" r="2.2" fill="#38BDF8" />
          <circle cx="80" cy="56" r="3" fill="#F97316" />
          <text x="45" y="78" textAnchor="middle" fill="#0369A1" fontSize="9" fontWeight="800">Mg</text>
          <text x="80" y="78" textAnchor="middle" fill="#C2410C" fontSize="9" fontWeight="800">Fe</text>
          <text x="115" y="78" textAnchor="middle" fill="#15803D" fontSize="9" fontWeight="800">Cu</text>
        </svg>
      );
    case "organic-chemistry":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M56 55h48M56 49h48M56 55 34 36M56 55 34 74M104 55l22-19M104 55l22 19" stroke="#475569" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="56" cy="55" r="12" fill="#334155" />
          <circle cx="104" cy="55" r="12" fill="#334155" />
          <text x="56" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">C</text>
          <text x="104" y="59" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">C</text>
          <circle cx="32" cy="34" r="8" fill="#FED7AA" stroke="#EA580C" strokeWidth="2" />
          <circle cx="32" cy="76" r="8" fill="#FED7AA" stroke="#EA580C" strokeWidth="2" />
          <circle cx="128" cy="34" r="8" fill="#FED7AA" stroke="#EA580C" strokeWidth="2" />
          <circle cx="128" cy="76" r="8" fill="#FED7AA" stroke="#EA580C" strokeWidth="2" />
        </svg>
      );
    case "mendel-genetics":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="44" y="20" width="72" height="72" rx="8" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2.4" />
          <path d="M80 20v72M44 56h72" stroke="#86EFAC" strokeWidth="2" />
          <circle cx="62" cy="38" r="10" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
          <circle cx="98" cy="38" r="10" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
          <circle cx="62" cy="74" r="10" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
          <circle cx="98" cy="74" r="10" fill="#22C55E" stroke="#15803D" strokeWidth="2" />
        </svg>
      );
    case "dna-helix":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M26 32c22 0 32 46 54 46s32-46 54-46" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M26 78c22 0 32-46 54-46s32 46 54 46" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M40 38v34M64 48v14M80 34v42M96 48v14M120 38v34" stroke="#F97316" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "cell-division":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <circle cx="52" cy="55" r="28" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2.6" />
          <circle cx="108" cy="55" r="28" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2.6" />
          <path d="M45 47l14 16M59 47 45 63" stroke="#166534" strokeWidth="3" strokeLinecap="round" />
          <path d="M101 47l14 16M115 47l-14 16" stroke="#166534" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "trig-height":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <polygon points="32,86 128,86 128,24" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M56 86a24 24 0 0 0-4-13" stroke="#F97316" strokeWidth="2.5" />
          <rect x="116" y="74" width="12" height="12" stroke="#7C3AED" strokeWidth="2" />
          <text x="64" y="80" fill="#EA580C" fontSize="11" fontWeight="800">α</text>
        </svg>
      );
    case "circle-angles":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <circle cx="80" cy="55" r="36" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.6" />
          <path d="M52 78 80 19 108 78M52 78 80 55 108 78" stroke="#6D28D9" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="80" cy="55" r="3.5" fill="#F97316" />
        </svg>
      );
    case "parabola-graph":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <path d="M22 86h116M80 16v78" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          <path d="M36 22q44 128 88 0" stroke="#7C3AED" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="80" cy="86" r="4" fill="#F97316" />
          <text x="116" y="34" fill="#6D28D9" fontSize="10" fontWeight="700">y = ax²</text>
        </svg>
      );
    case "solids-3d":
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          {/* Hình trụ */}
          <ellipse cx="42" cy="34" rx="16" ry="7" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="2.2" />
          <path d="M26 34v42a16 7 0 0 0 32 0V34" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.2" />
          {/* Hình nón */}
          <path d="M90 26 72 78a18 7 0 0 0 36 0L90 26Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Hình cầu */}
          <circle cx="128" cy="60" r="18" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.2" />
          <ellipse cx="128" cy="60" rx="18" ry="6" stroke="#CA8A04" strokeWidth="1.6" strokeDasharray="3 3" />
        </svg>
      );

    case "probability":
    default:
      return (
        <svg viewBox="0 0 160 110" fill="none" className="h-28 w-40" aria-hidden="true">
          <rect x="24" y="34" width="44" height="44" rx="10" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2.8" />
          <circle cx="36" cy="46" r="3.2" fill="#7C3AED" />
          <circle cx="56" cy="46" r="3.2" fill="#7C3AED" />
          <circle cx="46" cy="56" r="3.2" fill="#F97316" />
          <circle cx="36" cy="66" r="3.2" fill="#7C3AED" />
          <circle cx="56" cy="66" r="3.2" fill="#7C3AED" />
          <path d="M84 82h56" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="90" y="54" width="10" height="28" rx="3" fill="#C4B5FD" />
          <rect x="106" y="36" width="10" height="46" rx="3" fill="#8B5CF6" />
          <rect x="122" y="46" width="10" height="36" rx="3" fill="#A78BFA" />
        </svg>
      );
  }
}

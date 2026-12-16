import type { TacticalId, WeaponId } from '../game/types';

export function TacticalSilhouette({
  id,
  active,
  className = 'w-5 h-5 shrink-0',
}: {
  id: TacticalId;
  active: boolean;
  className?: string;
}) {
  const fill = active ? '#0f172a' : '#cbd5e1';
  const accent = active ? '#0f172a' : id === 'frag' ? '#facc15' : id === 'smoke' ? '#22d3ee' : '#60a5fa';

  if (id === 'frag') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M10 3h4v2.5h-4zM14 4.5h3.5l1 5.5h-1.8l-.8-4H14z" fill={fill} />
        <circle cx="8" cy="5.5" r="2" fill="none" stroke={fill} strokeWidth="1.4" />
        <ellipse cx="12" cy="14" rx="5.5" ry="6.5" fill={fill} />
        <rect x="7.2" y="10.5" width="9.6" height="1.8" rx="0.6" fill={accent} />
      </svg>
    );
  }
  if (id === 'smoke') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M10 3h4v2.5h-4zM14 4.5h3v5h-1.6l-.6-3.6H14z" fill={fill} />
        <circle cx="8" cy="5.5" r="1.9" fill="none" stroke={fill} strokeWidth="1.4" />
        <rect x="7.5" y="6.5" width="9" height="14.5" rx="1.6" fill={fill} />
        <rect x="7.5" y="10" width="9" height="2.4" fill={accent} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M10 3h4v2.2h-4zM14 4.5h2.8l.8 4.8h-1.5l-.5-3.4H14z" fill={fill} />
      <circle cx="8" cy="5.2" r="1.8" fill="none" stroke={fill} strokeWidth="1.4" />
      <rect x="8.2" y="6.2" width="7.6" height="14.6" rx="1.2" fill={fill} />
      <rect x="8.2" y="9.2" width="7.6" height="2" fill={accent} />
      <circle cx="10.5" cy="14" r="1" fill={accent} />
      <circle cx="13.5" cy="14" r="1" fill={accent} />
      <circle cx="12" cy="17" r="1" fill={accent} />
    </svg>
  );
}

export function TacticalRealisticIcon({
  id,
  className = 'w-9 h-9 shrink-0',
}: {
  id: TacticalId;
  className?: string;
}) {
  if (id === 'frag') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="fragBodyGrad" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#657b47" />
            <stop offset="60%" stopColor="#465730" />
            <stop offset="100%" stopColor="#26311a" />
          </radialGradient>
        </defs>
        <g transform="rotate(-14 20 20)">
          <rect x="16.5" y="5" width="7" height="4.5" rx="1" fill="#71717a" />
          <path d="M23 6.5h4.5l2.2 10.5-2.6.5-1.6-8.4H23z" fill="#52525b" />
          <circle cx="13.5" cy="8.2" r="3" fill="none" stroke="#d4d4d8" strokeWidth="1.8" />
          <ellipse cx="20" cy="22.5" rx="9" ry="10.5" fill="url(#fragBodyGrad)" stroke="#1f2915" strokeWidth="0.9" />
          <rect x="11.8" y="16" width="16.4" height="2.6" rx="1" fill="#eab308" />
          <path d="M12.5 22.5h15M13.5 26.5h13" stroke="#2a351d" strokeWidth="1" opacity="0.65" />
          <ellipse cx="16.5" cy="19.5" rx="2.2" ry="4" fill="#a3be7c" opacity="0.28" />
        </g>
      </svg>
    );
  }
  if (id === 'smoke') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="smokeBodyGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="45%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>
        <g transform="rotate(-12 20 20)">
          <rect x="16" y="4.5" width="8" height="4" rx="1" fill="#64748b" />
          <path d="M24 6h4l1.5 9-2.2.4-1.2-7.2H24z" fill="#475569" />
          <circle cx="13" cy="7.5" r="2.7" fill="none" stroke="#e2e8f0" strokeWidth="1.6" />
          <rect x="13" y="9" width="14" height="24" rx="2.4" fill="url(#smokeBodyGrad)" stroke="#334155" strokeWidth="0.9" />
          <rect x="13" y="14.5" width="14" height="4.2" fill="#06b6d4" />
          <rect x="13" y="28" width="14" height="2" fill="#334155" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="flashBodyGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="42%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>
      <g transform="rotate(-12 20 20)">
        <rect x="16.5" y="4.5" width="7" height="4" rx="1" fill="#71717a" />
        <path d="M23.5 6h3.8l1.4 8.5-2.1.4-1.1-6.8h-2z" fill="#52525b" />
        <circle cx="13.5" cy="7.5" r="2.6" fill="none" stroke="#e2e8f0" strokeWidth="1.6" />
        <rect x="14" y="9" width="12" height="24" rx="2" fill="url(#flashBodyGrad)" stroke="#1e293b" strokeWidth="0.9" />
        <rect x="14" y="13.5" width="12" height="3.2" fill="#3b82f6" />
        <circle cx="17.5" cy="21" r="1.5" fill="#0f172a" />
        <circle cx="22.5" cy="21" r="1.5" fill="#0f172a" />
        <circle cx="20" cy="25.5" r="1.5" fill="#0f172a" />
        <circle cx="17.5" cy="29.5" r="1.5" fill="#0f172a" />
        <circle cx="22.5" cy="29.5" r="1.5" fill="#0f172a" />
      </g>
    </svg>
  );
}

export function MedkitRealisticIcon({ className = 'w-10 h-10 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="medTopRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
        <linearGradient id="medCaseWhite" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      <g transform="rotate(-12 22 22)">
        <rect x="16" y="7.5" width="12" height="4.5" rx="2" fill="none" stroke="#334155" strokeWidth="2.4" />
        <rect x="6.5" y="11" width="31" height="22" rx="4" fill="url(#medCaseWhite)" stroke="#475569" strokeWidth="1" />
        <path d="M6.5 15a4 4 0 0 1 4-4h23a4 4 0 0 1 4 4v5.5h-31V15z" fill="url(#medTopRed)" />
        <rect x="6.5" y="20" width="31" height="2.4" fill="#1e293b" />
        <rect x="19.5" y="12.5" width="5" height="6.2" rx="0.6" fill="#ffffff" />
        <rect x="18" y="14" width="8" height="3.2" rx="0.6" fill="#ffffff" />
        <rect x="12" y="20.6" width="4.2" height="3.6" rx="0.7" fill="#94a3b8" />
        <rect x="27.8" y="20.6" width="4.2" height="3.6" rx="0.7" fill="#94a3b8" />
      </g>
    </svg>
  );
}

export function WeaponSilhouette({
  id,
  active,
  className = 'w-12 h-5 shrink-0',
}: {
  id: WeaponId;
  active: boolean;
  className?: string;
}) {
  const stroke = active ? '#0f172a' : '#cbd5e1';
  const fill = active ? '#0f172a' : '#94a3b8';

  if (id === 'm4') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M4 11h14l3-3h15l2 2h18v2.5H38l-2 2h-7l-2 6h-3l1.5-6H21l-3 5h-3l2-5H6l-2 4H2V11h2z"
          fill={fill}
        />
        <path d="M25 6h9v2h-9z" fill={stroke} />
        <path d="M29 14l-2 7h3.5l2-7z" fill={stroke} />
      </svg>
    );
  }
  if (id === 'ak74') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M3 15l12-4h24l2 1.5h17v2H40l-3 2H26l-2 5h-3l1.5-5H17l-11 4L3 15z"
          fill={fill}
        />
        <path d="M29 15c1 3 2.5 5.5 4.5 7l-3 1c-2-2-3.5-4.5-4.5-8z" fill={stroke} />
      </svg>
    );
  }
  if (id === 'm11a1') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path d="M12 10h8v2h18v5H28l-2 6h-4l2-6h-6v-5h-6v3h-2v-5h2z" fill={fill} />
        <path d="M38 12h12v2.5H38z" fill={stroke} />
      </svg>
    );
  }
  if (id === 'kar98k') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M2 16l16-4h16l3-1h23v1.8H38l-3 1.2H22l-16 4L2 16z"
          fill={fill}
        />
        <circle cx="28" cy="10" r="1.4" fill={stroke} />
      </svg>
    );
  }
  if (id === 'm870') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M3 16l13-4h14v-1.2h28v2H32v2.2h16v2.6H32l-4 0.4-3 3h-3l2-3-5-0.4L5 18.5 3 16z"
          fill={fill}
        />
        <rect x="33" y="13.8" width="12" height="3" rx="0.8" fill={stroke} />
      </svg>
    );
  }
  if (id === 'stg44') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M3 12l15-2h19l2 1.2h19v1.8H39l-3 2H26l-2 5h-3l1.2-5H18L4 16 3 12z"
          fill={fill}
        />
        <path d="M29 14c1.2 3.2 3 6 5.2 7.5l-3.2 1.2c-2.2-2-3.8-4.8-5-8.7z" fill={stroke} />
      </svg>
    );
  }
  if (id === 'uzi') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path d="M8 10h11l1-2h21v2h13v2.2H41v2.8H29l-2 7h-4l2-7h-6l-9 3-2-2 8-3.5V10z" fill={fill} />
        <path d="M25 14h3.5v8.5H25z" fill={stroke} />
      </svg>
    );
  }
  if (id === 'tommy') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M3 17l13-5h22v1.2h20v2H40v2.2H27l-2 5h-3l1.5-5H19l-14 4-2-4z"
          fill={fill}
        />
        <circle cx="33" cy="17.5" r="4.2" fill={stroke} />
      </svg>
    );
  }
  if (id === 'p90') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M10 11h14l2-3.5h11l2 3.5h12v2.2H42l-2 5.8h-5l1.5-4.8H26l-2.5 4.8h-4l2-4.8H11l-1-3.2z"
          fill={fill}
        />
        <rect x="20" y="9" width="21" height="2" rx="0.6" fill={stroke} />
      </svg>
    );
  }
  if (id === 'svd') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M2 15l12-3h18l2 1.2h26v1.6H34l-3 1.8h-7l-2 4.5h-2.8l1.2-4.5H16l-11 3L2 15z"
          fill={fill}
        />
        <rect x="6" y="13.5" width="7" height="2" rx="0.5" fill="#09090b" />
        <path d="M27 15h4v5.5h-4z" fill={stroke} />
      </svg>
    );
  }
  if (id === 'm700') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M2 15.5l14-3.5h19v-1h25v1.6H36l-2.5 2h-7l-2 4.5h-3l1.3-4.5H17l-12 3.5-3-2.6z"
          fill={fill}
        />
        <rect x="26" y="14.5" width="4.5" height="4.5" fill={stroke} />
        <circle cx="29" cy="10" r="1.4" fill={stroke} />
      </svg>
    );
  }
  if (id === 'psg1') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M2 12.5h13l3-1.5h17l2 1.5h23v1.6H37l-3 2h-7l-2 5h-3l1.4-5H18l-4 3H4l-2-6.6z"
          fill={fill}
        />
        <path d="M27 15.5h4.2v6H27z" fill={stroke} />
      </svg>
    );
  }
  if (id === 'mossberg500' || id === 'ithaca37') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M3 16l13-4h14v-1.4h28v2H32v2.2h16v2.6H32l-4 0.5-3 3h-3l2-3-5-0.4L5 18.5 3 16z"
          fill={fill}
        />
        <rect x="34" y="13.6" width="12" height="3.2" rx="0.8" fill={stroke} />
      </svg>
    );
  }
  if (id === 'benelli_m4') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path
          d="M3 15l13-3h14v-1h28v2H32v2.2h16v2.2H32l-3.5 0.5-2.5 3.6h-3.2l1.6-3.6H18l-12 2.5L3 15z"
          fill={fill}
        />
        <rect x="22" y="10" width="9" height="1.6" fill={stroke} />
      </svg>
    );
  }
  if (id === 'm9') {
    return (
      <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
        <path d="M15 8h11v-1h19v2.2h-5v2.3H30l-4 9.5h-5.5l3.2-8.5H15V8z" fill={fill} />
        <rect x="26" y="7.4" width="11" height="1.6" fill={stroke} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 24" className={className} aria-hidden="true">
      <path d="M16 7h28v5H29l-3 9h-6l3-9h-7V7z" fill={fill} />
    </svg>
  );
}

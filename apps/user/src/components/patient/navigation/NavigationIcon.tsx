import type { CSSProperties } from 'react';

function HomeGlyph({ color = 'currentColor', size = 22 }: { color?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M10.8924 0.309822L19.4876 7.09547C19.8112 7.35095 20 7.74054 20 8.15284C20 8.89685 19.3969 9.5 18.6528 9.5H18V13C18 15.8284 18 17.2426 17.1213 18.1213C16.2426 19 14.8284 19 12 19H8C5.17157 19 3.75736 19 2.87868 18.1213C2 17.2426 2 15.8284 2 13V9.5H1.34716C0.603145 9.5 0 8.89685 0 8.15284C0 7.74054 0.188798 7.35095 0.512401 7.09547L9.10756 0.309822C9.36174 0.109148 9.67615 0 10 0C10.3239 0 10.6383 0.109148 10.8924 0.309822Z"
        fill={color}
      />
      <path
        d="M12.5 19V14.5C12.5 13.5654 12.5 13.0981 12.299 12.75C12.1674 12.522 11.978 12.3326 11.75 12.201C11.4019 12 10.9346 12 10 12C9.06538 12 8.59808 12 8.25 12.201C8.02197 12.3326 7.83261 12.522 7.70096 12.75C7.5 13.0981 7.5 13.5654 7.5 14.5V19"
        stroke="white"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function InsightsGlyph({
  color = 'currentColor',
  size = 22,
  filled = false,
}: {
  color?: string;
  size?: number;
  filled?: boolean;
}) {
  const scale = size / 22;
  const detailColor = filled ? '#FFFFFF' : color;
  return (
    <svg
      width={19 * scale}
      height={22 * scale}
      viewBox="0 0 19 22"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M11.75 3.75L9.75 3.75C6.92157 3.75 5.50736 3.75 4.62868 4.62868C3.75 5.50736 3.75 6.92157 3.75 9.75L3.75 14.75C3.75 17.5784 3.75 18.9926 4.62868 19.8713C5.50736 20.75 6.92157 20.75 9.75 20.75H11.0931C11.9106 20.75 12.3194 20.75 12.6869 20.5978C13.0545 20.4455 13.3435 20.1565 13.9216 19.5784L16.5784 16.9216C17.1565 16.3435 17.4455 16.0545 17.5978 15.6869C17.75 15.3194 17.75 14.9106 17.75 14.0931V9.75C17.75 6.92157 17.75 5.50736 16.8713 4.62868C15.9926 3.75 14.5784 3.75 11.75 3.75Z"
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.25 20.25L12.25 19.25C12.25 17.3644 12.25 16.4216 12.8358 15.8358C13.4216 15.25 14.3644 15.25 16.25 15.25L17.25 15.25"
        stroke={detailColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.75 17.75C2.09315 17.75 0.75 16.4069 0.75 14.75L0.750001 6.75C0.750001 3.92157 0.750001 2.50736 1.62868 1.62868C2.50736 0.75 3.92157 0.75 6.75 0.75L11.7504 0.75C13.4072 0.75001 14.7504 2.09319 14.7504 3.75003"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.25 11.75L11.25 11.75M7.25 7.75L14.25 7.75"
        stroke={detailColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export type NavigationDestination = 'home' | 'insights' | 'profile';

export function NavigationIcon({
  name,
  active = false,
}: {
  name: NavigationDestination;
  active?: boolean;
}) {
  if (name === 'home')
    return (
      <span className="grid size-7 shrink-0 place-items-center">
        <HomeGlyph />
      </span>
    );
  if (name === 'insights')
    return (
      <span className="grid size-7 shrink-0 place-items-center">
        <InsightsGlyph filled={active} />
      </span>
    );
  return (
    <span
      aria-hidden="true"
      className="grid size-7 shrink-0 place-items-center rounded-full"
      style={
        {
          backgroundColor: active ? '#1565c0' : '#fafafa',
          color: active ? '#fff' : 'currentColor',
          border: active ? '2px solid #1565c0' : undefined,
        } as CSSProperties
      }
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" focusable="false">
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2z" />
      </svg>
    </span>
  );
}

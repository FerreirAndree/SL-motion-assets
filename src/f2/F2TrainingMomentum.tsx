import {
  AbsoluteFill,
  interpolate,
  OffthreadVideo,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {CSSProperties, ReactNode} from 'react';

// ─── Design Tokens ────────────────────────────────────────────────────────────

const colors = {
  // Dark stage (cinematic backdrop)
  bg: '#07060b',
  bgDeep: '#0c0a0f',

  // Light theme (dashboard surfaces)
  lightBg: '#fbfbfd',
  lightSurface: '#ffffff',
  lightSurfaceSoft: '#f2f2f7',
  lightText: '#15131d',
  lightMuted: '#73717d',
  lightBorder: '#e7e5ef',

  // Shared accents
  text: '#ededed',
  muted: '#a1a1aa',
  border: 'rgba(167,139,250,0.18)',
  borderStrong: 'rgba(167,139,250,0.32)',
  primary: '#7c3aed',
  primarySoft: '#a78bfa',
  primaryMid: '#9b6bff',
  amber: '#f59e0b',
  red: '#ef4444',
  green: '#34d399',
  greenSoft: '#91f5d4',
  blue: '#60a5fa',
};

const fontFamily =
  'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

// ─── Animation Utilities ──────────────────────────────────────────────────────

/** Clamp a number to [0, 1]. */
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** Fade from 0→1 between two frame numbers. */
const fade = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

/** Cubic ease-out (decelerating). */
const easeOutCubic = (value: number) => 1 - Math.pow(1 - clamp01(value), 3);

/** Cubic ease-in-out. */
const easeInOutCubic = (value: number) => {
  const x = clamp01(value);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/** Hermite smoothstep between two edges. */
const smoothStep = (edge0: number, edge1: number, value: number) => {
  const x = clamp01((value - edge0) / (edge1 - edge0));
  return x * x * (3 - 2 * x);
};

/** Rise-then-fall bump: smoothStep up, then smoothStep back down. */
const smoothBump = (
  value: number,
  riseStart: number,
  riseEnd: number,
  fallStart: number,
  fallEnd: number,
) => smoothStep(riseStart, riseEnd, value) * (1 - smoothStep(fallStart, fallEnd, value));

/** Interpolate a count with eased progress. */
const smoothCount = (frame: number, start: number, end: number, from: number, to: number) => {
  const progress = easeOutCubic((frame - start) / (end - start));
  return Math.round(from + (to - from) * progress);
};

/** Interpolate a percentage with eased progress. */
const smoothPercent = (frame: number, start: number, end: number, to: number) => {
  const progress = easeOutCubic((frame - start) / (end - start));
  return to * progress;
};

/** Linear mix between two values. */
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** Evaluate a point on a cubic Bézier curve. */
const cubicPoint = (
  start: {x: number; y: number},
  controlA: {x: number; y: number},
  controlB: {x: number; y: number},
  end: {x: number; y: number},
  progress: number,
) => {
  const t = clamp01(progress);
  const inv = 1 - t;
  return {
    x:
      inv * inv * inv * start.x +
      3 * inv * inv * t * controlA.x +
      3 * inv * t * t * controlB.x +
      t * t * t * end.x,
    y:
      inv * inv * inv * start.y +
      3 * inv * inv * t * controlA.y +
      3 * inv * t * t * controlB.y +
      t * t * t * end.y,
  };
};

// ─── Risk Graph Data (coordinates for card-contained SVG viewBox 0 0 1280 460) ─

const riskLinePath =
  'M 70 400 C 160 408 250 374 355 360 C 460 346 490 386 600 310 C 710 234 770 268 910 196 C 1050 124 1150 108 1210 80';

const riskAreaPath = riskLinePath + ' L 1210 440 L 70 440 Z';
const riskEndPoint = {x: 1210, y: 80};

const riskMonths = [
  {label: 'JAN', x: 70},
  {label: 'FEB', x: 212},
  {label: 'MAR', x: 355},
  {label: 'APR', x: 497},
  {label: 'MAY', x: 640},
  {label: 'JUN', x: 782},
  {label: 'JUL', x: 925},
  {label: 'AUG', x: 1067},
  {label: 'SEP', x: 1210},
];

const riskGridY = [
  {label: '20', y: 356},
  {label: '40', y: 268},
  {label: '60', y: 180},
  {label: '80', y: 92},
];

const riskDotY: Record<string, number> = {
  JAN: 400, FEB: 386, MAR: 360, APR: 360,
  MAY: 310, JUN: 246, JUL: 196, AUG: 140, SEP: 80,
};

// ─── Cursor Components (shared with F1) ───────────────────────────────────────

const ThemedArrowCursor = () => (
  <svg width="29" height="29" viewBox="-2.4 -2.4 28.8 28.8" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M22 10.2069L3 3L10.2069 22L13.4828 13.4828L22 10.2069Z"
      fill="rgba(255,255,255,0.92)"
      stroke="#7C3AED"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ThemedPointerHand = () => (
  <svg width="76" height="82" viewBox="-32 0 445.44801 509.45477" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M120.49255 0.02014669C114.53652 0.16107669 108.4371 1.1938167 102.86169 2.9498367 88.920321 7.3147667 76.623949 16.590906 68.469932 28.697156 61.035153 39.620176 57.057519 52.825016 57.144896 66.033036V228.6725c-3.323362-1.25305-6.714417-2.37106-10.13086-3.11719-2.224132-.49512-4.459027-.87622-6.757812-1.14258-3.738859-.42795-7.785629-.54147-11.667989-.27353-3.07141.20963-6.20096.6418-9.30284 1.31997-9.22383 1.98993-18.1108302 6.15094-25.6214202 11.95942-1.31231 1.00227-2.5877 2.06443-3.7524998 3.11394-10.829211 9.60268-18.225531 22.92699-20.805471 37.15673-.284 1.51283-.53542 3.28701-.71892 4.91878-.0458.49007-.13451 1.30984-.16815 1.82852-1.172329 14.18257 2.38977 28.71047 10.05287 40.70747 2.7947 4.27142 5.8775 8.34604 8.80186 12.52865 34.496461 48.41907 68.976829 96.8497 103.483337 145.26153 8.1467 11.10625 19.902929 19.50453 33.060219 23.5856 6.81443 2.13708 13.97875 3.07438 21.11361 2.91831 59.02575-.006 118.05163.0119 177.07729-.009 14.51149-.12792 28.88622-5.41391 40.08271-14.63431 11.16115-9.07648 19.14362-21.9419 22.3783-35.95517 9.1811-39.83218 18.37416-79.6621 27.53619-119.4985.99128-4.52067 1.56555-9.13486 1.61303-13.76483.0589-10.43131.009-20.86417.0254-31.29608-.0117-18.34887.0233-36.69813-.0175-55.04676-.1547-7.48001-1.57831-15.05998-4.2759-22.10649-.96957-2.55566-2.11735-5.06488-3.33316-7.34806-7.20322-13.62128-19.36304-24.5212-33.6749-30.22424-8.80271-3.53536-18.39638-5.10803-27.86652-4.47601-5.67258.37197-11.4553 1.55324-16.8829 3.45106-.97477.33913-1.93782.71032-2.90421 1.07237-3.37604-4.34132-7.22501-8.324-11.55078-11.72656-1.21485-.94652-2.63242-2.00118-3.98734-2.9026-9.06242-6.11494-19.70747-9.84351-30.60055-10.7517-.61337-.0377-1.34362-.10675-2.00176-.13265-10.85556-.59683-21.828 1.67517-31.59785 6.43148-7.61571-8.08437-17.27516-14.25791-27.88984-17.56592-9.34843-2.95523-19.36529-3.67404-29.05621-2.23236-.90194.40595-.60936-.54282-.64574-1.11852-.009-24.99525.0188-49.990744-.0141-74.985844-.18245-14.07334-5.04281-28.03253-13.65463-39.16654-8.06516-10.52429-19.38752-18.5309093-32.04811-22.5010493-.83023-.24915-1.93752-.58235-2.88295-.83073-5.88227-1.55304001-11.98524-2.24989001-18.06627-2.09896001z"
      fill="#7C3AED"
    />
    <path
      d="M121.49753 45.604638c-9.19942-.190117-17.44255 7.476407-19.04947 16.133569-.48997 81.478113-.0981 162.966933-1.28634 244.437633.17148 4.93352-.20284 10.78497-5.429017 13.08846-6.814637 4.30429-16.632454 1.9572-20.389805-5.30033C64.806495 300.64613 55.851404 286.0579 44.86855 273.12665c-8.39456-7.19845-21.39977-4.05983-27.605178 4.42769-6.168218 7.14875-5.196314 18.75123 1.207341 25.45668 36.236352 51.80983 72.592749 103.56639 109.984137 154.54571 5.53353 6.92132 14.82619 6.95574 22.8683 6.57301 58.18974.47453 116.38306.11202 174.57323.0957 8.82175-3.35284 14.47971-11.89462 15.48674-21.10454 9.01123-38.62176 18.20423-77.26325 26.68841-115.96891-.003-30.60552.004-61.21203-.003-91.81692-2.84071-7.77159-9.46442-14.57483-18.16576-14.75163-10.09517-1.37198-20.25828 6.91774-20.91271 17.14713-.0916 6.21188-2.44663 12.67262-8.31212 15.5937-6.49886 2.62703-14.53206 2.51866-20.9161-.40067-9.19582-5.95601-6.75842-18.45502-7.32536-27.7681.1334-7.97263-.073-17.79915-8.00689-22.22851-10.62065-7.81604-27.55306-1.68003-30.54395 11.22543-1.91146 10.52996 1.10484 21.67703-2.00842 31.97854-2.65622 6.94711-10.36605 10.14855-17.42217 8.79257-6.57835.70288-14.51285-2.46508-15.86873-9.56503-1.76218-15.63692.2391-31.62088-2.4006-47.13593-4.15785-12.43348-21.06016-16.38948-31.0312-8.53791-9.18796 6.82226-6.82738 19.33628-7.43158 29.2496-.76686 9.49018.81283 19.45089-1.74467 28.67713-5.037 8.85998-17.43812 8.77369-25.9448 5.83512-5.06737-2.3975-8.91581-7.73012-7.55774-13.5224C142.19181 179.60832 141.92149 119.29054 141.62948 58.976003 138.02831 51.06543 130.43183 45.224589 121.49753 45.604638z"
      fill="#ffffff"
    />
  </svg>
);

// ─── Ambient Background ───────────────────────────────────────────────────────

const AmbientGrid = () => (
  <>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.032) 1px, transparent 1px)',
        backgroundSize: '44px 44px',
        opacity: 0.52,
      }}
    />
    <div
      style={{
        position: 'absolute',
        left: 120,
        right: 120,
        bottom: -120,
        height: 260,
        borderRadius: '100%',
        background: 'rgba(124,58,237,0.12)',
        filter: 'blur(80px)',
      }}
    />
  </>
);

// ─── Section 1: Risk Graph Hero ───────────────────────────────────────────────

const RiskGraphHero = ({frame, fps}: {frame: number; fps: number}) => {
  const cardIn = fade(frame, 0, 24);
  const lineProgress = fade(frame, 10, 78);
  const headerIn = fade(frame, 6, 22);
  const percentValue = smoothCount(frame, 18, 72, 0, 58);
  const trendIn = fade(frame, 55, 68);
  const trendValue = smoothCount(frame, 58, 76, 0, 12);
  const dotIn = fade(frame, 72, 84);
  const pulse = Math.sin(frame * 0.18) * 0.5 + 0.5;

  const introScale = spring({frame, fps, config: {damping: 22, stiffness: 60, mass: 1}});
  const graphScale = 0.92 + introScale * 0.08;
  const graphY = (1 - introScale) * 30;

  // Cinematic depth tilt — kicks in after card lands, left side dips into screen
  const tiltProgress = spring({frame: Math.max(0, frame - 18), fps, config: {damping: 28, stiffness: 40, mass: 1.4}});
  const tiltY = tiltProgress * -14;
  const tiltX = 2 + tiltProgress * 3;

  const revealX = 70 + lineProgress * 1140;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 5,
      }}
    >
      {/* Card */}
      <div
        style={{
          width: 1280,
          height: 720,
          borderRadius: 28,
          background: 'linear-gradient(180deg, #16131f 0%, #0f0c18 100%)',
          border: '1px solid rgba(167,139,250,0.1)',
          boxShadow:
            '0 60px 120px -30px rgba(0,0,0,0.7), 0 30px 60px -20px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.06)',
          overflow: 'hidden',
          transform: `translateY(${graphY}px) scale(${graphScale}) perspective(1800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
          transformOrigin: '50% 50%',
          display: 'flex',
          flexDirection: 'column' as const,
          opacity: cardIn,
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            padding: '28px 52px 0',
            opacity: headerIn,
            transform: `translateY(${mix(10, 0, headerIn)}px)`,
            flexShrink: 0,
          }}
        >
          <div style={{fontSize: 34, fontWeight: 800, color: colors.text, marginBottom: 28}}>Risk Trend</div>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <div>
            {/* Risk number + trend as inline sentence */}
            <div style={{display: 'flex', alignItems: 'flex-start', gap: 10}}>
              <span style={{fontSize: 76, fontWeight: 800, color: colors.text, letterSpacing: -3, lineHeight: 0.85}}>
                {percentValue}
              </span>
              <span
                style={{
                  opacity: trendIn,
                  transform: `translateX(${mix(-6, 0, trendIn)}px)`,
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 8,
                  marginTop: 4,
                }}
              >
                <span style={{fontSize: 32, fontWeight: 500, color: colors.amber, letterSpacing: -1, lineHeight: 1}}>
                  ↑{trendValue}
                </span>
                <span style={{fontSize: 24, fontWeight: 500, color: colors.amber}}>
                  this quarter
                </span>
              </span>
            </div>
            <div style={{fontSize: 16, fontWeight: 750, color: 'rgba(161,161,170,0.5)', letterSpacing: 2, textTransform: 'uppercase' as const, marginTop: 8}}>
              Risk Score
            </div>
          </div>
          {/* Time period pills */}
          <div style={{display: 'flex', gap: 0, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)'}}>
            {(['Year', 'Month', 'Week'] as const).map((label) => {
              const isActive = label === 'Year';
              return (
                <div
                  key={label}
                  style={{
                    padding: '10px 28px',
                    fontSize: 16,
                    fontWeight: 700,
                    letterSpacing: 0.5,
                    color: isActive ? colors.text : 'rgba(161,161,170,0.45)',
                    background: isActive ? 'rgba(124,58,237,0.25)' : 'transparent',
                    borderRight: label !== 'Week' ? '1px solid rgba(255,255,255,0.07)' : 'none',
                  }}
                >
                  {label.toUpperCase()}
                </div>
              );
            })}
          </div>
          </div>
        </div>

        <div style={{flex: 1, position: 'relative', marginTop: -4}}>
          <svg
            viewBox="0 0 1280 460"
            preserveAspectRatio="xMidYMid meet"
            style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}
          >
            <defs>
              <linearGradient id="f2-risk-stroke" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor={colors.primarySoft} />
                <stop offset="0.6" stopColor={colors.primary} />
                <stop offset="1" stopColor={colors.amber} />
              </linearGradient>
              <linearGradient id="f2-risk-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="rgba(124,58,237,0.22)" />
                <stop offset="1" stopColor="rgba(124,58,237,0)" />
              </linearGradient>
              <filter id="f2-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="10" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <clipPath id="f2-reveal">
                <rect x="0" y="0" width={revealX} height="460" />
              </clipPath>
            </defs>

            {/* Horizontal grid lines */}
            <g opacity={cardIn * 0.4}>
              {riskGridY.map((g) => (
                <line key={g.y} x1="50" x2="1230" y1={g.y} y2={g.y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              ))}
              <line x1="50" x2="1230" y1="440" y2="440" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
            </g>

            {/* Y-axis labels */}
            <g opacity={cardIn * 0.45}>
              {riskGridY.map((g) => (
                <text key={g.label} x="38" y={g.y + 5} fill="rgba(161,161,170,0.5)" fontSize="12" fontWeight="700" textAnchor="end">
                  {g.label}
                </text>
              ))}
            </g>

            {/* X-axis month labels */}
            <g opacity={cardIn * 0.5}>
              {riskMonths.map((m) => (
                <text key={m.label} x={m.x} y="455" fill="rgba(161,161,170,0.5)" fontSize="12" fontWeight="800" textAnchor="middle" letterSpacing="1">
                  {m.label}
                </text>
              ))}
            </g>

            {/* Area fill */}
            <path d={riskAreaPath} fill="url(#f2-risk-area)" clipPath="url(#f2-reveal)" opacity={cardIn * 0.8} />

            {/* Glow trail */}
            <path
              d={riskLinePath}
              pathLength="1"
              stroke="rgba(124,58,237,0.18)"
              strokeWidth="26"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="1"
              strokeDashoffset={1 - lineProgress}
              filter="url(#f2-glow)"
              opacity={0.65}
            />

            {/* Main risk line */}
            <path
              d={riskLinePath}
              pathLength="1"
              stroke="url(#f2-risk-stroke)"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="1"
              strokeDashoffset={1 - lineProgress}
            />

            {/* Data point dots */}
            {riskMonths.map((m) => {
              const monthFrac = (m.x - 70) / 1140;
              const visible = lineProgress >= monthFrac ? 1 : 0;
              const y = riskDotY[m.label] ?? 300;
              return (
                <circle key={m.label} cx={m.x} cy={y} r="3.5" fill={colors.primarySoft} opacity={visible * cardIn} />
              );
            })}

            {/* Pulsing end dot */}
            <g opacity={dotIn}>
              <circle
                cx={riskEndPoint.x}
                cy={riskEndPoint.y}
                r={10 + pulse * 14}
                fill="none"
                stroke={colors.amber}
                strokeWidth="2"
                opacity={0.3 * (1 - pulse * 0.6)}
              />
              <circle cx={riskEndPoint.x} cy={riskEndPoint.y} r="6" fill={colors.amber} />
              <circle cx={riskEndPoint.x} cy={riskEndPoint.y} r="11" fill="none" stroke={colors.amber} strokeWidth="2" opacity="0.5" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};

// ─── Main Composition ─────────────────────────────────────────────────────────

export const F2TrainingMomentum = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: '#07060b',
        color: colors.text,
        fontFamily,
        overflow: 'hidden',
      }}
    >
      {/* DarkVeil animated background */}
      <AbsoluteFill style={{opacity: 0.4}}>
        <OffthreadVideo
          src={staticFile('assets/DarkVeil-bg.mp4')}
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
          muted
        />
      </AbsoluteFill>
      {/* Darken overlay to ensure card contrast */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 20%, rgba(7,6,11,0.6) 70%)',
        }}
      />

      {/* ── Section 1: Risk Graph (Hero) ── */}
      <RiskGraphHero frame={frame} fps={fps} />

      {/* ── Section 2: Notification Beat ── */}
      {/* TODO */}

      {/* ── Section 3: Dashboard Reveal ── */}
      {/* TODO */}

      {/* ── Section 4: Card Focus + Cursor ── */}
      {/* TODO */}

      {/* ── Section 5: Course Overview + Module Wave ── */}
      {/* TODO */}

      {/* ── Section 6: Certificate Stamp ── */}
      {/* TODO */}

      {/* ── Section 7: Risk Reduction + Resolution ── */}
      {/* TODO */}
    </AbsoluteFill>
  );
};

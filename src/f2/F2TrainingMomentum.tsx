import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Play,
} from 'lucide-react';
import type {CSSProperties, ReactNode} from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  OffthreadVideo,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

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
const certificateDisplayFont =
  '"Aptos Display", "Segoe UI Variable Display", "SF Pro Display", Inter, ui-sans-serif, system-ui, sans-serif';
const certificateTextFont =
  '"Aptos", "Segoe UI Variable Text", Inter, ui-sans-serif, system-ui, sans-serif';

const NOTIFY_TITLE = 'New Training Assigned';
/** Capsule geometry — tightened icon↔copy gap; title sized up inside coal shell */
const NOTIFY_PILL_H = 114;
const NOTIFY_TITLE_FONT_PX = 38;
/** ~bell Ø relative to capsule (icon column = NOTIFY_PILL_H). */
const NOTIFY_BELL_SIZE = Math.round(NOTIFY_PILL_H * 0.418);
/** Space between bell column and title (keep tight — reads as one lockup). */
const NOTIFY_GAP_AFTER_ICON = 10;
const NOTIFY_GAP_END = 32;

const _notifyTitleIntrinsicCache = new Map<number, number>();
/** Intrinsic title width at `fontPx` (Canvas); fallback scaled from legacy 18px calibration. */
const notifyTitleIntrinsicWidthPx = (fontPx: number): number => {
  const cached = _notifyTitleIntrinsicCache.get(fontPx);
  if (cached !== undefined) {
    return cached;
  }
  if (typeof document !== 'undefined') {
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) {
      ctx.font = `790 ${fontPx}px ${fontFamily}`;
      const px = Math.ceil(ctx.measureText(NOTIFY_TITLE).width);
      _notifyTitleIntrinsicCache.set(fontPx, px);
      return px;
    }
  }
  /** ~228px @ 18px weight-790 Inter — scale when DOM unavailable */
  const approx = Math.max(220, Math.ceil(228 * (fontPx / 18)));
  _notifyTitleIntrinsicCache.set(fontPx, approx);
  return approx;
};

/** Pill width when fully open — icon Ø + gutters + intrinsic title span (nothing extra). */
const notifyPillNaturalWidth_px = (iconDiameter: number) =>
  iconDiameter +
  NOTIFY_GAP_AFTER_ICON +
  notifyTitleIntrinsicWidthPx(NOTIFY_TITLE_FONT_PX) +
  NOTIFY_GAP_END;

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

/** Fifth-order smoothstep for camera moves; avoids a visible midpoint gear-change. */
const smootherStep01 = (value: number) => {
  const x = clamp01(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** Hermite smoothstep between two frame/value edges. */
const smoothStep = (edge0: number, edge1: number, value: number) => {
  const x = clamp01((value - edge0) / (edge1 - edge0));
  return x * x * (3 - 2 * x);
};

/** Smooth rise/fall pulse. */
const smoothBump = (value: number, riseStart: number, riseEnd: number, fallStart: number, fallEnd: number) =>
  smoothStep(riseStart, riseEnd, value) * (1 - smoothStep(fallStart, fallEnd, value));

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

const F2_DASHBOARD_START = 132;
const F2_DASHBOARD_DROP_START = 138;
const F2_DASHBOARD_DROP_LAND = 190;
const F2_DASHBOARD_GRAPH_FADE_END = 216;
const F2_DASHBOARD_CAMERA_START = 228;
const F2_DASHBOARD_CAMERA_END = 298;
const F2_ISLAND_REVEAL_START = 168;
const F2_ISLAND_REVEAL_GAP = 8;
const F2_CARD_FOCUS_START = 300;
const F2_CARD_FOCUS_END = 346;
const F2_CURSOR_ENTER_START = 336;
const F2_CURSOR_HOVER_FRAME = F2_CURSOR_ENTER_START + 34;
const F2_CURSOR_CLICK_FRAME = 398;
const F2_CARD_FOCUS_EXIT_START = 420;
const F2_CARD_FOCUS_EXIT_END = 450;
const F2_COURSE_OPEN_START = 408;
const F2_COURSE_OPEN_END = 462;
const F2_MODULE_WAVE_START = 512;
const F2_MODULE_STAGGER = 24;
const F2_MODULE_FILL_DURATION = 48;
const F2_CERTIFICATE_MORPH_START = 646;
const F2_CERTIFICATE_REVEAL_START = 670;
const F2_CERTIFICATE_STAMP_FRAME = 730;
const F2_RESOLUTION_START = 760;
const F2_RESOLUTION_DOCK_START = 770;
const F2_RESOLUTION_DOCK_END = 850;
const F2_RESOLUTION_FLATTEN_START = 778;
const F2_RESOLUTION_FLATTEN_END = 872;
/** Flatten hits 1 at `FLATTEN_END` and snaps transforms/filters → subtle blur on cards; evaluate flatten only up to last sharp frame. */
const flattenTimelineEvalFrame = (frame: number) =>
  Math.min(frame, F2_RESOLUTION_FLATTEN_END - 1);
const F2_RESOLUTION_RISK_DROP_START = 808;
const F2_RESOLUTION_RISK_DROP_END = 884;
/** Same instant `CertificateIsland` row reaches full opacity (`rowIn` ends); overlay dock morph snaps off — no fade, no empty chrome. */
const F2_OVERLAY_DOCK_REPLICA_SNAP_FRAME = F2_RESOLUTION_DOCK_END - 18 + 34;

const dashboardGraphRect = {
  left: 48,
  top: 398,
  width: 1020,
  height: 562,
};

const getDashboardCamera = (frame: number, _fps: number) => {
  const cameraRaw = clamp01(
    (frame - F2_DASHBOARD_CAMERA_START) /
      (F2_DASHBOARD_CAMERA_END - F2_DASHBOARD_CAMERA_START),
  );
  const cameraTravel = smootherStep01(cameraRaw);
  const resolutionFlatten = smootherStep01(
    (flattenTimelineEvalFrame(frame) - F2_RESOLUTION_FLATTEN_START) /
      (F2_RESOLUTION_FLATTEN_END - F2_RESOLUTION_FLATTEN_START),
  );
  const cameraProgress = mix(cameraTravel, 0, resolutionFlatten);

  return {
    progress: cameraProgress,
    transform: [
      `translate3d(${mix(0, 34, cameraProgress)}px, ${mix(0, 20, cameraProgress)}px, 0)`,
      `rotateX(${mix(0, 11.6, cameraProgress)}deg)`,
      `rotateY(${mix(0, 9.4, cameraProgress)}deg)`,
      `rotateZ(${mix(0, -1.45, cameraProgress)}deg)`,
      `scale(${mix(1, 0.948, cameraProgress)})`,
    ].join(' '),
  };
};

const getCardFocusProgress = (frame: number) => {
  const focusIn = smootherStep01((frame - F2_CARD_FOCUS_START) / (F2_CARD_FOCUS_END - F2_CARD_FOCUS_START));
  const focusOut = smootherStep01((frame - F2_CARD_FOCUS_EXIT_START) / (F2_CARD_FOCUS_EXIT_END - F2_CARD_FOCUS_EXIT_START));
  return focusIn * (1 - focusOut);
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

export const RiskGraphHero = ({
  frame,
  fps,
  focusProgress = 0,
  disableCardTilt = false,
  layoutFrameOverride,
  disableLightMode = false,
  fadeAreaOnRiskDrop = false,
}: {
  frame: number;
  fps: number;
  focusProgress?: number;
  disableCardTilt?: boolean;
  layoutFrameOverride?: number;
  disableLightMode?: boolean;
  fadeAreaOnRiskDrop?: boolean;
}) => {
  const layoutFrame = layoutFrameOverride ?? frame;
  const cardIn = fade(layoutFrame, 0, 24);
  const lineProgress = fade(layoutFrame, 10, 78);
  const headerIn = fade(layoutFrame, 6, 22);
  const percentValue = smoothCount(layoutFrame, 18, 72, 0, 58);
  const trendIn = fade(layoutFrame, 55, 68);
  const trendValue = smoothCount(layoutFrame, 58, 76, 0, 12);
  const dotIn = fade(layoutFrame, 72, 84);
  const pulse = Math.sin(layoutFrame * 0.18) * 0.5 + 0.5;
  const riskDrop = smootherStep01(
    (frame - F2_RESOLUTION_RISK_DROP_START) /
      (F2_RESOLUTION_RISK_DROP_END - F2_RESOLUTION_RISK_DROP_START),
  );
  const riskDropPulse = smoothBump(
    frame,
    F2_RESOLUTION_RISK_DROP_START + 24,
    F2_RESOLUTION_RISK_DROP_START + 48,
    F2_RESOLUTION_RISK_DROP_START + 70,
    F2_RESOLUTION_RISK_DROP_START + 104,
  );
  const riskContentShift = 142 * riskDrop;
  const newRiskPointY = mix(80, 166, riskDrop);
  const riskEndpointX = 1210 + riskContentShift;
  const riskEndpointY = riskDrop > 0.001 ? newRiskPointY : riskEndPoint.y;
  const newRiskControlY1 = mix(80, newRiskPointY, 0.24);
  const newRiskControlY2 = mix(80, newRiskPointY, 0.82);
  const riskDropSegmentPath = `C ${1210 + riskContentShift * 0.34} ${newRiskControlY1} ${1210 + riskContentShift * 0.72} ${newRiskControlY2} ${riskEndpointX} ${riskEndpointY}`;
  const graphRiskPath = riskDrop > 0.001 ? `${riskLinePath} ${riskDropSegmentPath}` : riskLinePath;
  const graphRiskAreaPath = `${graphRiskPath} L ${riskEndpointX} 440 L 70 440 Z`;
  const resolvedRiskValue = smoothCount(frame, F2_RESOLUTION_RISK_DROP_START, F2_RESOLUTION_RISK_DROP_END, percentValue, 42);
  const resolvedRiskDelta = smoothCount(frame, F2_RESOLUTION_RISK_DROP_START + 8, F2_RESOLUTION_RISK_DROP_END - 8, 0, 16);

  const introScale = spring({frame: layoutFrame, fps, config: {damping: 22, stiffness: 60, mass: 1}});
  const graphScale = 0.92 + introScale * 0.08;
  const graphY = (1 - introScale) * 30;

  // Cinematic depth tilt — kicks in after card lands, left side dips into screen
  const tiltProgress = disableCardTilt
    ? 0
    : spring({frame: Math.max(0, layoutFrame - 18), fps, config: {damping: 28, stiffness: 40, mass: 1.4}});
  const tiltY = tiltProgress * -14;
  const tiltX = 2 + tiltProgress * 3;

  const dropRaw = clamp01(
    (layoutFrame - F2_DASHBOARD_DROP_START) /
      (F2_DASHBOARD_DROP_LAND - F2_DASHBOARD_DROP_START),
  );
  const dropTravel = easeInOutCubic(dropRaw);
  const gravityDrop = Math.pow(dropRaw, 1.86);
  const airLift = -52 * Math.sin(Math.PI * dropRaw);
  const impact = smoothBump(
    layoutFrame,
    F2_DASHBOARD_DROP_LAND - 3,
    F2_DASHBOARD_DROP_LAND + 2,
    F2_DASHBOARD_DROP_LAND + 4,
    F2_DASHBOARD_DROP_LAND + 11,
  );
  const landingCushion = smoothBump(
    layoutFrame,
    F2_DASHBOARD_DROP_LAND - 8,
    F2_DASHBOARD_DROP_LAND + 1,
    F2_DASHBOARD_DROP_LAND + 3,
    F2_DASHBOARD_DROP_LAND + 12,
  );

  const cardLeft = mix(160, dashboardGraphRect.left, dropTravel);
  const cardTop =
    mix(140, dashboardGraphRect.top, gravityDrop) +
    airLift +
    graphY -
    impact * 3 +
    landingCushion * 4 * dropRaw;
  const cardWidth = mix(1280, dashboardGraphRect.width, dropTravel);
  const cardHeight = mix(720, dashboardGraphRect.height, dropTravel);
  const dropRotateX = mix(tiltX, 0, dropTravel) + impact * 1.15;
  const dropRotateY = mix(tiltY, 0, dropTravel);
  const dropRotateZ = -1.35 * Math.sin(Math.PI * dropRaw) + impact * 0.1;
  const dropScale = graphScale * (1 - impact * 0.004);
  const lightModeReveal = disableLightMode ? 0 : smoothStep(F2_DASHBOARD_DROP_START + 8, F2_DASHBOARD_DROP_LAND + 12, layoutFrame);
  const diagonalWipe = mix(-28, 220, lightModeReveal);
  const camera = getDashboardCamera(layoutFrame, fps);
  const graphDepthReveal = camera.progress;
  const graphVisibleDepth = cardDepth * graphDepthReveal;
  const graphShellRadius = mix(28, 24, dropTravel);

  const revealX = 70 + lineProgress * (1140 + riskContentShift);
  const riskStrokeEndColor = riskDrop > 0.5 ? colors.green : colors.amber;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 14,
        pointerEvents: 'none',
        opacity: 1 - focusProgress * 0.5,
        transform: `perspective(1900px) ${camera.transform} translate3d(${focusProgress * -7}px, ${focusProgress * 24}px, ${focusProgress * -70}px) scale(${1 - focusProgress * 0.014})`,
        transformOrigin: '42% 58%',
        transformStyle: 'preserve-3d',
        filter: focusProgress > 0 ? `brightness(${1 - focusProgress * 0.22}) saturate(${1 - focusProgress * 0.18})` : undefined,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: dashboardGraphRect.left + 30,
          top: dashboardGraphRect.top + dashboardGraphRect.height - 18,
          width: dashboardGraphRect.width - 60,
          height: 38,
          borderRadius: '50%',
          background: 'rgba(0,0,0,0.38)',
          filter: 'blur(20px)',
          opacity:
            smoothBump(
              layoutFrame,
              F2_DASHBOARD_DROP_START + 16,
              F2_DASHBOARD_DROP_LAND + 2,
              F2_DASHBOARD_DROP_LAND + 10,
              F2_DASHBOARD_GRAPH_FADE_END,
            ) * 0.85,
          transform: `scaleX(${0.46 + dropTravel * 0.54}) scaleY(${0.55 + impact * 0.45})`,
          transformOrigin: '50% 50%',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: cardLeft - graphVisibleDepth,
          top: cardTop,
          width: cardWidth + graphVisibleDepth,
          height: cardHeight + graphVisibleDepth,
          borderRadius: graphShellRadius,
          opacity: cardIn * graphDepthReveal,
          clipPath: `polygon(${graphVisibleDepth * 1.75}px 4px, 100% 4px, 100% calc(100% - ${graphVisibleDepth}px), calc(100% - ${graphVisibleDepth * 0.12}px) calc(100% - ${graphVisibleDepth * 0.12}px), calc(100% - ${graphVisibleDepth}px) 100%, 0 100%, 0 ${graphVisibleDepth * 2.62}px, ${graphVisibleDepth * 0.1}px ${graphVisibleDepth * 2.36}px, ${graphVisibleDepth * 0.34}px ${graphVisibleDepth * 2.08}px, ${graphVisibleDepth * 0.78}px ${graphVisibleDepth * 1.55}px, ${graphVisibleDepth * 1.22}px ${graphVisibleDepth * 0.9}px)`,
          background: [
            'linear-gradient(132deg, rgba(255,255,255,0.72) 0%, rgba(235,228,250,0.86) 18%, rgba(184,169,218,0.9) 49%, rgba(91,74,136,0.96) 100%)',
            'radial-gradient(ellipse 90% 64% at 20% 12%, rgba(255,255,255,0.48), rgba(255,255,255,0) 56%)',
            'linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0) 32%, rgba(35,26,66,0.2) 100%)',
          ].join(', '),
          boxShadow:
            'inset 12px 10px 18px rgba(255,255,255,0.3), inset -8px -10px 18px rgba(35,27,67,0.28), 0 10px 22px rgba(0,0,0,0.1)',
          transform: `perspective(1800px) rotateX(${dropRotateX}deg) rotateY(${dropRotateY}deg) rotateZ(${dropRotateZ}deg) scale(${dropScale})`,
          transformOrigin: '50% 50%',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />
      {/* Card */}
      <div
        style={{
          position: 'absolute',
          left: cardLeft,
          top: cardTop,
          width: cardWidth,
          height: cardHeight,
          borderRadius: mix(28, 24, dropTravel),
          background: 'linear-gradient(180deg, #16131f 0%, #0f0c18 100%)',
          border: 'none',
          borderTop: lightModeReveal > 0.98 ? `4px solid ${colors.primary}` : '1px solid rgba(167,139,250,0.1)',
          boxShadow:
            dropRaw > 0
              ? `0 ${60 - impact * 14}px ${130 - impact * 28}px -34px rgba(0,0,0,${0.74 + impact * 0.1}), 0 ${26 + impact * 8}px ${54 + impact * 16}px -22px rgba(0,0,0,0.58), 0 0 0 1px rgba(255,255,255,0.045), inset 0 0 0 1px rgba(231,228,239,${0.95 * lightModeReveal}), inset 0 1px 0 rgba(255,255,255,0.06)`
              : '0 60px 120px -30px rgba(0,0,0,0.7), 0 30px 60px -20px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.06)',
          overflow: 'hidden',
          transform: `perspective(1800px) rotateX(${dropRotateX}deg) rotateY(${dropRotateY}deg) rotateZ(${dropRotateZ}deg) scale(${dropScale})`,
          transformOrigin: '50% 50%',
          display: 'flex',
          flexDirection: 'column' as const,
          opacity: cardIn,
          zIndex: 2,
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            padding: '24px 52px 0',
            opacity: headerIn,
            transform: `translateY(${mix(10, 0, headerIn)}px)`,
            flexShrink: 0,
            overflow: 'hidden',
          }}
        >
          <div style={{fontSize: 31, fontWeight: 800, color: colors.text, marginBottom: 16}}>Risk Trend</div>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <div>
            {/* Risk number + trend as inline sentence */}
            <div style={{display: 'flex', alignItems: 'flex-start', gap: 7}}>
              <span style={{fontSize: 58, fontWeight: 800, color: colors.text, letterSpacing: -2, lineHeight: 0.88}}>
                {resolvedRiskValue}
              </span>
              <span
                style={{
                  opacity: Math.max(trendIn * (1 - riskDrop), riskDrop),
                  transform: `translateX(${mix(-6, 0, trendIn)}px)`,
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 5,
                  marginTop: 1,
                }}
              >
                <span style={{fontSize: 22, fontWeight: 600, color: riskDrop > 0.12 ? colors.green : colors.amber, letterSpacing: -0.4, lineHeight: 1}}>
                  {riskDrop > 0.12 ? `-${resolvedRiskDelta}` : `+${trendValue}`}
                </span>
                <span style={{display: 'none'}}>
                  ↑{trendValue}
                </span>
                <span style={{fontSize: 17, fontWeight: 600, color: colors.amber, opacity: 1 - riskDrop}}>
                  this quarter
                </span>
              </span>
            </div>
            <div style={{fontSize: 12, fontWeight: 750, color: 'rgba(161,161,170,0.5)', letterSpacing: 1.7, textTransform: 'uppercase' as const, marginTop: 4}}>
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
                <stop offset="1" stopColor={riskStrokeEndColor} />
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
            <g transform={`translate(${-riskContentShift} 0)`}>
              <path d={graphRiskAreaPath} fill="url(#f2-risk-area)" clipPath="url(#f2-reveal)" opacity={cardIn * 0.8 * (fadeAreaOnRiskDrop ? 1 - riskDrop : 1)} />

              {/* Glow trail */}
              <path
                d={graphRiskPath}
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
                d={graphRiskPath}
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
                  cx={riskEndpointX}
                  cy={riskEndpointY}
                  r={10 + (pulse + riskDropPulse) * 10}
                  fill="none"
                  stroke={riskStrokeEndColor}
                  strokeWidth="2"
                  opacity={0.3 * (1 - pulse * 0.6)}
                />
                <circle cx={riskEndpointX} cy={riskEndpointY} r="6" fill={riskStrokeEndColor} />
                <circle cx={riskEndpointX} cy={riskEndpointY} r="11" fill="none" stroke={riskStrokeEndColor} strokeWidth="2" opacity="0.5" />
              </g>
            </g>
          </svg>
        </div>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: disableLightMode ? 'none' : 'flex',
            flexDirection: 'column',
            background: 'linear-gradient(180deg, #ffffff 0%, #f8f7fc 100%)',
            boxShadow: 'inset 0 0 0 1px rgba(124,58,237,0.14), inset 0 1px 0 rgba(255,255,255,0.9)',
            clipPath: `polygon(0 0, ${diagonalWipe}% 0, 0 ${diagonalWipe}%)`,
            opacity: 1,
          }}
        >
          <div
            style={{
              padding: '24px 52px 0',
              opacity: headerIn,
              transform: `translateY(${mix(10, 0, headerIn)}px)`,
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            <div style={{fontSize: 31, fontWeight: 800, color: colors.lightText, marginBottom: 16}}>Risk Trend</div>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <div>
              <div style={{display: 'flex', alignItems: 'flex-start', gap: 7}}>
                <span style={{fontSize: 58, fontWeight: 800, color: colors.lightText, letterSpacing: -2, lineHeight: 0.88}}>
                  {resolvedRiskValue}
                </span>
                <span
                  style={{
                    opacity: Math.max(trendIn * (1 - riskDrop), riskDrop),
                    transform: `translateX(${mix(-6, 0, trendIn)}px)`,
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 5,
                    marginTop: 1,
                  }}
                >
                  <span style={{fontSize: 22, fontWeight: 600, color: riskDrop > 0.12 ? colors.green : colors.amber, letterSpacing: -0.4, lineHeight: 1}}>
                    {riskDrop > 0.12 ? `-${resolvedRiskDelta}` : `+${trendValue}`}
                  </span>
                  <span style={{display: 'none'}}>
                    ↑{trendValue}
                  </span>
                  <span style={{fontSize: 17, fontWeight: 600, color: colors.amber, opacity: 1 - riskDrop}}>
                    this quarter
                  </span>
                </span>
              </div>
              <div style={{fontSize: 12, fontWeight: 750, color: '#9b97a6', letterSpacing: 1.7, textTransform: 'uppercase' as const, marginTop: 4}}>
                Risk Score
              </div>
            </div>
            <div style={{display: 'flex', gap: 0, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(124,58,237,0.12)', background: '#ffffff'}}>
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
                      color: isActive ? '#ffffff' : '#9b97a6',
                      background: isActive ? colors.primary : 'transparent',
                      borderRight: label !== 'Week' ? '1px solid rgba(124,58,237,0.09)' : 'none',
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
                <linearGradient id="f2-risk-light-stroke" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor={colors.primarySoft} />
                  <stop offset="0.68" stopColor={colors.primary} />
                  <stop offset="1" stopColor={riskStrokeEndColor} />
                </linearGradient>
                <linearGradient id="f2-risk-light-area" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="rgba(124,58,237,0.18)" />
                  <stop offset="1" stopColor="rgba(124,58,237,0.015)" />
                </linearGradient>
                <clipPath id="f2-light-reveal">
                  <rect x="0" y="0" width={revealX} height="460" />
                </clipPath>
              </defs>

              <g opacity={cardIn * 0.82}>
                {riskGridY.map((g) => (
                  <line key={g.y} x1="50" x2="1230" y1={g.y} y2={g.y} stroke="#e8e5ef" strokeWidth="1" />
                ))}
                <line x1="50" x2="1230" y1="440" y2="440" stroke="#ded9ea" strokeWidth="1" />
              </g>

              <g opacity={cardIn * 0.72}>
                {riskGridY.map((g) => (
                  <text key={g.label} x="38" y={g.y + 5} fill="#8b8797" fontSize="12" fontWeight="700" textAnchor="end">
                    {g.label}
                  </text>
                ))}
              </g>

              <g opacity={cardIn * 0.76}>
                {riskMonths.map((m) => (
                  <text key={m.label} x={m.x} y="455" fill="#8b8797" fontSize="12" fontWeight="800" textAnchor="middle" letterSpacing="1">
                    {m.label}
                  </text>
                ))}
              </g>

              <g transform={`translate(${-riskContentShift} 0)`}>
                <path d={graphRiskAreaPath} fill="url(#f2-risk-light-area)" clipPath="url(#f2-light-reveal)" opacity={cardIn * 0.9 * (fadeAreaOnRiskDrop ? 1 - riskDrop : 1)} />

                <path
                  d={graphRiskPath}
                  pathLength="1"
                  stroke="rgba(124,58,237,0.16)"
                  strokeWidth="22"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray="1"
                  strokeDashoffset={1 - lineProgress}
                  opacity={0.4}
                />

                <path
                  d={graphRiskPath}
                  pathLength="1"
                  stroke="url(#f2-risk-light-stroke)"
                  strokeWidth="5"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray="1"
                  strokeDashoffset={1 - lineProgress}
                />

                {riskMonths.map((m) => {
                  const monthFrac = (m.x - 70) / 1140;
                  const visible = lineProgress >= monthFrac ? 1 : 0;
                  const y = riskDotY[m.label] ?? 300;
                  return (
                    <circle key={m.label} cx={m.x} cy={y} r="3.5" fill={colors.primary} opacity={visible * cardIn} />
                  );
                })}

                <g opacity={dotIn}>
                  <circle
                    cx={riskEndpointX}
                    cy={riskEndpointY}
                    r={10 + (pulse + riskDropPulse) * 10}
                    fill="none"
                    stroke={riskStrokeEndColor}
                    strokeWidth="2"
                    opacity={0.3 * (1 - pulse * 0.6)}
                  />
                  <circle cx={riskEndpointX} cy={riskEndpointY} r="6" fill={riskStrokeEndColor} />
                  <circle cx={riskEndpointX} cy={riskEndpointY} r="11" fill="none" stroke={riskStrokeEndColor} strokeWidth="2" opacity="0.5" />
                </g>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Section timing: Notification (~2.9s → ~5s) ─────────────────────────────────

/** Hero settled; capsule fades in icon-only first. */
const F2_NOTIFY_START = 79;
/** Bell “ding dong” tilt — overlaps pop-in slightly */
const F2_NOTIFY_BELL_DING_START = F2_NOTIFY_START + 3;
/**
 * Lateral wipe starts N frames after ding — timed to the first outbound swing toward copy,
 * roughly where angular motion carries the bell toward the widening side.
 */
const F2_NOTIFY_RING_SYNC_AFTER_DING = 13;
/** Full pill width animate — derived so it locks to bell swing choreography */
const F2_NOTIFY_EXPAND_START = F2_NOTIFY_BELL_DING_START + F2_NOTIFY_RING_SYNC_AFTER_DING;

/** Oversized capsule: coal circle → coal pill; text only after widening begins. */
const NotificationBeat = ({frame, fps}: {frame: number; fps: number}) => {
  const pillH = NOTIFY_PILL_H;
  const minW = pillH;
  const contentW = notifyPillNaturalWidth_px(pillH);

  const expandFrame = frame - F2_NOTIFY_EXPAND_START;

  /** Width spring (needed early for ding↔wipe coupling). */
  const expandSpr = spring({
    frame: Math.max(0, expandFrame),
    fps,
    config: {damping: 30, stiffness: 92, mass: 1.38},
  });

  /** One spring + one scale curve: shell and bell read as a single object (no nested scale fight). */
  const notifyUnitSpr = spring({
    frame: Math.max(0, frame - (F2_NOTIFY_START - 4)),
    fps,
    config: {damping: 13, stiffness: 186, mass: 0.88},
  });
  const notifyUnitGrowthRaw = interpolate(notifyUnitSpr, [0, 1], [0.065, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'extend',
  });
  const notifyIntroScale =
    expandFrame < 0 ? Math.min(1.055, Math.max(0.065, notifyUnitGrowthRaw)) : 1;

  /** Quick opacity ramp paired with bloom (not "fade-first" choreography). */
  const shellAppear = fade(frame, F2_NOTIFY_START - 4, F2_NOTIFY_START + 4);
  const shellExit = 1 - fade(frame, 168, 194);

  const dingT = frame - F2_NOTIFY_BELL_DING_START;
  /** Long enough for a natural tail; widen happens mid-choreography (not clipped at expand frame). */
  const dingAlive = frame >= F2_NOTIFY_BELL_DING_START && dingT >= 0 && dingT < 50;
  const t = dingT;

  /** Soft strike-in (Hermite ease) avoids a frame-zero twitch. */
  const atk = clamp01(t / 5);
  const attackEase = atk * atk * (3 - 2 * atk);

  /** Single dominant decay (~pendulum stroke) + quieter delayed rebound */
  const env = dingAlive ? Math.exp(-t * 0.034) : 0;

  /** Phase tuned so ~first widen frame lands near an outbound motion toward headline */
  const wMain = 0.395;

  /** Main ding + softened “dong” after impact (no stacked equal-weight sines). */
  const dongEnv = dingAlive ? Math.exp(-Math.max(0, t - 6.2) * 0.09) : 0;
  let bellDingDeg =
    attackEase *
    env *
    (Math.sin(wMain * t - 2.08) * 27 +
      dongEnv * Math.sin(0.44 * (t - 6.6) + 1.08) * 9.8);

  let bellDingPx =
    attackEase *
    env *
    (Math.sin(wMain * t - 1.94) * 9 +
      dongEnv * Math.sin(0.44 * (t - 6.4) + 0.92) * 3.8);

  /** As capsule wipes, damping the wobble mimics inertia transferring into lateral motion */
  const widenSoft =
    expandFrame < 0 ? 1 : Math.max(0.22, 1 - easeOutCubic(clamp01(expandSpr)) * 0.78);

  bellDingDeg *= widenSoft;
  bellDingPx *= widenSoft;

  const pillWBeforeCap =
    expandFrame < 0
      ? minW
      : interpolate(expandSpr, [0, 1], [minW, contentW], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'extend',
        });
  /** Tiny permissible overshoot so it settles clean, not bouncy */
  const overshootMax = (contentW - minW) * 0.015;
  const pillW = Math.max(minW, Math.min(contentW + overshootMax, pillWBeforeCap));
  const capsuleRadius = pillH / 2;

  const iconCol = pillH;
  const titleIntrinsicPx = notifyTitleIntrinsicWidthPx(NOTIFY_TITLE_FONT_PX);

  return (
    <div
      style={{
        position: 'absolute',
        top: 26,
        left: 30,
        zIndex: 25,
        opacity: shellAppear * shellExit,
        transform: `translateY(${-10 * (1 - shellExit)}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          height: pillH,
          width: pillW,
          borderRadius: capsuleRadius,
          display: 'flex',
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'flex-start',
          overflow: 'hidden',
          transform: `scale(${notifyIntroScale})`,
          transformOrigin: 'center center',
          boxSizing: 'border-box',
          background:
            'linear-gradient(168deg, #2a2a2a 0%, #1e1e1e 42%, #0d0d0d 72%, #080808 100%)',
          border: '1px solid rgba(255,255,255,0.082)',
          boxShadow:
            'inset 0 2px 0 rgba(255,255,255,0.09), inset 0 -22px 44px rgba(0,0,0,0.56), ' +
            '0 40px 78px -36px rgba(0,0,0,0.76), 0 0 0 1px rgba(0,0,0,0.55)',
        }}
      >
        {/* Fixed natural width — outer `pillW` clips from the right ⇒ logo-to-text wipe, no text scaling */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            flexShrink: 0,
            width: contentW,
            minWidth: contentW,
            height: pillH,
          }}
        >
          <div
            style={{
              flexShrink: 0,
              width: iconCol,
              height: pillH,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                transform: `translateX(${bellDingPx}px) rotate(${bellDingDeg}deg)`,
                transformOrigin: '50% 12%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bell
                size={NOTIFY_BELL_SIZE}
                strokeWidth={2}
                color="rgba(245,245,245,0.94)"
                style={{filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.52))', opacity: 0.98}}
              />
            </div>
          </div>

          <div style={{flexShrink: 0, width: NOTIFY_GAP_AFTER_ICON}} />

          <div
            style={{
              flexShrink: 0,
              width: titleIntrinsicPx,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              height: pillH,
            }}
          >
            <span
              style={{
                fontSize: NOTIFY_TITLE_FONT_PX,
                fontWeight: 790,
                color: '#f5f5f5',
                letterSpacing: '-0.035em',
                lineHeight: 1,
                whiteSpace: 'nowrap',
              }}
            >
              {NOTIFY_TITLE}
            </span>
          </div>

          <div style={{flexShrink: 0, width: NOTIFY_GAP_END}} />
        </div>
      </div>
    </div>
  );
};

// ─── Main Composition ─────────────────────────────────────────────────────────

// Section 3: Dashboard islands + graph landing

/** Stacked outer shadows + inset lighting/bevel on the top face (key light ≈ top-left). */
const cardFaceOuterShadow = [
  '0 40px 72px -38px rgba(0,0,0,0.5)',
  '0 28px 54px -32px rgba(12,8,28,0.38)',
  '0 14px 32px -18px rgba(124,58,237,0.16)',
  '0 4px 12px -4px rgba(0,0,0,0.12)',
].join(', ');

const cardFaceInsetMaterial = [
  'inset 0 1px 0 rgba(255,255,255,1)',
  'inset 1px 0 0 rgba(255,255,255,0.58)',
  'inset 2px 2px 3px rgba(255,255,255,0.35)',
  'inset 0 -1px 0 rgba(99,79,140,0.06)',
  'inset -1px 0 0 rgba(15,23,42,0.045)',
  'inset 0 -18px 34px rgba(76,58,118,0.045)',
  'inset 0 12px 26px rgba(255,255,255,0.65)',
].join(', ');

const cardShadow = `${cardFaceOuterShadow}, ${cardFaceInsetMaterial}`;
const cardDepth = 11;

const DashboardIsland = ({
  frame,
  fps: _fps,
  start,
  style,
  children,
  accent = colors.primary,
  focusLift = 0,
  focusScale = 1,
  focusOpacity = 1,
}: {
  frame: number;
  fps: number;
  start: number;
  style: CSSProperties;
  children: ReactNode;
  accent?: string;
  focusLift?: number;
  focusScale?: number;
  focusOpacity?: number;
}) => {
  const enter = smootherStep01((frame - start) / 16);
  const appear = smootherStep01((frame - start + 3) / 12);
  const settle = smoothBump(frame, start + 9, start + 15, start + 19, start + 29);
  const revealSheen = smoothBump(frame, start + 2, start + 11, start + 19, start + 32);
  const rotateX = mix(5.2, 0, enter) + settle * 0.32;
  const y = (1 - enter) * 22 + settle * 3;
  const z = (1 - enter) * -54 + focusLift * 96;
  const cameraDepth = smootherStep01(
    (frame - F2_DASHBOARD_CAMERA_START) /
      (F2_DASHBOARD_CAMERA_END - F2_DASHBOARD_CAMERA_START),
  );
  const resolutionFlatten = smootherStep01(
    (flattenTimelineEvalFrame(frame) - F2_RESOLUTION_FLATTEN_START) /
      (F2_RESOLUTION_FLATTEN_END - F2_RESOLUTION_FLATTEN_START),
  );
  const depthReveal = cameraDepth * (1 - resolutionFlatten);
  const visibleDepth = cardDepth * depthReveal;
  const wallOpacity = depthReveal;
  const groundShadowA = mix(0.26, 0.42, depthReveal);
  const groundShadowB = mix(0.08, 0.16, depthReveal);
  const baseFilter =
    depthReveal > 0.04
      ? `drop-shadow(${mix(-6, -12, depthReveal)}px ${mix(22, 46, depthReveal)}px ${mix(28, 58, depthReveal)}px rgba(0,0,0,${groundShadowA})) drop-shadow(${mix(-3, -6, depthReveal)}px ${mix(10, 20, depthReveal)}px ${mix(16, 34, depthReveal)}px rgba(65,48,110,${groundShadowB}))`
      : '';
  const focusFilter =
    focusLift > 0
      ? ` drop-shadow(${-22 * focusLift}px ${50 * focusLift}px ${62 * focusLift}px rgba(0,0,0,${0.28 * focusLift})) drop-shadow(0 0 ${42 * focusLift}px rgba(124,58,237,${0.28 * focusLift}))`
      : '';

  return (
    <div
      style={{
        position: 'absolute',
        borderRadius: 22,
        color: colors.lightText,
        overflow: 'visible',
        opacity: appear * focusOpacity,
        transform: `perspective(1400px) translate3d(${-focusLift * 7}px, ${y - focusLift * 38}px, ${z}px) rotateX(${rotateX - focusLift * 1.8}deg) scale(${(0.985 + enter * 0.015 + settle * 0.002) * focusScale})`,
        transformOrigin: '50% 100%',
        transformStyle: 'preserve-3d',
        filter: baseFilter || focusFilter ? `${baseFilter}${focusFilter}` : undefined,
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 22,
          background:
            'radial-gradient(ellipse at 40% 58%, rgba(124,58,237,0.22), rgba(54,35,98,0.11) 48%, rgba(0,0,0,0) 72%)',
          filter: `blur(${mix(10, 26, depthReveal)}px)`,
          opacity: depthReveal * 0.22,
          transform: `translate3d(${-visibleDepth * 0.42}px, ${visibleDepth * 1.18}px, 0) scale(1.01)`,
        }}
      />
      {/* Contact blob: reads as AO + soft ground under the slab */}
      <div
        style={{
          position: 'absolute',
          left: '-6%',
          right: '-18%',
          top: '72%',
          height: '42%',
          borderRadius: '50%',
          background:
            'radial-gradient(ellipse 48% 42% at 50% 42%, rgba(0,0,0,0.5), rgba(0,0,0,0.22) 52%, transparent 72%)',
          filter: 'blur(34px)',
          opacity: depthReveal * 0.55,
          transform: `translate3d(${visibleDepth * 0.12}px, ${visibleDepth * 0.85}px, 0) scaleX(1.05)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -visibleDepth,
          top: 0,
          width: `calc(100% + ${visibleDepth}px)`,
          height: `calc(100% + ${visibleDepth}px)`,
          borderRadius: 24,
          opacity: wallOpacity,
          // One clipped shell instead of separate side/bottom/corner panels.
          // Extra points approximate a rounded top-left perspective cut.
          clipPath: `polygon(${visibleDepth * 1.75}px 4px, 100% 4px, 100% calc(100% - ${visibleDepth}px), calc(100% - ${visibleDepth * 0.12}px) calc(100% - ${visibleDepth * 0.12}px), calc(100% - ${visibleDepth}px) 100%, 0 100%, 0 ${visibleDepth * 2.62}px, ${visibleDepth * 0.1}px ${visibleDepth * 2.36}px, ${visibleDepth * 0.34}px ${visibleDepth * 2.08}px, ${visibleDepth * 0.78}px ${visibleDepth * 1.55}px, ${visibleDepth * 1.22}px ${visibleDepth * 0.9}px)`,
          background: [
            'linear-gradient(132deg, rgba(255,255,255,0.72) 0%, rgba(235,228,250,0.86) 18%, rgba(184,169,218,0.9) 49%, rgba(91,74,136,0.96) 100%)',
            'radial-gradient(ellipse 90% 64% at 20% 12%, rgba(255,255,255,0.48), rgba(255,255,255,0) 56%)',
            'linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0) 32%, rgba(35,26,66,0.2) 100%)',
          ].join(', '),
          boxShadow:
            'inset 12px 10px 18px rgba(255,255,255,0.3), inset -8px -10px 18px rgba(35,27,67,0.28), 0 10px 22px rgba(0,0,0,0.1)',
          zIndex: 1,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 22,
          border: 'none',
          borderTop: `4px solid ${accent}`,
          background: [
            'linear-gradient(152deg, rgba(255,255,255,1) 0%, rgba(253,252,255,1) 38%, rgba(248,246,253,1) 100%)',
            'radial-gradient(ellipse 85% 65% at 14% 10%, rgba(255,255,255,0.98), rgba(255,255,255,0) 58%)',
            'radial-gradient(ellipse 70% 55% at 92% 88%, rgba(124,58,237,0.045), rgba(124,58,237,0) 52%)',
            'linear-gradient(180deg, rgba(252,251,254,1), rgba(247,245,252,1))',
          ].join(', '),
          boxShadow: [
            cardShadow,
            'inset 0 0 0 1px rgba(231,228,239,0.95)',
            '0 0 7px rgba(124,58,237,0.14)',
            `inset 0 -16px 30px rgba(112,87,157,${0.032 + 0.038 * depthReveal})`,
          ].join(', '),
          overflow: 'visible',
          zIndex: 3,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 22,
            pointerEvents: 'none',
            opacity: mix(0.58, 0.78, depthReveal),
            background: [
              'linear-gradient(135deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 34%, rgba(255,255,255,0) 100%)',
              'linear-gradient(180deg, rgba(255,255,255,0.2), rgba(255,255,255,0) 44%)',
              'radial-gradient(circle at 0% 100%, rgba(124,58,237,0.06), rgba(124,58,237,0) 38%)',
              'radial-gradient(ellipse 90% 60% at 100% 0%, rgba(96,165,250,0.06), rgba(96,165,250,0) 48%)',
            ].join(', '),
          }}
        />
        {children}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 22,
            overflow: 'hidden',
            opacity: revealSheen * 0.48,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-18%',
              bottom: '-18%',
              width: '34%',
              background:
                'linear-gradient(110deg, transparent 12%, rgba(255,255,255,0.62) 42%, rgba(167,139,250,0.18) 54%, transparent 76%)',
              transform: `translateX(${mix(-140, 420, smootherStep01((frame - (start + 2)) / 28))}%) rotate(8deg)`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

const IslandHeader = ({
  icon,
  title,
  subtitle,
}: {
  icon?: ReactNode;
  title: string;
  subtitle: string;
}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
    {icon ? (
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 15,
          display: 'grid',
          placeItems: 'center',
          color: '#ffffff',
          background: 'linear-gradient(145deg, #9f7aea 0%, #7c3aed 42%, #6d28d9 100%)',
          border: '1px solid rgba(255,255,255,0.18)',
          boxShadow:
            '0 1px 0 rgba(255,255,255,0.28) inset, 0 14px 28px rgba(124,58,237,0.28), 0 4px 10px rgba(76,29,149,0.15)',
        }}
      >
        {icon}
      </div>
    ) : null}
    <div>
      <div style={{fontSize: 21, fontWeight: 760, letterSpacing: 0, color: colors.lightText}}>{title}</div>
      <div style={{fontSize: 13, color: colors.lightMuted, marginTop: 4}}>{subtitle}</div>
    </div>
  </div>
);

const getBackgroundIslandFocus = (focusProgress: number) => ({
  focusLift: -focusProgress * 0.34,
  focusScale: 1 - focusProgress * 0.014,
  focusOpacity: 1 - focusProgress * 0.52,
});

const CertificateRow = ({
  progress,
  compact = false,
}: {
  progress: number;
  compact?: boolean;
}) => (
  <div
    style={{
      height: compact ? 62 : 64,
      borderRadius: 16,
      border: `1px solid rgba(124,58,237,${0.12 + progress * 0.16})`,
      background:
        'linear-gradient(180deg, #ffffff, #fcfbfe), radial-gradient(ellipse 80% 90% at 8% 24%, rgba(124,58,237,0.08), transparent 58%)',
      display: 'grid',
      gridTemplateColumns: compact ? '38px 1fr auto' : '42px 1fr auto',
      alignItems: 'center',
      gap: compact ? 12 : 14,
      padding: compact ? '0 15px' : '0 18px',
      boxShadow: [
        '0 1px 0 rgba(255,255,255,0.88) inset',
        `0 ${10 + progress * 8}px ${22 + progress * 18}px rgba(15,23,42,${0.035 + progress * 0.035})`,
        `0 0 ${progress * 24}px rgba(124,58,237,${progress * 0.14})`,
      ].join(', '),
    }}
  >
    <div
      style={{
        width: compact ? 38 : 42,
        height: compact ? 38 : 42,
        borderRadius: 13,
        display: 'grid',
        placeItems: 'center',
        background: 'linear-gradient(145deg, #8b5cf6, #6d28d9)',
        color: '#ffffff',
        boxShadow: '0 10px 20px rgba(124,58,237,0.18), inset 0 1px 0 rgba(255,255,255,0.32)',
      }}
    >
      <div
        style={{
          width: compact ? 22 : 24,
          height: compact ? 22 : 24,
          background: '#ffffff',
          maskImage: `url(${staticFile('assets/credential-theft-icon.png')})`,
          WebkitMaskImage: `url(${staticFile('assets/credential-theft-icon.png')})`,
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
        }}
      />
    </div>
    <div style={{minWidth: 0}}>
      <div
        style={{
          fontSize: compact ? 15 : 16,
          fontWeight: 810,
          lineHeight: 1.08,
          color: colors.lightText,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        Credential Theft Defense
      </div>
      <div style={{fontSize: compact ? 11 : 12, color: colors.lightMuted, marginTop: 5, fontWeight: 650}}>
        Completed
      </div>
    </div>
    <span
      style={{
        fontSize: 11,
        fontWeight: 760,
        color: colors.green,
        padding: '7px 11px',
        borderRadius: 999,
        background: 'rgba(52,211,153,0.1)',
        border: '1px solid rgba(52,211,153,0.2)',
        whiteSpace: 'nowrap',
      }}
    >
      Earned
    </span>
  </div>
);

const CertificateIsland = ({
  frame,
  fps,
  focusProgress = 0,
}: {
  frame: number;
  fps: number;
  focusProgress?: number;
}) => {
  const expand = smootherStep01((frame - (F2_RESOLUTION_DOCK_START + 18)) / 70);
  const rowIn = smootherStep01((frame - (F2_RESOLUTION_DOCK_END - 18)) / 34);
  const settle = smoothBump(
    frame,
    F2_RESOLUTION_DOCK_END - 12,
    F2_RESOLUTION_DOCK_END + 4,
    F2_RESOLUTION_DOCK_END + 14,
    F2_RESOLUTION_DOCK_END + 36,
  );

  return (
    <DashboardIsland
      frame={frame}
      fps={fps}
      start={F2_ISLAND_REVEAL_START}
      style={{left: mix(48, 48, expand), top: mix(100, 92, expand), width: 690, height: mix(214, 286, expand) + settle * 5}}
      {...getBackgroundIslandFocus(focusProgress)}
    >
      <div style={{padding: '32px 32px 26px'}}>
        <IslandHeader
          icon={<Award size={24} strokeWidth={2.4} />}
          title="Your Certificates"
          subtitle={`${smoothCount(frame, F2_RESOLUTION_DOCK_START + 28, F2_RESOLUTION_DOCK_END - 6, 1, 2)} earned certificates`}
        />
        <div style={{display: 'grid', gap: 12, marginTop: 24}}>
          <div
            style={{
              height: 62,
              borderRadius: 16,
              border: '1px solid rgba(231,229,239,0.95)',
              background: 'linear-gradient(180deg, #ffffff, #fcfbfe)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 22px',
              boxShadow:
                '0 1px 0 rgba(255,255,255,0.88) inset, 0 12px 26px rgba(15,23,42,0.042), 0 4px 10px rgba(15,23,42,0.035)',
            }}
          >
            <span style={{fontSize: 14, fontWeight: 720}}>Phishing Awareness Essentials</span>
            <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 760,
                  color: colors.primary,
                  padding: '8px 12px',
                  borderRadius: 999,
                  background: 'rgba(124,58,237,0.08)',
                  border: '1px solid rgba(124,58,237,0.16)',
                }}
              >
                Until 28/03/2027
              </span>
              <ExternalLink size={15} color="#a1a1aa" />
            </div>
          </div>
          <div
            style={{
              opacity: rowIn,
              transform: `translateY(${(1 - rowIn) * 10 + settle * 2}px)`,
            }}
          >
            <CertificateRow progress={rowIn} />
          </div>
        </div>
      </div>
    </DashboardIsland>
  );
};

const CampaignIsland = ({
  frame,
  fps,
  focusProgress = 0,
}: {
  frame: number;
  fps: number;
  focusProgress?: number;
}) => {
  const rows = [
    {name: 'Payroll Review Notice', date: 'Jan 12, 2026', status: 'Reported', color: colors.primary},
    {name: 'VPN Reset Required', date: 'Feb 18, 2026', status: 'Ignored', color: colors.amber},
    {name: 'Unusual Sign-in Attempt', date: 'Apr 8, 2026', status: 'Phished', color: colors.red},
  ];

  return (
    <DashboardIsland
      frame={frame}
      fps={fps}
      start={F2_ISLAND_REVEAL_START + F2_ISLAND_REVEAL_GAP}
      style={{left: 845, top: 84, width: 680, height: 284}}
      {...getBackgroundIslandFocus(focusProgress)}
    >
      <div style={{padding: '27px 30px 20px'}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <IslandHeader icon={<BarChart3 size={24} strokeWidth={2.4} />} title="Recent Campaigns" subtitle="3 phishing simulations" />
          <div style={{display: 'flex', gap: 10}}>
            <span style={{fontSize: 12, fontWeight: 730, color: colors.red, padding: '7px 12px', borderRadius: 999, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.18)'}}>1 phished</span>
            <span style={{fontSize: 12, fontWeight: 730, color: colors.primary, padding: '7px 12px', borderRadius: 999, background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.18)'}}>1 reported</span>
          </div>
        </div>
        <div style={{display: 'grid', gap: 9, marginTop: 17}}>
          {rows.map((row, index) => (
            <div
              key={row.name}
              style={{
                height: 50,
                borderRadius: 15,
                border: '1px solid rgba(231,229,239,0.95)',
                background: 'linear-gradient(180deg, #ffffff, #fcfbfe)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 18px',
                opacity: fade(frame, F2_ISLAND_REVEAL_START + F2_ISLAND_REVEAL_GAP + 8 + index * 4, F2_ISLAND_REVEAL_START + F2_ISLAND_REVEAL_GAP + 22 + index * 4),
                boxShadow:
                  '0 1px 0 rgba(255,255,255,0.9) inset, 0 8px 20px rgba(15,23,42,0.036), 0 2px 6px rgba(15,23,42,0.03)',
              }}
            >
              <div>
                <div style={{fontSize: 14, fontWeight: 760}}>{row.name}</div>
                <div style={{fontSize: 11, color: colors.lightMuted, marginTop: 4}}>{row.date}</div>
              </div>
              <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                <span style={{width: 6, height: 6, borderRadius: 999, background: row.color}} />
                <span style={{fontSize: 12, fontWeight: 730, color: row.color}}>{row.status}</span>
                <ChevronRight size={14} color="#b8b5c2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardIsland>
  );
};

const AssignedTrainingIsland = ({
  frame,
  fps,
  focusProgress = 0,
}: {
  frame: number;
  fps: number;
  focusProgress?: number;
}) => {
  const pulse = Math.max(
    smoothBump(
      frame,
      F2_DASHBOARD_DROP_LAND - 2,
      F2_DASHBOARD_DROP_LAND + 3,
      F2_DASHBOARD_DROP_LAND + 7,
      F2_DASHBOARD_DROP_LAND + 22,
    ),
    focusProgress * (0.38 + 0.16 * Math.sin(frame * 0.12)),
  );
  const rimSweep = smoothBump(frame, F2_CARD_FOCUS_START + 20, F2_CARD_FOCUS_START + 48, F2_CARD_FOCUS_START + 76, F2_CARD_FOCUS_START + 104);
  const clickReady = smoothBump(frame, F2_CURSOR_CLICK_FRAME - 24, F2_CURSOR_CLICK_FRAME - 6, F2_CURSOR_CLICK_FRAME + 10, F2_CURSOR_CLICK_FRAME + 30);
  const resolved = smootherStep01((frame - (F2_RESOLUTION_DOCK_START + 28)) / 78);
  const resolvedPulse = smoothBump(
    frame,
    F2_RESOLUTION_DOCK_END - 10,
    F2_RESOLUTION_DOCK_END + 4,
    F2_RESOLUTION_DOCK_END + 16,
    F2_RESOLUTION_DOCK_END + 42,
  );
  return (
    <DashboardIsland
      frame={frame}
      fps={fps}
      start={F2_ISLAND_REVEAL_START + F2_ISLAND_REVEAL_GAP * 2}
      focusLift={focusProgress * 0.46}
      focusScale={1 + focusProgress * 0.026}
      style={{
        left: 1096,
        top: 420 - pulse * 5 - focusProgress * 4,
        width: 430,
        height: 204,
        overflow: 'visible',
        zIndex: focusProgress > 0 ? 35 : undefined,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -12,
          borderRadius: 30,
          opacity: focusProgress,
          background:
            'linear-gradient(135deg, rgba(167,139,250,0.34), rgba(124,58,237,0.06) 42%, rgba(52,211,153,0.14) 100%)',
          filter: 'blur(10px)',
          transform: `scale(${0.98 + focusProgress * 0.045})`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: -4,
          borderRadius: 26,
          opacity: focusProgress * 0.86,
          border: '2px solid rgba(167,139,250,0.54)',
          boxShadow: `0 0 ${28 + pulse * 28}px rgba(124,58,237,${0.22 + pulse * 0.16}), inset 0 0 18px rgba(167,139,250,0.12)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: -2,
          borderRadius: 26,
          overflow: 'hidden',
          opacity: focusProgress * rimSweep,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: -42,
            bottom: -42,
            width: 92,
            background:
              'linear-gradient(105deg, transparent, rgba(255,255,255,0.54) 42%, rgba(167,139,250,0.28) 52%, transparent)',
            transform: `translateX(${mix(-120, 520, rimSweep)}px) rotate(12deg)`,
            mixBlendMode: 'screen',
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          top: -13,
          right: -13,
          width: 34,
          height: 34,
          borderRadius: 999,
          background: 'linear-gradient(145deg, #fb7185 0%, #ef4444 48%, #dc2626 100%)',
          border: '3px solid #ffffff',
          boxShadow:
            `0 1px 2px rgba(0,0,0,0.14), 0 3px 8px rgba(220,38,38,0.22), 0 14px ${28 + focusProgress * 16}px rgba(239,68,68,${0.32 + focusProgress * 0.18}), inset 0 1px 0 rgba(255,255,255,0.35)`,
          display: 'grid',
          placeItems: 'center',
          color: '#ffffff',
          fontSize: 14,
          fontWeight: 860,
          opacity: 1 - resolved,
          transform: `scale(${(1 + clickReady * 0.08) * (1 - resolved * 0.18)})`,
        }}
      >
        1
      </div>
      <div style={{padding: '25px 28px 22px'}}>
        <div style={{fontSize: 21, fontWeight: 790}}>Assigned Training</div>
        <div
          style={{
            marginTop: 18,
            minHeight: 62,
            borderRadius: 16,
            border: '1px solid rgba(231,229,239,0.95)',
            background:
              'linear-gradient(180deg, #ffffff 0%, #fcfbfe 100%), radial-gradient(ellipse 80% 90% at 12% 20%, rgba(52,211,153,0.08), rgba(252,251,254,0.6) 55%)',
            boxShadow:
              `0 1px 0 rgba(255,255,255,0.85) inset, 0 ${10 + focusProgress * 8}px ${24 + focusProgress * 18}px rgba(15,23,42,${0.045 + focusProgress * 0.035}), 0 3px 8px rgba(15,23,42,0.04), 0 0 ${resolved * 28}px rgba(52,211,153,${resolved * 0.12}), 0 0 0 1px rgba(124,58,237,${0.04 + focusProgress * 0.16})`,
            padding: '0 16px',
            display: 'grid',
            gridTemplateColumns: '38px 1fr auto',
            gap: 12,
            alignItems: 'center',
            transform: `scale(${1 + resolvedPulse * 0.01})`,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 13,
              display: 'grid',
              placeItems: 'center',
              background:
                resolved > 0.5
                  ? 'linear-gradient(135deg, rgba(52,211,153,0.18), rgba(124,58,237,0.08))'
                  : 'linear-gradient(135deg, rgba(124,58,237,0.14), rgba(167,139,250,0.09))',
              color: resolved > 0.5 ? colors.green : colors.primary,
              border: `1px solid ${resolved > 0.5 ? 'rgba(52,211,153,0.18)' : 'rgba(124,58,237,0.13)'}`,
            }}
          >
            <div style={{position: 'relative', width: 24, height: 24}}>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: 1 - resolved,
                  background: colors.primary,
                  maskImage: `url(${staticFile('assets/credential-theft-icon.png')})`,
                  WebkitMaskImage: `url(${staticFile('assets/credential-theft-icon.png')})`,
                  maskRepeat: 'no-repeat',
                  WebkitMaskRepeat: 'no-repeat',
                  maskPosition: 'center',
                  WebkitMaskPosition: 'center',
                  maskSize: 'contain',
                  WebkitMaskSize: 'contain',
                }}
              />
              <CheckCircle2
                size={24}
                strokeWidth={2.7}
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: resolved,
                  transform: `scale(${0.82 + resolved * 0.18 + resolvedPulse * 0.08})`,
                }}
              />
            </div>
          </div>
          <div>
            <div style={{fontSize: 17, fontWeight: 810, lineHeight: 1.18, color: colors.lightText}}>
              Credential Theft Defense
            </div>
            <div style={{position: 'relative', height: 17, marginTop: 5, fontSize: 12, fontWeight: 620}}>
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  color: colors.lightMuted,
                  opacity: 1 - resolved,
                  transform: `translateY(${-resolved * 5}px)`,
                }}
              >
                Recommended after recent risk increase
              </span>
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  color: colors.green,
                  fontWeight: 720,
                  opacity: resolved,
                  transform: `translateY(${(1 - resolved) * 5}px)`,
                }}
              >
                Completed
              </span>
            </div>
          </div>
          <span style={{fontSize: 11, color: colors.lightMuted, fontWeight: 740, whiteSpace: 'nowrap'}}>
            8 min
          </span>
        </div>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            marginTop: 14,
            height: 34,
            padding: '0 15px',
            borderRadius: 10,
            background: 'linear-gradient(180deg, #8b5cf6 0%, #7c3aed 48%, #6d28d9 100%)',
            color: '#ffffff',
            fontSize: 13,
            fontWeight: 780,
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow:
              `0 1px 0 rgba(255,255,255,0.22) inset, 0 ${10 + clickReady * 7}px ${22 + clickReady * 18}px rgba(124,58,237,${0.26 + clickReady * 0.18}), 0 3px 10px rgba(76,29,149,0.18)`,
            opacity: 1 - resolved,
            transform: `translateY(${-clickReady * 1.5 + resolved * 6}px) scale(${(1 + clickReady * 0.025) * (1 - resolved * 0.04)})`,
          }}
        >
          Start course <ChevronRight size={14} />
        </div>
      </div>
    </DashboardIsland>
  );
};

const WeekIsland = ({
  frame,
  fps,
  focusProgress = 0,
}: {
  frame: number;
  fps: number;
  focusProgress?: number;
}) => (
  <DashboardIsland
    frame={frame}
    fps={fps}
    start={F2_ISLAND_REVEAL_START + F2_ISLAND_REVEAL_GAP * 3}
    style={{left: 1096, top: 690, width: 430, height: 206}}
    {...getBackgroundIslandFocus(focusProgress)}
  >
    <div style={{padding: '27px 30px'}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        <div style={{fontSize: 17, fontWeight: 780}}>This Week</div>
        <span style={{fontSize: 12, color: colors.primary, fontWeight: 760, padding: '6px 12px', borderRadius: 999, background: 'rgba(124,58,237,0.09)', border: '1px solid rgba(124,58,237,0.18)'}}>Active</span>
      </div>
      <div
        style={{
          marginTop: 19,
          borderRadius: 18,
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.45), rgba(124,58,237,0.06)), linear-gradient(180deg, rgba(124,58,237,0.09), rgba(124,58,237,0.04))',
          border: '1px solid rgba(124,58,237,0.16)',
          height: 112,
          display: 'grid',
          gridTemplateColumns: '1fr 1px 1fr',
          alignItems: 'center',
          boxShadow:
            '0 1px 0 rgba(255,255,255,0.65) inset, 0 10px 22px rgba(124,58,237,0.07), 0 2px 6px rgba(15,23,42,0.04)',
        }}
      >
        <div style={{textAlign: 'center'}}>
          <Clock size={18} color="#9b96a6" />
          <div style={{fontSize: 54, fontWeight: 820, color: '#70717d', lineHeight: 1, marginTop: 3}}>7</div>
          <div style={{fontSize: 11, color: '#9b96a6', fontWeight: 730}}>hours</div>
        </div>
        <div style={{height: 70, background: 'rgba(124,58,237,0.14)'}} />
        <div style={{textAlign: 'center'}}>
          <BookOpen size={18} color="#9b96a6" />
          <div style={{fontSize: 54, fontWeight: 820, color: '#70717d', lineHeight: 1, marginTop: 3}}>4</div>
          <div style={{fontSize: 11, color: '#9b96a6', fontWeight: 730}}>modules</div>
        </div>
      </div>
    </div>
  </DashboardIsland>
);

const DashboardReveal = ({frame, fps}: {frame: number; fps: number}) => {
  const sceneIn = fade(frame, F2_DASHBOARD_START, F2_DASHBOARD_START + 18);
  const camera = getDashboardCamera(frame, fps);
  const focus = getCardFocusProgress(frame);

  return (
    <AbsoluteFill style={{zIndex: 7, opacity: sceneIn, pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 48% 64%, rgba(167,139,250,0.16), transparent 34%), radial-gradient(circle at 88% 25%, rgba(124,58,237,0.14), transparent 28%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `perspective(1900px) ${camera.transform}`,
          transformOrigin: '42% 58%',
          transformStyle: 'preserve-3d',
        }}
      >
        <CertificateIsland frame={frame} fps={fps} focusProgress={focus} />
        <CampaignIsland frame={frame} fps={fps} focusProgress={focus} />
        <AssignedTrainingIsland frame={frame} fps={fps} focusProgress={focus} />
        <WeekIsland frame={frame} fps={fps} focusProgress={focus} />
      </div>
    </AbsoluteFill>
  );
};

const CardFocusCursorLayer = ({frame}: {frame: number}) => {
  const focus = getCardFocusProgress(frame);
  const entryProgress = easeInOutCubic((frame - F2_CURSOR_ENTER_START) / 42);
  const settleProgress = easeOutCubic((frame - (F2_CURSOR_CLICK_FRAME + 8)) / 24);
  const startPoint = {x: 1638, y: 358};
  const cardPoint = {x: 1205, y: 576};
  const settlePoint = {x: 1194, y: 572};
  const position = cubicPoint(
    startPoint,
    {x: 1540, y: 434},
    {x: 1364, y: 520},
    cardPoint,
    entryProgress,
  );
  const x = mix(position.x, settlePoint.x, settleProgress * 0.34);
  const y = mix(position.y, settlePoint.y, settleProgress * 0.34);
  const cursorIn = fade(frame, F2_CURSOR_ENTER_START - 8, F2_CURSOR_ENTER_START + 8);
  const cursorOut = 1 - fade(frame, F2_CARD_FOCUS_EXIT_START + 8, F2_CARD_FOCUS_EXIT_END);
  const opacity = cursorIn * cursorOut * focus;
  const pointerActive = frame >= F2_CURSOR_HOVER_FRAME;
  const pointerScale = pointerActive ? 1 : 0.94;
  const cursorScale = pointerActive ? 0.94 : 1;
  const clickPulse = smoothBump(frame, F2_CURSOR_CLICK_FRAME - 5, F2_CURSOR_CLICK_FRAME + 1, F2_CURSOR_CLICK_FRAME + 4, F2_CURSOR_CLICK_FRAME + 22);
  const cursorPress = smoothBump(frame, F2_CURSOR_CLICK_FRAME - 2, F2_CURSOR_CLICK_FRAME, F2_CURSOR_CLICK_FRAME + 1, F2_CURSOR_CLICK_FRAME + 8);

  return (
    <AbsoluteFill style={{zIndex: 46, opacity, pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: 34 + clickPulse * 116,
          height: 34 + clickPulse * 116,
          borderRadius: 999,
          border: `3px solid rgba(167,139,250,${0.46 * (1 - clickPulse)})`,
          background: `radial-gradient(circle, rgba(255,255,255,${0.2 * (1 - clickPulse)}), rgba(124,58,237,${0.17 * (1 - clickPulse)}), transparent 72%)`,
          transform: `translate(-50%, -50%) scale(${0.54 + clickPulse * 0.62})`,
          filter: `blur(${clickPulse * 0.4}px)`,
          opacity: clickPulse > 0 ? 1 : 0,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          opacity: pointerActive ? 1 : 0,
          transform: `translate(-30px, -4px) scale(${1.02 * pointerScale * (1 - cursorPress * 0.08)}) rotate(${cursorPress * -4}deg)`,
          transformOrigin: '30px 4px',
          filter: 'drop-shadow(0 18px 24px rgba(27,23,43,0.34)) drop-shadow(0 0 16px rgba(124,58,237,0.24))',
        }}
      >
        <ThemedPointerHand />
      </div>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          opacity: pointerActive ? 0 : 1,
          transform: `translate(-11px, -10px) scale(${2.55 * cursorScale * (1 - cursorPress * 0.06)}) rotate(${cursorPress * -2}deg)`,
          transformOrigin: '11px 10px',
          filter: 'drop-shadow(0 12px 18px rgba(27,23,43,0.26))',
        }}
      >
        <ThemedArrowCursor />
      </div>
    </AbsoluteFill>
  );
};

const CardFocusLayer = ({frame}: {frame: number}) => {
  const focus = getCardFocusProgress(frame);
  if (focus <= 0) {
    return null;
  }

  return (
    <AbsoluteFill style={{zIndex: 46, pointerEvents: 'none'}}>
      <CardFocusCursorLayer frame={frame} />
    </AbsoluteFill>
  );
};

// Section 5: Course overview + module completion wave

const courseModules = [
  {title: 'Recognize credential traps', detail: 'Fake login cues'},
  {title: 'Verify the login surface', detail: 'Domain and MFA signals'},
  {title: 'Report the request', detail: 'Route to security'},
  {title: 'Protect the account', detail: 'Reset and confirm'},
];

const getModuleProgress = (frame: number, index: number) => {
  const start = F2_MODULE_WAVE_START + index * F2_MODULE_STAGGER;
  const end = start + F2_MODULE_FILL_DURATION;
  return smootherStep01((frame - start) / (end - start));
};

const CourseModuleWaveRow = ({
  frame,
  index,
  title,
  detail,
}: {
  frame: number;
  index: number;
  title: string;
  detail: string;
}) => {
  const progress = getModuleProgress(frame, index);
  const rowStart = F2_MODULE_WAVE_START + index * F2_MODULE_STAGGER;
  const rowIn = smootherStep01((frame - (F2_COURSE_OPEN_END + 10 + index * 7)) / 18);
  const checkIn = smootherStep01((progress - 0.82) / 0.18);
  const isActive = index === 0;
  const pulse = smoothBump(
    frame,
    rowStart + F2_MODULE_FILL_DURATION - 8,
    rowStart + F2_MODULE_FILL_DURATION,
    rowStart + F2_MODULE_FILL_DURATION + 10,
    rowStart + F2_MODULE_FILL_DURATION + 30,
  );

  return (
    <div
      style={{
        height: 126,
        borderRadius: 24,
        background:
          isActive || progress > 0.02
            ? 'linear-gradient(180deg, rgba(255,255,255,0.99), rgba(252,250,255,0.97)), radial-gradient(ellipse 85% 120% at 0% 50%, rgba(124,58,237,0.1), transparent 54%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0.94), rgba(250,249,253,0.9))',
        border: `1px solid rgba(124,58,237,${0.1 + progress * 0.22})`,
        boxShadow: [
          '0 1px 0 rgba(255,255,255,0.95) inset',
          `0 ${8 + progress * 12}px ${20 + progress * 26}px rgba(32,17,66,${0.035 + progress * 0.04})`,
          `0 0 ${pulse * 36}px rgba(124,58,237,${pulse * 0.2})`,
        ].join(', '),
        padding: '22px 24px',
        display: 'grid',
        gridTemplateColumns: '54px 1fr',
        gap: 18,
        alignItems: 'center',
        opacity: rowIn,
        transform: `translateY(${(1 - rowIn) * 18 - pulse * 2}px) scale(${0.985 + rowIn * 0.015 + pulse * 0.006})`,
      }}
    >
      <div
        style={{
          width: 54,
          height: 54,
          borderRadius: 18,
          display: 'grid',
          placeItems: 'center',
          background:
            progress > 0.94
              ? 'linear-gradient(145deg, #7c3aed, #5b21b6)'
              : 'linear-gradient(145deg, rgba(124,58,237,0.13), rgba(167,139,250,0.06))',
          color: progress > 0.94 ? '#ffffff' : colors.primary,
          border: `1px solid ${progress > 0.94 ? 'rgba(255,255,255,0.5)' : 'rgba(124,58,237,0.14)'}`,
          boxShadow:
            progress > 0.94
              ? '0 14px 28px rgba(124,58,237,0.28), inset 0 1px 0 rgba(255,255,255,0.35)'
              : 'inset 0 1px 0 rgba(255,255,255,0.7)',
          transform: `scale(${1 + pulse * 0.08})`,
        }}
      >
        <CheckCircle2 size={25} strokeWidth={2.7} opacity={0.28 + checkIn * 0.72} />
      </div>

      <div>
        <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 18}}>
          <div style={{fontSize: 24, fontWeight: 820, color: colors.lightText, letterSpacing: 0}}>
            {title}
          </div>
        </div>
        <div style={{fontSize: 15, color: '#696272', fontWeight: 710, marginTop: 7}}>
          {detail}
        </div>
        <div
          style={{
            marginTop: 18,
            height: 8,
            borderRadius: 999,
            background: 'rgba(124,58,237,0.08)',
            overflow: 'hidden',
            border: '1px solid rgba(124,58,237,0.08)',
          }}
        >
          <div
            style={{
              width: `${progress * 100}%`,
              height: '100%',
              borderRadius: 999,
              background:
                'linear-gradient(90deg, #6d28d9 0%, #7c3aed 54%, #a78bfa 100%)',
              boxShadow: `0 0 ${8 + progress * 22}px rgba(124,58,237,${0.2 + progress * 0.16})`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

const CertificateSlabContent = ({
  frame,
  fps,
  progress,
}: {
  frame: number;
  fps: number;
  progress: number;
}) => {
  const contentIn = smootherStep01((frame - (F2_CERTIFICATE_MORPH_START + 4)) / 24) * progress;
  const logoIn = smootherStep01((frame - (F2_CERTIFICATE_REVEAL_START - 8)) / 18) * progress;
  const titleIn = smootherStep01((frame - (F2_CERTIFICATE_REVEAL_START + 4)) / 24) * progress;
  const stampInk = smootherStep01((frame - (F2_CERTIFICATE_STAMP_FRAME + 1)) / 18);
  const stampRevealRadius = 14 + stampInk * 94;
  const stampPress = smoothBump(
    frame,
    F2_CERTIFICATE_STAMP_FRAME - 4,
    F2_CERTIFICATE_STAMP_FRAME + 1,
    F2_CERTIFICATE_STAMP_FRAME + 5,
    F2_CERTIFICATE_STAMP_FRAME + 15,
  );
  const shine = smoothBump(
    frame,
    F2_CERTIFICATE_STAMP_FRAME + 8,
    F2_CERTIFICATE_STAMP_FRAME + 22,
    F2_CERTIFICATE_STAMP_FRAME + 48,
    F2_CERTIFICATE_STAMP_FRAME + 78,
  );
  const detailIn = smootherStep01((frame - (F2_CERTIFICATE_REVEAL_START + 18)) / 24) * progress;
  const footerIn = smootherStep01((frame - (F2_CERTIFICATE_REVEAL_START + 32)) / 24) * progress;

  if (progress <= 0.01) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: contentIn,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 18,
          borderRadius: 28,
          border: '1px solid rgba(35,24,56,0.075)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.58)',
          opacity: 0.62,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 74,
          width: 184,
          height: '100%',
          opacity: 0.58 * progress,
          background:
            'linear-gradient(180deg, rgba(124,58,237,0.09), rgba(167,139,250,0.13) 52%, rgba(124,58,237,0.08))',
          clipPath: 'polygon(0 0, 100% 0, 100% 87%, 50% 78%, 0 87%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 38,
          borderRadius: 26,
          opacity: 0.22 * progress,
          background:
            'repeating-radial-gradient(circle at 62% 46%, rgba(124,58,237,0.16) 0px, rgba(124,58,237,0.16) 1px, transparent 2px, transparent 15px)',
          maskImage: 'linear-gradient(90deg, transparent 0%, transparent 48%, rgba(0,0,0,0.25) 66%, rgba(0,0,0,0.74) 100%)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, transparent 48%, rgba(0,0,0,0.25) 66%, rgba(0,0,0,0.74) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: 42,
          width: 218,
          opacity: logoIn,
          transform: `translateY(${(1 - logoIn) * 8}px)`,
        }}
      >
        <Img
          src={staticFile('assets/SL-Dark-logo.svg')}
          style={{width: '100%', height: 'auto', display: 'block'}}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: 150,
          width: 575,
          textAlign: 'left',
          opacity: titleIn,
          transform: `translateY(${(1 - titleIn) * 16}px)`,
        }}
      >
        <div
          style={{
            fontSize: 17,
            lineHeight: 1,
            fontFamily: certificateTextFont,
            fontWeight: 760,
            color: '#888596',
            textTransform: 'uppercase',
          }}
        >
          Certificate of completion
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 67,
            lineHeight: 0.94,
            fontFamily: certificateDisplayFont,
            fontWeight: 760,
            color: '#14131f',
            letterSpacing: 0,
            textWrap: 'balance',
          }}
        >
          Credential Theft Defense
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: 338,
          width: 470,
          opacity: detailIn,
          transform: `translateY(${(1 - detailIn) * 12}px)`,
        }}
      >
        <div
          style={{
            fontSize: 18,
            lineHeight: 1.15,
            fontFamily: certificateTextFont,
            fontWeight: 520,
            color: '#777184',
          }}
        >
          This certifies that
        </div>
        <div
          style={{
            marginTop: 7,
            fontSize: 44,
            lineHeight: 1,
            fontFamily: certificateDisplayFont,
            fontWeight: 760,
            color: '#6d42ee',
            letterSpacing: 0,
          }}
        >
          Jackie Chan
        </div>
        <div
          style={{
            marginTop: 10,
            fontSize: 16,
            lineHeight: 1.18,
            fontFamily: certificateTextFont,
            fontWeight: 520,
            color: '#777184',
          }}
        >
          successfully completed the course
        </div>
        <div
          style={{
            marginTop: 3,
            fontSize: 17,
            lineHeight: 1.1,
            fontFamily: certificateTextFont,
            fontWeight: 770,
            color: '#7044ee',
          }}
        >
          Credential Theft Defense
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          right: 94,
          top: 90,
          opacity: detailIn,
          transform: `translateY(${(1 - detailIn) * 10}px)`,
        }}
      >
        <div style={{fontSize: 12, lineHeight: 1, fontWeight: 850, color: '#8a8497', textTransform: 'uppercase'}}>
          Course duration
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 13, marginTop: 18}}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              display: 'grid',
              placeItems: 'center',
              color: colors.primary,
              background: 'rgba(124,58,237,0.1)',
              border: '1px solid rgba(124,58,237,0.12)',
            }}
          >
            <Clock size={22} strokeWidth={2.5} />
          </div>
          <div style={{fontSize: 20, fontWeight: 820, color: colors.lightText}}>8 min</div>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 86,
          bottom: 38,
          display: 'flex',
          gap: 78,
          alignItems: 'flex-end',
          opacity: footerIn,
          transform: `translateY(${(1 - footerIn) * 14}px)`,
        }}
      >
        <div style={{width: 190}}>
          <Img
            src={staticFile('assets/rubric.png')}
            style={{
              display: 'block',
              width: 138,
              height: 48,
              objectFit: 'contain',
              objectPosition: 'left center',
              filter: 'brightness(0) saturate(100%) opacity(0.9)',
              transform: 'rotate(-2deg) translateX(-2px)',
              transformOrigin: '0 50%',
            }}
          />
          <div style={{height: 2, marginTop: -3, background: 'rgba(124,58,237,0.42)'}} />
          <div style={{marginTop: 8, fontSize: 12, fontWeight: 710, color: '#8a8497'}}>Head of Learning</div>
        </div>
        <div style={{width: 176}}>
          <div style={{fontSize: 14, fontWeight: 850, color: colors.lightText}}>May 26, 2025</div>
          <div style={{height: 2, marginTop: 12, background: 'rgba(124,58,237,0.42)'}} />
          <div style={{marginTop: 8, fontSize: 12, fontWeight: 710, color: '#8a8497'}}>Date of completion</div>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          right: 90,
          bottom: 116,
          width: 256,
          height: 256,
          opacity: progress,
          transform: [
            `translateY(${stampPress * 5}px)`,
            `rotate(${-8 + stampPress * 0.8}deg)`,
            `scale(${1.018 - stampPress * 0.035})`,
          ].join(' '),
          transformOrigin: '50% 50%',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 18,
            borderRadius: '50%',
            opacity: stampPress * 0.28,
            border: '2px solid rgba(124,58,237,0.28)',
            background: 'radial-gradient(circle, rgba(124,58,237,0.08), transparent 62%)',
            filter: 'blur(1.2px)',
            transform: `scale(${0.9 + stampPress * 0.08})`,
          }}
        />
        <Img
          src={staticFile('assets/SL-Certificate-Stamp.png')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
            opacity: stampInk,
            filter: `drop-shadow(0 ${2 + stampPress * 2}px ${4 + stampPress * 5}px rgba(124,58,237,${0.04 + stampPress * 0.06}))`,
            maskImage: `radial-gradient(circle at 50% 50%, black 0%, black ${stampRevealRadius}%, transparent ${stampRevealRadius + 10}%)`,
            WebkitMaskImage: `radial-gradient(circle at 50% 50%, black 0%, black ${stampRevealRadius}%, transparent ${stampRevealRadius + 10}%)`,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          top: -160,
          bottom: -160,
          width: 86,
          left: -190,
          opacity: shine * 0.44,
          background:
            'linear-gradient(104deg, transparent 0%, rgba(255,255,255,0.5) 48%, rgba(167,139,250,0.12) 56%, transparent 100%)',
          transform: `translateX(${shine * 1240}px) rotate(14deg)`,
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
};

export const CourseOverviewLayer = ({
  frame,
  fps,
  disableCardTilt = false,
  originOverride,
}: {
  frame: number;
  fps: number;
  disableCardTilt?: boolean;
  originOverride?: {left: number; top: number; width: number; height: number};
}) => {
  const openProgress = smootherStep01((frame - F2_COURSE_OPEN_START) / (F2_COURSE_OPEN_END - F2_COURSE_OPEN_START));
  const shellSpring = spring({
    frame: Math.max(0, frame - F2_COURSE_OPEN_START),
    fps,
    config: {damping: 21, stiffness: 132, mass: 0.92},
  });
  const appear = fade(frame, F2_COURSE_OPEN_START - 1, F2_COURSE_OPEN_START + 12);
  const moduleProgresses = courseModules.map((_, index) => getModuleProgress(frame, index));
  const overallProgress = moduleProgresses.reduce((sum, value) => sum + value, 0) / courseModules.length;
  const completedCount = moduleProgresses.filter((value) => value > 0.96).length;
  const lessonScrub = smootherStep01((frame - (F2_MODULE_WAVE_START - 16)) / 118);
  const quizIn = smootherStep01((frame - (F2_MODULE_WAVE_START + 34)) / 36);
  const finalModuleDone =
    F2_MODULE_WAVE_START +
    (courseModules.length - 1) * F2_MODULE_STAGGER +
    F2_MODULE_FILL_DURATION;
  const finalLift = smoothBump(frame, finalModuleDone + 8, finalModuleDone + 22, finalModuleDone + 44, finalModuleDone + 74);
  const certificateMorph = smootherStep01((frame - F2_CERTIFICATE_MORPH_START) / 42);
  const courseContentOut = smootherStep01((frame - (F2_CERTIFICATE_MORPH_START + 8)) / 24);
  const certificateContentIn = smootherStep01((frame - F2_CERTIFICATE_REVEAL_START) / 34);
  const certificateWash = smoothBump(
    frame,
    F2_CERTIFICATE_MORPH_START + 4,
    F2_CERTIFICATE_MORPH_START + 16,
    F2_CERTIFICATE_MORPH_START + 32,
    F2_CERTIFICATE_MORPH_START + 52,
  );

  if (appear <= 0) {
    return null;
  }

  const origin = originOverride ?? {left: 1086, top: 410, width: 444, height: 220};
  const target = {left: 166, top: 72, width: 1268, height: 858};
  const certificateTarget = {left: 300, top: 158, width: 1000, height: 610};
  const courseLeft = mix(origin.left, target.left, openProgress);
  const courseTop = mix(origin.top, target.top, openProgress) - finalLift * 6;
  const courseWidth = mix(origin.width, target.width, openProgress);
  const courseHeight = mix(origin.height, target.height, openProgress);
  const certificateLeft = mix(courseLeft, certificateTarget.left, certificateMorph);
  const certificateTop = mix(courseTop, certificateTarget.top, certificateMorph);
  const certificateWidth = mix(courseWidth, certificateTarget.width, certificateMorph);
  const certificateHeight = mix(courseHeight, certificateTarget.height, certificateMorph);
  const dockTarget = {left: 80, top: 270, width: 626, height: 64};
  const dockProgress = smootherStep01(
    (frame - F2_RESOLUTION_DOCK_START) /
      (F2_RESOLUTION_DOCK_END - F2_RESOLUTION_DOCK_START),
  );
  const dockRowIn = smootherStep01((dockProgress - 0.56) / 0.44);
  const handoffOut = smootherStep01((frame - (F2_RESOLUTION_DOCK_END + 8)) / 28);
  const overlayDockReplicaVisible = frame < F2_OVERLAY_DOCK_REPLICA_SNAP_FRAME;
  const certificateSlabBlurPx =
    overlayDockReplicaVisible ? dockProgress * 2.5 * (1 - handoffOut) : 0;
  const resolutionBackdropOut = smootherStep01((frame - F2_RESOLUTION_START) / 24);
  const left = mix(certificateLeft, dockTarget.left, dockProgress);
  const top = mix(certificateTop, dockTarget.top, dockProgress);
  const width = mix(certificateWidth, dockTarget.width, dockProgress);
  const height = mix(certificateHeight, dockTarget.height, dockProgress);
  const radius = mix(mix(mix(24, 34, openProgress), 34, certificateMorph), 16, dockProgress);
  const certificateDetailOpacity = 1 - smootherStep01((dockProgress - 0.2) / 0.48);
  const revealStart = F2_COURSE_OPEN_END - 1;
  const headerIn = smootherStep01((frame - revealStart) / 14);
  const sidePanelIn = smootherStep01((frame - (revealStart + 8)) / 18);
  const progressIn = smootherStep01((frame - (revealStart + 15)) / 16);
  const playerIn = smootherStep01((frame - (revealStart + 22)) / 18);
  const quizCardIn = smootherStep01((frame - (revealStart + 34)) / 20);

  return (
    <AbsoluteFill style={{zIndex: 44, pointerEvents: 'none', opacity: appear * (1 - handoffOut)}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(7,6,11,0.16), rgba(7,6,11,0.32)), radial-gradient(circle at 52% 52%, transparent 16%, rgba(7,6,11,0.26) 72%)',
          opacity: openProgress * (1 - resolutionBackdropOut),
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 72% 50%, rgba(124,58,237,0.22), transparent 28%), radial-gradient(circle at 47% 62%, rgba(167,139,250,0.12), transparent 26%)',
          opacity: openProgress * 0.88 * (1 - resolutionBackdropOut),
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: left - 46,
          top: top + height - 30,
          width: width + 92,
          height: 76,
          borderRadius: '50%',
          background: 'rgba(0,0,0,0.48)',
          filter: 'blur(32px)',
          opacity: openProgress * 0.58 * (1 - handoffOut) * (overlayDockReplicaVisible ? 1 : 0),
          transform: `scaleX(${0.82 + openProgress * 0.18})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left,
          top,
          width,
          height,
          borderRadius: radius,
          overflow: 'hidden',
          opacity: overlayDockReplicaVisible ? 1 : 0,
          transform: disableCardTilt
            ? `scale(${0.985 + Math.min(shellSpring, 1.04) * 0.015})`
            : `perspective(1800px) rotateX(${mix(6.5, 0.8, openProgress)}deg) rotateY(${mix(9, -1.2, openProgress)}deg) scale(${0.985 + Math.min(shellSpring, 1.04) * 0.015})`,
          transformOrigin: '72% 54%',
          background:
            'linear-gradient(160deg, rgba(255,255,255,1) 0%, rgba(252,251,255,0.98) 48%, rgba(243,240,250,0.98) 100%)',
          border: '1px solid rgba(255,255,255,0.7)',
          boxShadow: [
            `0 ${54 - certificateMorph * 8}px ${110 - certificateMorph * 18}px rgba(0,0,0,${0.42 - certificateMorph * 0.04})`,
            `0 ${22 + certificateMorph * 4}px ${52 + certificateMorph * 22}px rgba(37,24,69,${0.24 - certificateMorph * 0.04})`,
            `0 0 ${42 + openProgress * 54 + certificateContentIn * 28}px rgba(124,58,237,${0.16 + openProgress * 0.14 + certificateContentIn * 0.08})`,
            'inset 0 1px 0 rgba(255,255,255,1)',
            'inset 0 -24px 48px rgba(124,58,237,0.035)',
          ].join(', '),
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 55% 40% at 18% 0%, rgba(167,139,250,0.16), transparent 64%), radial-gradient(ellipse 42% 32% at 88% 8%, rgba(124,58,237,0.1), transparent 60%)',
            opacity: 0.9,
          }}
        />

        <div
          style={{
            position: 'relative',
            height: '100%',
            padding: '42px 52px 46px',
            opacity: 1 - courseContentOut,
            filter: `blur(${courseContentOut * 7}px)`,
            transform: `translateY(${-courseContentOut * 22}px) scale(${1 - courseContentOut * 0.026})`,
          }}
        >
          <div style={{display: 'grid', gridTemplateColumns: '1fr 452px', gap: 36, height: '100%'}}>
            <div style={{minWidth: 0}}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 20,
                  opacity: headerIn,
                  transform: `translateY(${(1 - headerIn) * 14}px)`,
                }}
              >
                <div
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 18,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'linear-gradient(135deg, rgba(124,58,237,0.14), rgba(167,139,250,0.09))',
                    color: colors.primary,
                    border: '1px solid rgba(124,58,237,0.13)',
                    boxShadow: '0 18px 36px rgba(124,58,237,0.14), inset 0 1px 0 rgba(255,255,255,0.72)',
                  }}
                >
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      background: colors.primary,
                      maskImage: `url(${staticFile('assets/credential-theft-icon.png')})`,
                      WebkitMaskImage: `url(${staticFile('assets/credential-theft-icon.png')})`,
                      maskRepeat: 'no-repeat',
                      WebkitMaskRepeat: 'no-repeat',
                      maskPosition: 'center',
                      WebkitMaskPosition: 'center',
                      maskSize: 'contain',
                      WebkitMaskSize: 'contain',
                    }}
                  />
                </div>
                <div>
                  <div style={{fontSize: 43, lineHeight: 1.02, fontWeight: 860, color: colors.lightText}}>
                    Credential Theft Defense
                  </div>
                  <div style={{fontSize: 17, color: colors.lightMuted, fontWeight: 700, marginTop: 10}}>
                    Learn how to spot fake logins, verify MFA prompts, and report credential theft fast.
                  </div>
                </div>
              </div>

              <div style={{display: 'grid', gap: 18, marginTop: 42}}>
                {courseModules.map((item, index) => (
                  <CourseModuleWaveRow
                    key={item.title}
                    frame={frame}
                    index={index}
                    title={item.title}
                    detail={item.detail}
                  />
                ))}
              </div>
            </div>

            <div
              style={{
                borderRadius: 30,
                padding: 28,
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.96), rgba(248,247,253,0.92)), radial-gradient(ellipse 90% 46% at 100% 0%, rgba(167,139,250,0.18), transparent 66%)',
                color: colors.lightText,
                border: '1px solid rgba(231,229,239,0.9)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.95), 0 24px 60px rgba(32,17,66,0.1)',
                alignSelf: 'stretch',
                display: 'flex',
                flexDirection: 'column',
                gap: 20,
                justifyContent: 'space-between',
                opacity: sidePanelIn,
                transform: `translateY(${(1 - sidePanelIn) * 18}px) scale(${0.99 + sidePanelIn * 0.01})`,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  alignItems: 'center',
                  gap: 16,
                  opacity: progressIn,
                  transform: `translateY(${(1 - progressIn) * 8}px)`,
                }}
              >
                <div>
                  <div style={{fontSize: 15, fontWeight: 820, color: colors.lightMuted}}>Current progress</div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 999,
                      background: 'rgba(124,58,237,0.1)',
                      marginTop: 10,
                      overflow: 'hidden',
                      border: '1px solid rgba(124,58,237,0.08)',
                    }}
                  >
                    <div
                      style={{
                        width: `${overallProgress * 100}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: 'linear-gradient(90deg, #6d28d9, #8b5cf6, #a78bfa)',
                        boxShadow: `0 0 ${12 + overallProgress * 22}px rgba(124,58,237,${0.18 + overallProgress * 0.18})`,
                      }}
                    />
                  </div>
                </div>
                <div style={{fontSize: 15, fontWeight: 850, color: colors.primary}}>{completedCount}/4</div>
              </div>

              <div
                style={{
                  borderRadius: 26,
                  padding: 12,
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(248,246,255,0.96))',
                  border: '1px solid rgba(124,58,237,0.12)',
                  boxShadow: '0 16px 42px rgba(32,17,66,0.08), inset 0 1px 0 rgba(255,255,255,0.9)',
                  opacity: playerIn,
                  transform: `translateY(${(1 - playerIn) * 12}px) scale(${0.99 + playerIn * 0.01})`,
                }}
              >
                <div
                  style={{
                    height: 320,
                    borderRadius: 20,
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'grid',
                    placeItems: 'center',
                    background:
                      'radial-gradient(circle at 74% 18%, rgba(255,255,255,0.76), transparent 22%), linear-gradient(135deg, rgba(124,58,237,0.18), rgba(167,139,250,0.1) 44%, rgba(248,247,255,0.88))',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 18,
                      borderRadius: 18,
                      border: '1px solid rgba(255,255,255,0.54)',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: 24,
                      top: 22,
                      fontSize: 12,
                      fontWeight: 840,
                      color: colors.primary,
                      letterSpacing: 0,
                    }}
                  >
                    Short lesson
                  </div>
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: '50%',
                      display: 'grid',
                      placeItems: 'center',
                      background: 'linear-gradient(145deg, #8b5cf6, #6d28d9)',
                      color: '#ffffff',
                      boxShadow: `0 18px 34px rgba(124,58,237,${0.24 + lessonScrub * 0.16})`,
                      transform: `scale(${1 + smoothBump(frame, F2_MODULE_WAVE_START - 8, F2_MODULE_WAVE_START + 10, F2_MODULE_WAVE_START + 22, F2_MODULE_WAVE_START + 44) * 0.05})`,
                    }}
                  >
                    <Play size={30} fill="#ffffff" strokeWidth={2.2} style={{marginLeft: 4}} />
                  </div>
                </div>

              </div>

              <div
                style={{
                  borderRadius: 26,
                  background: 'rgba(255,255,255,0.76)',
                  border: '1px solid rgba(231,229,239,0.95)',
                  padding: '22px',
                  boxShadow: '0 16px 36px rgba(32,17,66,0.06), inset 0 1px 0 rgba(255,255,255,0.9)',
                  opacity: quizCardIn * (0.72 + quizIn * 0.28),
                  transform: `translateY(${(1 - quizCardIn) * 14 + (1 - quizIn) * 10}px)`,
                }}
              >
                <div style={{fontSize: 13, color: colors.primary, fontWeight: 840}}>Quick check</div>
                <div style={{fontSize: 22, fontWeight: 830, lineHeight: 1.14, marginTop: 10, color: colors.lightText}}>
                  Unexpected MFA request?
                </div>
                {[
                  'Deny and reset password.',
                  'Approve to stop alerts.',
                  'Ignore it as a glitch.',
                  'Approve to see source.',
                ].map((answer, answerIndex) => {
                  const selected = answerIndex === 0 && quizIn > 0.42;
                  return (
                    <div
                      key={answer}
                      style={{
                        height: 44,
                        borderRadius: 14,
                        marginTop: answerIndex === 0 ? 18 : 8,
                        padding: '0 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        background: selected ? 'rgba(124,58,237,0.09)' : 'rgba(248,247,253,0.74)',
                        border: `1px solid ${selected ? 'rgba(124,58,237,0.22)' : 'rgba(231,229,239,0.9)'}`,
                        color: selected ? colors.primary : '#625b6f',
                        fontSize: 15,
                        fontWeight: selected ? 830 : 790,
                        transform: `translateX(${selected ? quizIn * 2 : 0}px)`,
                      }}
                    >
                      <span
                        style={{
                          width: 13,
                          height: 13,
                          borderRadius: '50%',
                          border: `2px solid ${selected ? colors.primary : '#d9d4e7'}`,
                          background: selected ? colors.primary : 'transparent',
                          boxShadow: selected ? '0 0 14px rgba(124,58,237,0.26)' : 'none',
                        }}
                      />
                      {answer}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: -160,
            top: -120,
            width: 280,
            height: 1040,
            opacity: smoothBump(frame, F2_COURSE_OPEN_START + 10, F2_COURSE_OPEN_START + 28, F2_COURSE_OPEN_START + 46, F2_COURSE_OPEN_START + 72),
            background:
              'linear-gradient(105deg, transparent, rgba(255,255,255,0.5) 48%, rgba(167,139,250,0.22) 55%, transparent)',
            transform: `translateX(${mix(0, 1550, smootherStep01((frame - (F2_COURSE_OPEN_START + 10)) / 58))}px) rotate(12deg)`,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: certificateWash * 0.72,
            background:
              'linear-gradient(108deg, transparent 16%, rgba(255,255,255,0.18) 31%, rgba(255,255,255,0.76) 45%, rgba(226,213,255,0.22) 56%, transparent 74%)',
            transform: `translateX(${mix(-width * 0.82, width * 0.82, smootherStep01((frame - (F2_CERTIFICATE_MORPH_START + 4)) / 48))}px) rotate(3deg)`,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: certificateDetailOpacity,
            filter:
              certificateSlabBlurPx > 0.02 ? `blur(${certificateSlabBlurPx}px)` : undefined,
          }}
        >
          <CertificateSlabContent frame={frame} fps={fps} progress={certificateMorph} />
        </div>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: dockRowIn,
            transform: `scale(${0.985 + dockRowIn * 0.015})`,
          }}
        >
          <CertificateRow progress={dockProgress} compact />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const getResolutionDashboardTransform = (frame: number) => {
  const flatten = smootherStep01(
    (flattenTimelineEvalFrame(frame) - F2_RESOLUTION_FLATTEN_START) /
      (F2_RESOLUTION_FLATTEN_END - F2_RESOLUTION_FLATTEN_START),
  );
  const breathe = smoothBump(
    frame,
    F2_RESOLUTION_DOCK_START + 10,
    F2_RESOLUTION_DOCK_START + 36,
    F2_RESOLUTION_DOCK_START + 62,
    F2_RESOLUTION_DOCK_START + 92,
  );

  return {
    flatten,
    transform: [
      `translate3d(${mix(34, 0, flatten)}px, ${mix(20, 0, flatten) - breathe * 5}px, 0)`,
      `rotateX(${mix(11.6, 0, flatten)}deg)`,
      `rotateY(${mix(9.4, 0, flatten)}deg)`,
      `rotateZ(${mix(-1.45, 0, flatten)}deg)`,
      `scale(${mix(0.948, 0.972, flatten) + breathe * 0.006})`,
    ].join(' '),
  };
};

const ResolutionCardShell = ({
  style,
  children,
  accent = colors.primary,
  opacity = 1,
}: {
  style: CSSProperties;
  children: ReactNode;
  accent?: string;
  opacity?: number;
}) => (
  <div
    style={{
      position: 'absolute',
      borderRadius: 22,
      color: colors.lightText,
      overflow: 'visible',
      opacity,
      filter:
        'drop-shadow(-10px 38px 52px rgba(0,0,0,0.3)) drop-shadow(-4px 16px 26px rgba(65,48,110,0.11))',
      ...style,
    }}
  >
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: 22,
        borderTop: `4px solid ${accent}`,
        background: [
          'linear-gradient(152deg, rgba(255,255,255,1) 0%, rgba(253,252,255,1) 38%, rgba(248,246,253,1) 100%)',
          'radial-gradient(ellipse 85% 65% at 14% 10%, rgba(255,255,255,0.98), rgba(255,255,255,0) 58%)',
          'radial-gradient(ellipse 70% 55% at 92% 88%, rgba(124,58,237,0.045), rgba(124,58,237,0) 52%)',
        ].join(', '),
        boxShadow: [
          cardShadow,
          'inset 0 0 0 1px rgba(231,228,239,0.95)',
          '0 0 7px rgba(124,58,237,0.14)',
          'inset 0 -16px 30px rgba(112,87,157,0.05)',
        ].join(', '),
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 22,
          pointerEvents: 'none',
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 34%, rgba(255,255,255,0) 100%), radial-gradient(circle at 0% 100%, rgba(124,58,237,0.06), rgba(124,58,237,0) 38%)',
        }}
      />
      {children}
    </div>
  </div>
);

const ResolutionCertificatesCard = ({frame}: {frame: number}) => {
  const dock = smootherStep01(
    (frame - F2_RESOLUTION_DOCK_START) /
      (F2_RESOLUTION_DOCK_END - F2_RESOLUTION_DOCK_START),
  );
  const settle = smoothBump(
    frame,
    F2_RESOLUTION_DOCK_END - 12,
    F2_RESOLUTION_DOCK_END + 4,
    F2_RESOLUTION_DOCK_END + 14,
    F2_RESOLUTION_DOCK_END + 36,
  );

  return (
    <ResolutionCardShell
      style={{
        left: 48,
        top: 92,
        width: 690,
        height: 286 + settle * 5,
      }}
    >
      <div style={{padding: '32px 32px 26px'}}>
        <IslandHeader
          icon={<Award size={24} strokeWidth={2.4} />}
          title="Your Certificates"
          subtitle={`${smoothCount(frame, F2_RESOLUTION_DOCK_START + 18, F2_RESOLUTION_DOCK_END - 6, 1, 2)} earned certificates`}
        />
        <div style={{display: 'grid', gap: 12, marginTop: 24}}>
          <div
            style={{
              height: 62,
              borderRadius: 16,
              border: '1px solid rgba(231,229,239,0.95)',
              background: 'linear-gradient(180deg, #ffffff, #fcfbfe)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 22px',
              boxShadow:
                '0 1px 0 rgba(255,255,255,0.88) inset, 0 12px 26px rgba(15,23,42,0.042), 0 4px 10px rgba(15,23,42,0.035)',
            }}
          >
            <span style={{fontSize: 14, fontWeight: 720}}>Phishing Awareness Essentials</span>
            <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 760,
                  color: colors.primary,
                  padding: '8px 12px',
                  borderRadius: 999,
                  background: 'rgba(124,58,237,0.08)',
                  border: '1px solid rgba(124,58,237,0.16)',
                }}
              >
                Until 28/03/2027
              </span>
              <ExternalLink size={15} color="#a1a1aa" />
            </div>
          </div>
          <div
            style={{
              opacity: smootherStep01((dock - 0.42) / 0.58),
              transform: `translateY(${(1 - smootherStep01((dock - 0.42) / 0.58)) * -8 + settle * 2}px)`,
            }}
          >
            <CertificateRow progress={dock} />
          </div>
        </div>
      </div>
    </ResolutionCardShell>
  );
};

const ResolutionCampaignCard = () => {
  const rows = [
    {name: 'Payroll Review Notice', date: 'Jan 12, 2026', status: 'Reported', color: colors.primary},
    {name: 'VPN Reset Required', date: 'Feb 18, 2026', status: 'Ignored', color: colors.amber},
    {name: 'Unusual Sign-in Attempt', date: 'Apr 8, 2026', status: 'Phished', color: colors.red},
  ];

  return (
    <ResolutionCardShell style={{left: 845, top: 84, width: 680, height: 284}}>
      <div style={{padding: '27px 30px 20px'}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <IslandHeader icon={<BarChart3 size={24} strokeWidth={2.4} />} title="Recent Campaigns" subtitle="3 phishing simulations" />
          <div style={{display: 'flex', gap: 10}}>
            <span style={{fontSize: 12, fontWeight: 730, color: colors.red, padding: '7px 12px', borderRadius: 999, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.18)'}}>1 phished</span>
            <span style={{fontSize: 12, fontWeight: 730, color: colors.primary, padding: '7px 12px', borderRadius: 999, background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.18)'}}>1 reported</span>
          </div>
        </div>
        <div style={{display: 'grid', gap: 9, marginTop: 17}}>
          {rows.map((row) => (
            <div
              key={row.name}
              style={{
                height: 50,
                borderRadius: 15,
                border: '1px solid rgba(231,229,239,0.95)',
                background: 'linear-gradient(180deg, #ffffff, #fcfbfe)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 18px',
                boxShadow:
                  '0 1px 0 rgba(255,255,255,0.9) inset, 0 8px 20px rgba(15,23,42,0.036), 0 2px 6px rgba(15,23,42,0.03)',
              }}
            >
              <div>
                <div style={{fontSize: 14, fontWeight: 760}}>{row.name}</div>
                <div style={{fontSize: 11, color: colors.lightMuted, marginTop: 4}}>{row.date}</div>
              </div>
              <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                <span style={{width: 6, height: 6, borderRadius: 999, background: row.color}} />
                <span style={{fontSize: 12, fontWeight: 730, color: row.color}}>{row.status}</span>
                <ChevronRight size={14} color="#b8b5c2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </ResolutionCardShell>
  );
};

const ResolutionAssignedTrainingCard = () => (
  <ResolutionCardShell
    style={{left: 1096, top: 420, width: 430, height: 204}}
    accent="rgba(167,139,250,0.74)"
    opacity={0.78}
  >
    <div style={{padding: '25px 28px 22px'}}>
      <div style={{fontSize: 21, fontWeight: 790}}>Assigned Training</div>
      <div
        style={{
          marginTop: 18,
          minHeight: 62,
          borderRadius: 16,
          border: '1px solid rgba(231,229,239,0.95)',
          background: 'linear-gradient(180deg, #ffffff 0%, #fcfbfe 100%)',
          padding: '0 16px',
          display: 'grid',
          gridTemplateColumns: '38px 1fr auto',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 13,
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(135deg, rgba(52,211,153,0.18), rgba(124,58,237,0.08))',
            color: colors.green,
            border: '1px solid rgba(52,211,153,0.18)',
          }}
        >
          <CheckCircle2 size={22} strokeWidth={2.7} />
        </div>
        <div>
          <div style={{fontSize: 17, fontWeight: 810, lineHeight: 1.18, color: colors.lightText}}>
            Credential Theft Defense
          </div>
          <div style={{fontSize: 12, color: colors.green, marginTop: 5, fontWeight: 720}}>
            Completed
          </div>
        </div>
        <span style={{fontSize: 11, color: colors.lightMuted, fontWeight: 740, whiteSpace: 'nowrap'}}>
          8 min
        </span>
      </div>
    </div>
  </ResolutionCardShell>
);

const ResolutionWeekCard = () => (
  <ResolutionCardShell style={{left: 1096, top: 690, width: 430, height: 206}} opacity={0.9}>
    <div style={{padding: '27px 30px'}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        <div style={{fontSize: 17, fontWeight: 780}}>This Week</div>
        <span style={{fontSize: 12, color: colors.primary, fontWeight: 760, padding: '6px 12px', borderRadius: 999, background: 'rgba(124,58,237,0.09)', border: '1px solid rgba(124,58,237,0.18)'}}>Active</span>
      </div>
      <div
        style={{
          marginTop: 19,
          borderRadius: 18,
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.45), rgba(124,58,237,0.06)), linear-gradient(180deg, rgba(124,58,237,0.09), rgba(124,58,237,0.04))',
          border: '1px solid rgba(124,58,237,0.16)',
          height: 112,
          display: 'grid',
          gridTemplateColumns: '1fr 1px 1fr',
          alignItems: 'center',
        }}
      >
        <div style={{textAlign: 'center'}}>
          <Clock size={18} color="#9b96a6" />
          <div style={{fontSize: 54, fontWeight: 820, color: '#70717d', lineHeight: 1, marginTop: 3}}>7</div>
          <div style={{fontSize: 11, color: '#9b96a6', fontWeight: 730}}>hours</div>
        </div>
        <div style={{height: 70, background: 'rgba(124,58,237,0.14)'}} />
        <div style={{textAlign: 'center'}}>
          <BookOpen size={18} color="#9b96a6" />
          <div style={{fontSize: 54, fontWeight: 820, color: '#70717d', lineHeight: 1, marginTop: 3}}>4</div>
          <div style={{fontSize: 11, color: '#9b96a6', fontWeight: 730}}>modules</div>
        </div>
      </div>
    </div>
  </ResolutionCardShell>
);

const ResolutionRiskGraphCard = ({frame}: {frame: number}) => {
  const drop = smootherStep01(
    (frame - F2_RESOLUTION_RISK_DROP_START) /
      (F2_RESOLUTION_RISK_DROP_END - F2_RESOLUTION_RISK_DROP_START),
  );
  const pulse = smoothBump(
    frame,
    F2_RESOLUTION_RISK_DROP_START + 24,
    F2_RESOLUTION_RISK_DROP_START + 48,
    F2_RESOLUTION_RISK_DROP_START + 70,
    F2_RESOLUTION_RISK_DROP_START + 104,
  );
  const endY = mix(80, 166, drop);
  const controlY = mix(108, 148, drop);
  const path = `M 70 400 C 160 408 250 374 355 360 C 460 346 490 386 600 310 C 710 234 770 268 910 196 C 1050 124 1146 ${controlY} 1210 ${endY}`;
  const areaPath = `${path} L 1210 440 L 70 440 Z`;
  const value = smoothCount(frame, F2_RESOLUTION_RISK_DROP_START, F2_RESOLUTION_RISK_DROP_END, 58, 42);
  const delta = smoothCount(frame, F2_RESOLUTION_RISK_DROP_START + 8, F2_RESOLUTION_RISK_DROP_END - 8, 0, 16);

  return (
    <ResolutionCardShell style={{left: 48, top: 398, width: 1020, height: 562}}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column'}}>
        <div style={{padding: '24px 52px 0', flexShrink: 0, overflow: 'hidden'}}>
          <div style={{fontSize: 31, fontWeight: 800, color: colors.lightText, marginBottom: 16}}>Risk Trend</div>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <div>
              <div style={{display: 'flex', alignItems: 'flex-start', gap: 8}}>
                <span style={{fontSize: 58, fontWeight: 800, color: colors.lightText, letterSpacing: -2, lineHeight: 0.88}}>
                  {value}
                </span>
                <span
                  style={{
                    opacity: drop,
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 5,
                    marginTop: 1,
                    transform: `translateY(${(1 - drop) * -6}px)`,
                  }}
                >
                  <span style={{fontSize: 22, fontWeight: 700, color: colors.green, letterSpacing: -0.4, lineHeight: 1}}>
                    -{delta}
                  </span>
                </span>
              </div>
              <div style={{fontSize: 12, fontWeight: 750, color: '#9b97a6', letterSpacing: 1.7, textTransform: 'uppercase', marginTop: 4}}>
                Risk Score
              </div>
            </div>
            <div style={{display: 'flex', gap: 0, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(124,58,237,0.12)', background: '#ffffff'}}>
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
                      color: isActive ? '#ffffff' : '#9b97a6',
                      background: isActive ? colors.primary : 'transparent',
                      borderRight: label !== 'Week' ? '1px solid rgba(124,58,237,0.09)' : 'none',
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
              <linearGradient id="f2-resolution-risk-stroke" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor={colors.primarySoft} />
                <stop offset="0.68" stopColor={colors.primary} />
                <stop offset="1" stopColor={drop > 0.5 ? colors.green : colors.amber} />
              </linearGradient>
              <linearGradient id="f2-resolution-risk-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="rgba(124,58,237,0.17)" />
                <stop offset="1" stopColor="rgba(52,211,153,0.025)" />
              </linearGradient>
              <filter id="f2-resolution-green-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <g opacity={0.82}>
              {riskGridY.map((g) => (
                <line key={g.y} x1="50" x2="1230" y1={g.y} y2={g.y} stroke="#e8e5ef" strokeWidth="1" />
              ))}
              <line x1="50" x2="1230" y1="440" y2="440" stroke="#ded9ea" strokeWidth="1" />
            </g>
            <g opacity={0.72}>
              {riskGridY.map((g) => (
                <text key={g.label} x="38" y={g.y + 5} fill="#8b8797" fontSize="12" fontWeight="700" textAnchor="end">
                  {g.label}
                </text>
              ))}
            </g>
            <g opacity={0.76}>
              {riskMonths.map((m) => (
                <text key={m.label} x={m.x} y="455" fill="#8b8797" fontSize="12" fontWeight="800" textAnchor="middle" letterSpacing="1">
                  {m.label}
                </text>
              ))}
            </g>
            <path d={areaPath} fill="url(#f2-resolution-risk-area)" opacity={0.9} />
            <path
              d={path}
              stroke="rgba(124,58,237,0.16)"
              strokeWidth="22"
              fill="none"
              strokeLinecap="round"
              opacity={0.36}
            />
            <path
              d={path}
              stroke="url(#f2-resolution-risk-stroke)"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              filter={drop > 0.35 ? 'url(#f2-resolution-green-glow)' : undefined}
            />
            {riskMonths.map((m) => {
              const y = m.label === 'SEP' ? endY : riskDotY[m.label] ?? 300;
              const isEnd = m.label === 'SEP';
              return (
                <circle
                  key={m.label}
                  cx={m.x}
                  cy={y}
                  r={isEnd ? 4.8 + pulse * 2 : 3.5}
                  fill={isEnd ? mixColor(colors.amber, colors.green, drop) : colors.primary}
                  opacity={1}
                />
              );
            })}
            <g opacity={drop}>
              <circle
                cx={riskEndPoint.x}
                cy={endY}
                r={10 + pulse * 16}
                fill="none"
                stroke={colors.green}
                strokeWidth="2"
                opacity={0.34 * (1 - pulse * 0.45)}
              />
              <circle cx={riskEndPoint.x} cy={endY} r="10" fill="none" stroke={colors.green} strokeWidth="2" opacity="0.45" />
            </g>
          </svg>
        </div>
      </div>
    </ResolutionCardShell>
  );
};

const hexToRgb = (hex: string) => {
  const normalized = hex.replace('#', '');
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
};

const mixColor = (from: string, to: string, progress: number) => {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const t = clamp01(progress);
  return `rgb(${Math.round(mix(a.r, b.r, t))}, ${Math.round(mix(a.g, b.g, t))}, ${Math.round(mix(a.b, b.b, t))})`;
};

const DockingCertificate = ({frame, fps}: {frame: number; fps: number}) => {
  const dock = smootherStep01(
    (frame - F2_RESOLUTION_DOCK_START) /
      (F2_RESOLUTION_DOCK_END - F2_RESOLUTION_DOCK_START),
  );
  const rowIn = smootherStep01((dock - 0.58) / 0.42);
  const press = smoothBump(
    frame,
    F2_RESOLUTION_DOCK_END - 14,
    F2_RESOLUTION_DOCK_END + 2,
    F2_RESOLUTION_DOCK_END + 10,
    F2_RESOLUTION_DOCK_END + 34,
  );
  const source = {left: 300, top: 158, width: 1000, height: 610};
  const target = {left: 80, top: 226, width: 626, height: 64};
  const left = mix(source.left, target.left, dock);
  const top = mix(source.top, target.top, dock) - press * 3;
  const width = mix(source.width, target.width, dock);
  const height = mix(source.height, target.height, dock);
  const radius = mix(34, 16, dock);
  const detailOpacity = 1 - smootherStep01((dock - 0.2) / 0.48);
  const handoffOpacity = 1 - smootherStep01((frame - (F2_RESOLUTION_DOCK_END + 8)) / 28);

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        borderRadius: radius,
        overflow: 'hidden',
        opacity: handoffOpacity,
        background:
          'linear-gradient(160deg, rgba(255,255,255,1) 0%, rgba(252,251,255,0.98) 48%, rgba(243,240,250,0.98) 100%)',
        border: '1px solid rgba(255,255,255,0.72)',
        boxShadow: [
          `0 ${mix(54, 12, dock)}px ${mix(110, 30, dock)}px rgba(0,0,0,${mix(0.42, 0.16, dock)})`,
          `0 0 ${mix(86, 22, dock)}px rgba(124,58,237,${mix(0.22, 0.12, dock)})`,
          'inset 0 1px 0 rgba(255,255,255,1)',
        ].join(', '),
        transform: [
          `perspective(1600px) rotateX(${mix(0.8, 0, dock)}deg) rotateY(${mix(-1.2, 0, dock)}deg)`,
          `scale(${1 + press * 0.012})`,
        ].join(' '),
        transformOrigin: '50% 50%',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: detailOpacity,
          filter: `blur(${dock * 2.5}px)`,
          transform: `scale(${1 - dock * 0.018})`,
        }}
      >
        <CertificateSlabContent frame={frame} fps={fps} progress={1} />
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: rowIn,
          transform: `scale(${0.985 + rowIn * 0.015})`,
        }}
      >
        <CertificateRow progress={dock} compact />
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: smoothBump(
            frame,
            F2_RESOLUTION_DOCK_START + 18,
            F2_RESOLUTION_DOCK_START + 42,
            F2_RESOLUTION_DOCK_START + 62,
            F2_RESOLUTION_DOCK_END,
          ) * 0.72,
          background:
            'linear-gradient(108deg, transparent 16%, rgba(255,255,255,0.2) 31%, rgba(255,255,255,0.76) 45%, rgba(226,213,255,0.22) 56%, transparent 74%)',
          transform: `translateX(${mix(-width * 0.7, width * 0.78, smootherStep01((frame - (F2_RESOLUTION_DOCK_START + 14)) / 58))}px) rotate(3deg)`,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};

const ResolutionDashboardLayer = ({frame, fps}: {frame: number; fps: number}) => {
  const appear = fade(frame, F2_RESOLUTION_START, F2_RESOLUTION_START + 18);
  if (appear <= 0) {
    return null;
  }

  const dashboard = getResolutionDashboardTransform(frame);
  const dock = smootherStep01(
    (frame - F2_RESOLUTION_DOCK_START) /
      (F2_RESOLUTION_DOCK_END - F2_RESOLUTION_DOCK_START),
  );
  const backdropResolve = smootherStep01((frame - F2_RESOLUTION_DOCK_START) / 70);

  return (
    <AbsoluteFill style={{zIndex: 58, pointerEvents: 'none', opacity: appear}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 48% 64%, rgba(167,139,250,0.16), transparent 34%), radial-gradient(circle at 88% 25%, rgba(124,58,237,0.14), transparent 28%), #07060b',
          opacity: mix(0.2, 0.96, backdropResolve),
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `perspective(1900px) ${dashboard.transform}`,
          transformOrigin: '42% 58%',
          transformStyle: 'preserve-3d',
        }}
      >
        <ResolutionCertificatesCard frame={frame} />
        <ResolutionCampaignCard />
        <ResolutionRiskGraphCard frame={frame} />
        <ResolutionAssignedTrainingCard />
        <ResolutionWeekCard />
      </div>
      <DockingCertificate frame={frame} fps={fps} />
      <div
        style={{
          position: 'absolute',
          left: 42,
          top: 84,
          width: 704,
          height: 306,
          borderRadius: 30,
          opacity: smoothBump(
            frame,
            F2_RESOLUTION_DOCK_END - 18,
            F2_RESOLUTION_DOCK_END + 4,
            F2_RESOLUTION_DOCK_END + 22,
            F2_RESOLUTION_DOCK_END + 52,
          ) * (0.22 + dock * 0.18),
          border: '2px solid rgba(52,211,153,0.36)',
          boxShadow: '0 0 52px rgba(52,211,153,0.18), inset 0 0 24px rgba(52,211,153,0.08)',
        }}
      />
    </AbsoluteFill>
  );
};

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
      <DashboardReveal frame={frame} fps={fps} />
      <RiskGraphHero frame={frame} fps={fps} focusProgress={getCardFocusProgress(frame)} />

      {/* ── Section 2: Notification Beat (~2.9s–5s) ── */}
      <NotificationBeat frame={frame} fps={fps} />

      {/* ── Section 3: Dashboard Reveal ── */}
      {/* Implemented above so the graph can fall over the target surface */}

      {/* ── Section 4: Card Focus + Cursor ── */}
      <CardFocusLayer frame={frame} />

      {/* ── Section 5: Course Overview + Module Wave ── */}
      <CourseOverviewLayer frame={frame} fps={fps} />

      {/* ── Section 6: Certificate Stamp ── */}
      {/* TODO */}

      {/* ── Section 7: Risk Reduction + Resolution ── */}
      {/* TODO */}
    </AbsoluteFill>
  );
};

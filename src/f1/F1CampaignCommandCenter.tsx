import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  Calendar,
  CalendarRange,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  Clock,
  Globe,
  Lock,
  Mail,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import type {CSSProperties, ReactNode} from 'react';

const colors = {
  bg: '#0c0a0f',
  panel: '#18151c',
  panelDeep: '#100d16',
  surface: '#131019',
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
  blue: '#60a5fa',
};

const fleetCampaigns = [
  {
    name: 'Shared Document Review',
    description: 'File-share permission notification',
    target: 'Engineering',
    status: 'Completed',
    duration: '27/03/2026 - 29/03/2026',
    sent: 806,
    opened: 514,
    clicked: 34,
    accent: colors.blue,
  },
  {
    name: 'Unusual Sign-in Attempt',
    description: 'Account security lure for high-risk groups',
    target: 'Finance Department',
    status: 'Running',
    duration: '04/04/2026 - 06/04/2026',
    sent: 642,
    opened: 391,
    clicked: 47,
    accent: colors.green,
  },
  {
    name: 'Payroll Update Notice',
    description: 'Quarterly HR payroll message',
    target: 'All Employees',
    status: 'Scheduled',
    duration: '08/04/2026 - 10/04/2026',
    sent: 0,
    opened: 0,
    clicked: 0,
    accent: colors.amber,
  },
  {
    name: 'Password Expiry Reminder',
    description: 'Credential reset social-engineering test',
    target: 'IT Staff',
    status: 'Running',
    duration: '01/04/2026 - 03/04/2026',
    sent: 438,
    opened: 268,
    clicked: 18,
    accent: colors.green,
  },
] as const;

const sendingRows = [
  ['marta.silva@yourorg.com', 'Finance', 'Phished', '9:14 AM', '9:16 AM', '9:17 AM'],
  ['james.walker@yourorg.com', 'Finance', 'Clicked', '9:14 AM', '9:18 AM', '9:19 AM'],
  ['sofia.garcia@yourorg.com', 'Finance', 'Opened', '9:14 AM', '9:21 AM', '-'],
  ['rui.ferreira@yourorg.com', 'Finance', 'Sent', '9:15 AM', '-', '-'],
  ['emma.chen@yourorg.com', 'Operations', 'Opened', '9:15 AM', '9:23 AM', '-'],
  ['lucas.martinez@yourorg.com', 'Operations', 'Clicked', '9:16 AM', '9:25 AM', '9:26 AM'],
  ['amelia.brown@yourorg.com', 'Finance', 'Opened', '9:16 AM', '9:27 AM', '-'],
  ['noah.kim@yourorg.com', 'Operations', 'Sent', '9:17 AM', '-', '-'],
  ['ines.rocha@yourorg.com', 'Finance', 'Opened', '9:17 AM', '9:31 AM', '-'],
  ['isabella.rossi@yourorg.com', 'Operations', 'Clicked', '9:18 AM', '9:34 AM', '9:35 AM'],
  ['liam.johnson@yourorg.com', 'Finance', 'Sent', '9:18 AM', '-', '-'],
  ['camila.torres@yourorg.com', 'Operations', 'Opened', '9:19 AM', '9:39 AM', '-'],
] as const;

type Style = CSSProperties;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

const fade = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

const count = (frame: number, start: number, end: number, from: number, to: number) =>
  Math.round(
    interpolate(frame, [start, end], [from, to], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );

const percent = (frame: number, start: number, end: number, to: number) =>
  interpolate(frame, [start, end], [0, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

const ease = (value: number) => 1 - Math.pow(1 - clamp01(value), 3);

const smoothStep = (edge0: number, edge1: number, value: number) => {
  const x = clamp01((value - edge0) / (edge1 - edge0));
  return x * x * (3 - 2 * x);
};

const easeOutCubic = (value: number) => 1 - Math.pow(1 - clamp01(value), 3);

const easeInOutCubic = (value: number) => {
  const x = clamp01(value);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const smoothBump = (value: number, riseStart: number, riseEnd: number, fallStart: number, fallEnd: number) =>
  smoothStep(riseStart, riseEnd, value) * (1 - smoothStep(fallStart, fallEnd, value));

const quadraticPoint = (
  start: {x: number; y: number},
  control: {x: number; y: number},
  end: {x: number; y: number},
  progress: number,
) => {
  const t = clamp01(progress);
  const inverse = 1 - t;
  return {
    x: inverse * inverse * start.x + 2 * inverse * t * control.x + t * t * end.x,
    y: inverse * inverse * start.y + 2 * inverse * t * control.y + t * t * end.y,
  };
};

const cubicPoint = (
  start: {x: number; y: number},
  controlA: {x: number; y: number},
  controlB: {x: number; y: number},
  end: {x: number; y: number},
  progress: number,
) => {
  const t = clamp01(progress);
  const inverse = 1 - t;
  return {
    x:
      inverse * inverse * inverse * start.x +
      3 * inverse * inverse * t * controlA.x +
      3 * inverse * t * t * controlB.x +
      t * t * t * end.x,
    y:
      inverse * inverse * inverse * start.y +
      3 * inverse * inverse * t * controlA.y +
      3 * inverse * t * t * controlB.y +
      t * t * t * end.y,
  };
};

const smoothCount = (frame: number, start: number, end: number, from: number, to: number) => {
  const progress = ease((frame - start) / (end - start));
  return Math.round(from + (to - from) * progress);
};

const smoothPercent = (frame: number, start: number, end: number, to: number) => {
  const progress = ease((frame - start) / (end - start));
  return to * progress;
};

const syncedCount = (frame: number, starts: number[]) =>
  Math.round(
    starts.reduce((total, start) => total + ease((frame - start) / 12), 0),
  );

export const F1CampaignCommandCenter = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const globalIntro = spring({
    frame,
    fps,
    config: {damping: 18, stiffness: 76, mass: 0.86},
  });
  const detailIn = fade(frame, 276, 318);
  const fleetOut = fade(frame, 268, 318);

  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at 16% 12%, rgba(124,58,237,0.28), transparent 28%), radial-gradient(circle at 84% 74%, rgba(167,139,250,0.16), transparent 34%), #07060b',
        color: colors.text,
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
        overflow: 'hidden',
      }}
    >
      <AmbientGrid />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 2,
          transform: `translateY(${(1 - globalIntro) * 22}px) scale(${0.985 + globalIntro * 0.015})`,
          opacity: globalIntro,
        }}
      >
        <AppWindow>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `scale(${1 + fleetOut * 0.018}) translateY(${-fleetOut * 12}px)`,
              opacity: 1 - fleetOut,
              filter: `blur(${fleetOut * 5}px)`,
            }}
          >
            <CampaignFleetView frame={frame} fps={fps} />
          </div>

          <CameraTransition frame={frame} />

          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translateY(${(1 - detailIn) * 18}px) scale(${0.992 + detailIn * 0.008})`,
              opacity: detailIn,
              filter: `blur(${(1 - detailIn) * 3}px)`,
            }}
          >
            <CampaignDetailView frame={frame} fps={fps} />
          </div>
        </AppWindow>
      </div>
    </AbsoluteFill>
  );
};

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

const AppWindow = ({children}: {children: ReactNode}) => (
  <main
    style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      background: 'linear-gradient(180deg, #fbfbfd 0%, #f4f3f8 100%)',
    }}
  >
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(circle at 20% 0%, rgba(167,139,250,0.12), transparent 24%), radial-gradient(circle at 96% 22%, rgba(124,58,237,0.08), transparent 28%)',
        pointerEvents: 'none',
      }}
    />
    <div
      style={{
        position: 'absolute',
        inset: 0,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
        pointerEvents: 'none',
      }}
    />
    {children}
  </main>
);

const TopChrome = ({title, section}: {title: string; section: string}) => (
  <header
    style={{
      height: 92,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 72px',
      borderBottom: '1px solid rgba(167,139,250,0.12)',
      background: 'rgba(10,8,16,0.34)',
    }}
  >
    <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(124,58,237,0.95), rgba(167,139,250,0.75))',
          boxShadow: '0 0 34px rgba(124,58,237,0.34)',
        }}
      />
      <div>
        <div style={{fontSize: 13, color: 'rgba(237,237,237,0.42)'}}>{section}</div>
        <div style={{fontSize: 22, fontWeight: 700, letterSpacing: -0.4}}>{title}</div>
      </div>
    </div>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        color: 'rgba(237,237,237,0.58)',
        fontSize: 15,
        fontWeight: 650,
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: 999,
          background: colors.green,
          boxShadow: `0 0 18px ${colors.green}`,
        }}
      />
      Live campaign signals
    </div>
  </header>
);

const CampaignFleetView = ({frame, fps}: {frame: number; fps: number}) => {
  const statStart = 8;
  const selectedGlow = fade(frame, 214, 244);
  const rowStarts = fleetCampaigns.map((_, index) => 72 + index * 36);
  const newCampaignHover = smoothStep(rowStarts[0] - 10, rowStarts[0] - 2, frame) * (1 - smoothStep(178, 184, frame));
  const rowSentValues = fleetCampaigns.map((campaign, index) =>
    smoothCount(frame, rowStarts[index] + 8, rowStarts[index] + 48, 0, campaign.sent),
  );
  const rowClickedValues = fleetCampaigns.map((campaign, index) =>
    smoothCount(frame, rowStarts[index] + 38, rowStarts[index] + 74, 0, campaign.clicked),
  );
  const totalSentValue = rowSentValues.reduce((total, value) => total + value, 0);
  const totalClickedValue = rowClickedValues.reduce((total, value) => total + value, 0);
  const avgClickRateValue = totalSentValue > 0 ? (totalClickedValue / totalSentValue) * 100 : 0;
  const activeCountValue = syncedCount(
    frame,
    fleetCampaigns
      .map((campaign, index) => (campaign.status === 'Running' ? rowStarts[index] : null))
      .filter((value): value is number => value !== null),
  );
  const totalCampaignsValue = syncedCount(frame, rowStarts);
  const light = {
    bg: '#f7f7fb',
    surface: '#ffffff',
    surfaceSoft: '#f2f2f7',
    text: '#17151f',
    muted: '#73717d',
    border: '#e7e5ef',
    primary: colors.primary,
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'linear-gradient(180deg, #fbfbfd 0%, #f4f3f8 100%)',
        color: light.text,
      }}
    >
      <div style={{padding: '72px 58px 56px'}}>
        <div style={{display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between'}}>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 48,
                lineHeight: 0.94,
                letterSpacing: 0,
                fontWeight: 840,
                color: '#15131d',
                textShadow: '0 1px 0 rgba(255,255,255,0.75)',
              }}
            >
              Campaigns
            </h1>
            <p style={{margin: '15px 0 0', fontSize: 20, color: light.muted}}>
              Manage your phishing simulation campaigns
            </p>
          </div>
          <LightButton primary hover={newCampaignHover} icon={<Plus size={16} strokeWidth={2.5} />}>
            New Campaign
          </LightButton>
        </div>

        <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 42}}>
          <div
            style={{
              position: 'relative',
              width: 540,
              height: 56,
              borderRadius: 15,
              border: `1px solid ${light.border}`,
              background: light.surface,
              boxShadow: '0 1px 0 rgba(15,23,42,0.02)',
            }}
          >
            <Search
              size={17}
              strokeWidth={2}
              style={{
                position: 'absolute',
                left: 20,
                top: 18,
                color: light.muted,
                opacity: 0.72,
              }}
            />
            <span style={{position: 'absolute', left: 54, top: 18, fontSize: 16, color: '#9996a3'}}>
              Search campaigns...
            </span>
          </div>
          <LightButton iconRight={<ChevronDown size={15} strokeWidth={2.2} />}>All Status</LightButton>
          <LightButton icon={<CalendarRange size={15} strokeWidth={2.1} />}>Timeline</LightButton>
          <LightButton icon={<RefreshCw size={15} strokeWidth={2.1} />}>Refresh</LightButton>
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 22, marginTop: 36}}>
          <LightMetricCard
            frame={frame}
            start={statStart}
            label="Total Campaigns"
            value={totalCampaignsValue.toLocaleString()}
            color={light.text}
          />
          <LightMetricCard
            frame={frame}
            start={statStart + 4}
            label="Active"
            value={activeCountValue.toLocaleString()}
            color={colors.green}
          />
          <LightMetricCard
            frame={frame}
            start={statStart + 8}
            label="Total Sent"
            value={totalSentValue.toLocaleString()}
            color={colors.primarySoft}
          />
          <LightMetricCard
            frame={frame}
            start={statStart + 12}
            label="Avg Click Rate"
            value={`${avgClickRateValue.toFixed(1)}%`}
            color={colors.amber}
          />
        </div>

        <div
          style={{
            marginTop: 42,
            borderRadius: 18,
            border: `1px solid ${light.border}`,
            overflow: 'hidden',
            background: light.surface,
            boxShadow: '0 18px 42px rgba(27,23,43,0.06)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.28fr .55fr .88fr .46fr .56fr .56fr 42px',
              padding: '22px 26px',
              color: '#777482',
              fontSize: 14,
              fontWeight: 780,
              letterSpacing: 1.05,
              textTransform: 'uppercase',
              background: light.surfaceSoft,
              borderBottom: `1px solid ${light.border}`,
            }}
          >
            <span>Campaign</span>
            <span>Status</span>
            <span>Duration</span>
            <span>Sent</span>
            <span>Opened</span>
            <span>Clicked</span>
            <span />
          </div>
          {fleetCampaigns.map((campaign, index) => {
            const rowElapsed = frame - rowStarts[index];
            const appear = spring({
              frame: rowElapsed,
              fps,
              config: {damping: 20, stiffness: 134, mass: 0.74},
            });
            const rowOpacity = interpolate(appear, [0, 0.28, 0.82], [0, 0.9, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const entranceActive = rowElapsed < 32 ? 1 : 0;
            const landing = entranceActive
              ? spring({
                  frame: rowElapsed,
                  fps,
                  config: {damping: 17, stiffness: 170, mass: 0.62},
                })
              : 1;
            const material = entranceActive
              ? spring({
                  frame: rowElapsed - 5,
                  fps,
                  config: {damping: 8.8, stiffness: 220, mass: 0.42},
                })
              : 1;
            const impact = entranceActive * smoothBump(rowElapsed, 6, 10, 10, 18);
            const materialBase = clamp01(material);
            const materialOvershoot = entranceActive ? Math.max(0, material - 1) : 0;
            const rowLift = (1 - clamp01(landing)) * 30;
            const rowScaleX = 0.988 + materialBase * 0.012 + impact * 0.01 + materialOvershoot * 0.018;
            const rowScaleY = 0.976 + materialBase * 0.024 - impact * 0.018 + materialOvershoot * 0.006;
            const selected = campaign.name === 'Unusual Sign-in Attempt' ? selectedGlow : 0;
            const rowStart = rowStarts[index];
            const sentValue = smoothCount(frame, rowStart + 8, rowStart + 48, 0, campaign.sent);
            const openedValue = smoothCount(frame, rowStart + 22, rowStart + 62, 0, campaign.opened);
            const clickedValue = smoothCount(frame, rowStart + 38, rowStart + 74, 0, campaign.clicked);
            const openPercentValue =
              campaign.sent > 0
                ? smoothPercent(frame, rowStart + 22, rowStart + 62, (campaign.opened / campaign.sent) * 100)
                : 0;
            const clickPercentValue =
              campaign.sent > 0
                ? smoothPercent(frame, rowStart + 38, rowStart + 74, (campaign.clicked / campaign.sent) * 100)
                : 0;
            return (
              <div
                key={campaign.name}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.28fr .55fr .88fr .46fr .56fr .56fr 42px',
                  alignItems: 'center',
                  minHeight: 104,
                  padding: '0 26px',
                  borderTop: index === 0 ? undefined : `1px solid ${light.border}`,
                  background:
                    selected > 0
                      ? `rgba(246,242,255,${0.94 * selected})`
                      : 'transparent',
                  boxShadow:
                    selected > 0
                      ? `inset ${5 * selected}px 0 0 rgba(124,58,237,${0.88 * selected}), inset 0 ${selected}px 0 rgba(124,58,237,${0.24 * selected}), inset 0 -${selected}px 0 rgba(124,58,237,${0.24 * selected}), inset 0 0 0 ${selected}px rgba(124,58,237,${0.14 * selected}), 0 ${10 * selected}px ${24 * selected}px rgba(27,23,43,${0.055 * selected})`
                      : undefined,
                  opacity: rowOpacity,
                  transform: `translateY(${rowLift}px) scale(${rowScaleX}, ${rowScaleY})`,
                  transformOrigin: '50% 0%',
                }}
              >
                <div>
                  <div style={{fontSize: 17, fontWeight: 720, letterSpacing: -0.18, color: light.text}}>
                    {campaign.name}
                  </div>
                  <div style={{fontSize: 14, color: light.muted, marginTop: 6}}>
                    {campaign.description}
                  </div>
                </div>
                <LightStatusChip status={campaign.status} accent={campaign.accent} />
                <span style={{display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, color: light.muted}}>
                  <Calendar size={14} strokeWidth={2} style={{opacity: 0.62}} />
                  {campaign.duration}
                </span>
                <span style={{...lightNumberCellStyle, display: 'inline-flex', alignItems: 'center', gap: 8}}>
                  <Mail size={14} strokeWidth={2} style={{color: '#85818d'}} />
                  {sentValue.toLocaleString()}
                </span>
                <span style={{...lightNumberCellStyle, color: light.text}}>
                  {openedValue.toLocaleString()}
                  <span style={lightRateStyle}>
                    {' '}({openPercentValue.toFixed(0)}%)
                  </span>
                </span>
                <span
                  style={{
                    ...lightNumberCellStyle,
                    color: campaign.clicked > 0 ? colors.amber : light.text,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Globe size={14} strokeWidth={2} style={{color: colors.amber, opacity: 0.9}} />
                  {clickedValue.toLocaleString()}
                  <span style={lightRateStyle}>
                    {' '}({clickPercentValue.toFixed(0)}%)
                  </span>
                </span>
                <MoreVertical size={17} strokeWidth={2.2} style={{color: '#9895a2'}} />
              </div>
            );
          })}
        </div>
      </div>
      <CursorLayer frame={frame} rowStarts={rowStarts} />
    </div>
  );
};

const CameraTransition = ({frame}: {frame: number}) => {
  const active = fade(frame, 248, 282) * (1 - fade(frame, 304, 334));
  const sweep = smoothStep(248, 326, frame);
  const veil = smoothBump(frame, 250, 280, 294, 326);
  return (
    <>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: veil * 0.42,
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.52), rgba(248,247,252,0.34))',
          backdropFilter: `blur(${active * 0.9}px)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 420,
          height: 420,
          left: interpolate(sweep, [0, 1], [1040, 270]),
          top: interpolate(sweep, [0, 1], [150, 360]),
          borderRadius: 999,
          pointerEvents: 'none',
          opacity: active,
          background:
            'radial-gradient(circle, rgba(167,139,250,0.34) 0%, rgba(255,255,255,0.42) 28%, rgba(124,58,237,0.12) 54%, transparent 72%)',
          filter: 'blur(10px)',
          mixBlendMode: 'screen',
          transform: `translate(-50%, -50%) scale(${0.72 + sweep * 0.48})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: active * 0.32,
          background:
            'linear-gradient(110deg, transparent 16%, rgba(255,255,255,0.5) 38%, rgba(167,139,250,0.22) 50%, transparent 72%)',
          transform: `translateX(${interpolate(sweep, [0, 1], [-340, 360])}px)`,
          mixBlendMode: 'screen',
        }}
      />
    </>
  );
};

const CursorLayer = ({frame, rowStarts}: {frame: number; rowStarts: number[]}) => {
  const entryPoint = {x: -86, y: 734};
  const entryControlA = {x: 96, y: 910};
  const entryControlB = {x: 1168, y: 548};
  const buttonPoint = {x: 1414, y: 112};
  const detailControlA = {x: 1424, y: 306};
  const detailControlB = {x: 1112, y: 626};
  const campaignPoint = {x: 405, y: 686};
  const campaignMoveStart = 184;
  const campaignClickFrame = 244;
  const clickFrames = [...rowStarts, campaignClickFrame];
  const clickPulse = Math.max(
    ...clickFrames.map((clickFrame) => smoothBump(frame, clickFrame - 4, clickFrame + 1, clickFrame + 3, clickFrame + 15)),
  );
  const cursorPress = Math.max(
    ...clickFrames.map((clickFrame) => smoothBump(frame, clickFrame - 2, clickFrame, clickFrame + 1, clickFrame + 7)),
  );
  const firstArrival = rowStarts[0] - 6;
  const campaignArrival = campaignClickFrame - 10;
  const entryProgress = easeInOutCubic(frame / firstArrival);
  const detailProgress = easeOutCubic((frame - campaignMoveStart) / (campaignArrival - campaignMoveStart));
  const entryPosition = cubicPoint(entryPoint, entryControlA, entryControlB, buttonPoint, entryProgress);
  const detailPosition = cubicPoint(buttonPoint, detailControlA, detailControlB, campaignPoint, detailProgress);
  const x = frame < campaignMoveStart ? entryPosition.x : detailPosition.x;
  const y = frame < campaignMoveStart ? entryPosition.y : detailPosition.y;
  const opacity = fade(frame, 0, 12) * (1 - fade(frame, 270, 292));
  const pointerActive = (frame >= firstArrival && frame < campaignMoveStart) || frame >= campaignArrival;
  const pointerScale = pointerActive ? 1 : 0.94;
  const cursorScale = pointerActive ? 0.94 : 1;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity,
        zIndex: 40,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: 22 + clickPulse * 96,
          height: 22 + clickPulse * 96,
          borderRadius: 999,
          border: `3px solid rgba(124,58,237,${0.42 * (1 - clickPulse)})`,
          background: `radial-gradient(circle, rgba(167,139,250,${0.24 * (1 - clickPulse)}), rgba(124,58,237,${0.1 * (1 - clickPulse)}))`,
          transform: `translate(-50%, -50%) scale(${0.58 + clickPulse * 0.76})`,
          opacity: clickPulse > 0 ? 1 : 0,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          opacity: pointerActive ? 1 : 0,
          transform: `translate(-30px, -4px) scale(${pointerScale * (1 - cursorPress * 0.08)}) rotate(${cursorPress * -3}deg)`,
          transformOrigin: '30px 4px',
          filter: 'drop-shadow(0 13px 18px rgba(27,23,43,0.24))',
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
          filter: 'drop-shadow(0 10px 14px rgba(27,23,43,0.2))',
        }}
      >
        <ThemedArrowCursor />
      </div>
    </div>
  );
};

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
      d="M120.49255 0.02014669C114.53652 0.16107669 108.4371 1.1938167 102.86169 2.9498367 88.920321 7.3147667 76.623949 16.590906 68.469932 28.697156 61.035153 39.620176 57.057519 52.825016 57.144896 66.033036V228.6725c-3.323362-1.25305-6.714417-2.37106-10.13086-3.11719-2.224132-.49512-4.459027-.87622-6.757812-1.14258-3.738859-.42795-7.785629-.54147-11.667989-.27353-3.07141.20963-6.20096.6418-9.30284 1.31997-9.22383 1.98993-18.1108302 6.15094-25.6214202 11.95942-1.31231 1.00227-2.5877 2.06443-3.7524998 3.11394-10.829211 9.60268-18.225531 22.92699-20.805471 37.15673-.284 1.51283-.53542 3.28701-.71892 4.91878-.0458.49007-.13451 1.30984-.16815 1.82852-1.172329 14.18257 2.38977 28.71047 10.05287 40.70747 2.7947 4.27142 5.8775 8.34604 8.80186 12.52865 34.496461 48.41907 68.976829 96.8497 103.483337 145.26153 8.1467 11.10625 19.902929 19.50453 33.060219 23.5856 6.81443 2.13708 13.97875 3.07438 21.11361 2.91831 59.02575-.006 118.05163.0119 177.07729-.009 14.51149-.12792 28.88622-5.41391 40.08271-14.63431 11.16115-9.07648 19.14362-21.9419 22.3783-35.95517 9.1811-39.83218 18.37416-79.6621 27.53619-119.4985.99128-4.52067 1.56555-9.13486 1.61303-13.76483.0589-10.43131.009-20.86417.0254-31.29608-.0117-18.34887.0233-36.69813-.0175-55.04676-.1547-7.48001-1.57831-15.05998-4.2759-22.10649-.96957-2.55566-2.11735-5.06488-3.33316-7.34806-7.20322-13.62128-19.36304-24.5212-33.6749-30.22424-8.80271-3.53536-18.39638-5.10803-27.86652-4.47601-5.67258.37197-11.4553 1.55324-16.8829 3.45106-.97477.33913-1.93782.71032-2.90421 1.07237-3.37604-4.34132-7.22501-8.324-11.55078-11.72656-1.21485-.94652-2.63242-2.00118-3.98734-2.9026-9.06242-6.11494-19.70747-9.84351-30.60055-10.7517-.61337-.0377-1.34362-.10675-2.00176-.13265-10.85556-.59683-21.828 1.67517-31.59785 6.43148-7.61571-8.08437-17.27516-14.25791-27.88984-17.56592-9.34843-2.95523-19.36529-3.67404-29.05621-2.23236-.90194.40595-.60936-.54282-.64574-1.11852-.009-24.99525.0188-49.990744-.0141-74.985844-.18245-14.07334-5.04281-28.03253-13.65463-39.16654-8.06516-10.52429-19.38752-18.5309093-32.04811-22.5010493-.83023-.24915-1.93752-.58235-2.88295-.83073-5.88227-1.55304001-11.98524-2.24989001-18.06627-2.09896001zM122.15075 45.584596c6.10704-.0413 12.30452 2.75576 15.87453 7.79235 2.7931 3.82603 3.83322 8.66565 3.68993 13.34047.005 58.099934-.0107 116.200144.008 174.299894.0375 5.54217 3.54662 10.84399 8.60304 13.0936 2.43555 1.16811 5.17363 1.42956 7.84087 1.32721 3.2601-.0965 6.63423.36406 9.77359-.75447 5.37591-1.72127 9.46361-6.79341 9.99047-12.4164.18062-3.12222.0367-6.25614.0828-9.38304.0181-9.47085-.0363-18.94261.0273-28.41289.20009-5.11601 2.1969-10.26576 6.02269-13.75694 6.56609-6.13279 17.34199-6.79345 24.75465-1.80946 4.34748 2.85245 7.22119 7.65936 7.99655 12.76933.5587 3.41843.24475 6.89676.32767 10.34317.013 9.81137-.026 19.62344.0195 29.43437.20994 5.4573 3.7604 10.58878 8.77369 12.74175 2.42124 1.12237 5.12508 1.33975 7.75874 1.24458 3.29241-.0893 6.70785.36533 9.86496-.81864 5.45258-1.82651 9.52274-7.11877 9.84157-12.86743.0982-4.65368.0144-9.31228.0423-13.96784.0519-3.48835-.11604-6.98411.10937-10.46718.43505-5.14503 2.80972-10.2052 6.90536-13.43405 7.0579-5.7255 18.07145-5.72661 25.12451.008 4.04896 3.20551 6.41209 8.20392 6.8671 13.2981.24814 3.36878.0673 6.75313.12257 10.12843.0239 4.79651-.0483 9.59539.0368 14.39042.30376 5.57602 4.11243 10.74391 9.32799 12.7214 2.42872 1.02182 5.09568 1.06897 7.68714 1.00888 3.16021-.0614 6.4381.31616 9.45772-.85073 5.40624-1.85602 9.42924-7.12027 9.74686-12.83534.0358-2.90411.2589-5.84956 1.26355-8.60038 1.72447-5.12723 5.85916-9.32983 10.92522-11.20409 7.16899-2.78697 15.9884-1.2704 21.45434 4.2592 3.79023 3.7522 5.55892 9.16147 5.52677 14.42287-.005 28.26626.0165 56.53296-.0107 84.79901-.10073 3.32737-1.1905 6.50993-1.84638 9.74894-8.74005 37.88783-17.45366 75.78219-26.21022 113.66593-1.55804 6.48787-6.52126 12.10723-12.90275 14.17569-2.69717.96553-5.5884 1.04193-8.42083.97749-58.82889-.005-117.65792.0104-176.48671-.008-6.14475-.16524-12.01975-3.54601-15.42879-8.63184C90.140761 404.03955 53.569817 352.7352 17.029855 301.40962c-3.09735-4.39283-4.60068-10.01271-3.51853-15.33235 1.76362-9.24436 10.45191-16.73684 19.90736-16.84146 5.116859-.10314 10.082815 2.33032 13.45364 6.12251 2.111348 2.35632 3.762514 5.07625 5.649296 7.60817 7.919885 11.10165 15.809477 22.22552 23.748246 33.31333 2.678914 3.56458 7.077274 5.74523 11.542574 5.65191 5.76494-.005 11.48313-3.54798 13.659139-8.95602 1.10188-2.51192 1.18301-5.29406 1.11469-7.9916.004-79.86466-.009-159.72952.007-239.594064.00095-5.38674 1.95546-10.90692 5.97154-14.6063 3.62609-3.42199 8.63009-5.2058 13.58634-5.19925zM156.22693 288.01625c-4.52167.22978-8.47606 3.39558-10.39666 7.38657-1.42794 2.77962-1.8063 5.95403-1.68538 9.04194.008 31.62413-.0169 63.24862.0127 94.87252.13808 5.25539 2.9611 10.61301 7.78418 12.97631 2.05145 1.05704 4.39185 1.23337 6.65898 1.14453 2.82753-.0776 5.7891.34476 8.46199-.82402 4.89085-1.98516 7.97877-7.08146 8.43908-12.21766.1839-3.19672.0377-6.40501.0845-9.60637-.008-29.55746.017-59.11528-.0127-88.67252-.13878-5.25414-2.96053-10.61286-7.78415-12.97435-2.08315-1.07618-4.46224-1.2324-6.76289-1.14649-1.59977.0105-3.20032-.0225-4.79961.0195zM231.65466 288.01625c-4.52172.22943-8.47538 3.39651-10.39666 7.38657-1.40757 2.75168-1.80532 5.8887-1.68537 8.94585.008 31.62282-.0158 63.24602.0118 94.86861.10267 5.2992 2.94461 10.71706 7.81238 13.08998 2.04588 1.04409 4.37431 1.21965 6.63164 1.13086 2.82752-.0776 5.78909.34476 8.46198-.82402 4.89074-1.9853 7.97952-7.08121 8.43908-12.21766.1839-3.19672.0377-6.40501.0845-9.60637-.008-29.55746.017-59.11528-.0127-88.67252-.13768-5.25395-2.96073-10.61301-7.78414-12.97435-2.08315-1.07618-4.46224-1.2324-6.76289-1.14649-1.59977.0105-3.20032-.0225-4.79961.0195zM307.08434 288.01625c-4.5215.22919-8.47684 3.39509-10.39666 7.38657-1.42793 2.77962-1.80629 5.95403-1.68537 9.04194.008 31.62413-.0169 63.24862.0127 94.87252.13808 5.25539 2.9611 10.61301 7.78418 12.97631 2.05145 1.05704 4.39185 1.23337 6.65898 1.14453 2.83162-.0771 5.79756.34477 8.47353-.82837 4.88351-1.9895 7.96621-7.07904 8.42699-12.2112.18484-3.16397.0381-6.33976.085-9.50848-.008-29.59079.017-59.18195-.0127-88.77252-.13904-5.25413-2.96103-10.61228-7.78415-12.97435-2.05288-1.05602-4.39439-1.23498-6.66289-1.14649-1.63306.0106-3.26704-.0227-4.89961.0195z"
      fill="#7C3AED"
    />
    <path
      d="M121.49753 45.604638c-9.19942-.190117-17.44255 7.476407-19.04947 16.133569-.48997 81.478113-.0981 162.966933-1.28634 244.437633.17148 4.93352-.20284 10.78497-5.429017 13.08846-6.814637 4.30429-16.632454 1.9572-20.389805-5.30033C64.806495 300.64613 55.851404 286.0579 44.86855 273.12665c-8.39456-7.19845-21.39977-4.05983-27.605178 4.42769-6.168218 7.14875-5.196314 18.75123 1.207341 25.45668 36.236352 51.80983 72.592749 103.56639 109.984137 154.54571 5.53353 6.92132 14.82619 6.95574 22.8683 6.57301 58.18974.47453 116.38306.11202 174.57323.0957 8.82175-3.35284 14.47971-11.89462 15.48674-21.10454 9.01123-38.62176 18.20423-77.26325 26.68841-115.96891-.003-30.60552.004-61.21203-.003-91.81692-2.84071-7.77159-9.46442-14.57483-18.16576-14.75163-10.09517-1.37198-20.25828 6.91774-20.91271 17.14713-.0916 6.21188-2.44663 12.67262-8.31212 15.5937-6.49886 2.62703-14.53206 2.51866-20.9161-.40067-9.19582-5.95601-6.75842-18.45502-7.32536-27.7681.1334-7.97263-.073-17.79915-8.00689-22.22851-10.62065-7.81604-27.55306-1.68003-30.54395 11.22543-1.91146 10.52996 1.10484 21.67703-2.00842 31.97854-2.65622 6.94711-10.36605 10.14855-17.42217 8.79257-6.57835.70288-14.51285-2.46508-15.86873-9.56503-1.76218-15.63692.2391-31.62088-2.4006-47.13593-4.15785-12.43348-21.06016-16.38948-31.0312-8.53791-9.18796 6.82226-6.82738 19.33628-7.43158 29.2496-.76686 9.49018.81283 19.45089-1.74467 28.67713-5.037 8.85998-17.43812 8.77369-25.9448 5.83512-5.06737-2.3975-8.91581-7.73012-7.55774-13.5224C142.19181 179.60832 141.92149 119.29054 141.62948 58.976003 138.02831 51.06543 130.43183 45.224589 121.49753 45.604638zM161.05307 288.2314c8.4224-.46955 15.6526 7.76651 13.95545 16.03171.01 32.97511.0188 65.95023.0271 98.92534-2.3646 5.76562-7.5152 10.68296-14.14893 10.05059-6.14997.77876-12.52265-1.95959-14.95847-7.91554-2.74372-6.16464-.54156-13.67132-1.24679-20.3891.007-28.91866.0157-57.83731.0241-86.75598 2.68576-6.97194 8.84963-10.76454 16.3475-9.94702zM311.96816 288.2334c9.19144-.58592 15.65185 9.33502 14.31531 17.70397v95.73191c-2.26071 5.59032-6.25859 11.71781-13.1218 11.33578-6.80302 1.3432-14.63617-1.48052-16.76004-8.63129-2.06833-10.85768-.68584-22.21466-1.20114-33.2501.35761-24.41495-.57566-48.92372 1.05683-73.27939 1.61871-7.06262 8.91686-10.41135 15.71084-9.61088zM237.86371 288.65104c7.5988-.84653 13.34415 7.59737 12.38932 14.62214.39027 33.21373.59232 66.47138-.54253 99.666-.71095 6.80227-8.53565 11.2817-14.99099 10.32563-7.44309.67909-14.11835-5.06317-14.5496-12.52419-1.14439-32.5124-.57149-65.08939.0102-97.613-.57592-7.13566 4.5516-15.15583 12.41893-14.41717 1.75348-.0929 3.50965-.063 5.26468-.0594z"
      fill="#ffffff"
    />
  </svg>
);

const CampaignDetailView = ({frame, fps}: {frame: number; fps: number}) => {
  const local = frame - 270;
  const targetGroupsOpen = smoothBump(frame, 345, 360, 388, 405);
  const pageScroll = smoothStep(442, 500, frame);
  const scrollY = 432 * pageScroll;
  const chartProgress = fade(frame, 350, 462);
  const completion = fade(frame, 360, 462);
  const light = detailLight;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: '#ffffff',
        color: light.text,
      }}
    >
      <div
        style={{
          padding: '14px 44px 34px',
          transform: `translateY(${-scrollY}px)`,
          transition: 'none',
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 28}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 18, minWidth: 0}}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 999,
                border: `1px solid ${light.border}`,
                background: light.card,
                color: '#777482',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 6px 14px rgba(15,23,42,0.035)',
              }}
            >
              <ChevronLeft size={24} strokeWidth={2.2} />
            </div>
            <div style={{minWidth: 0}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
                <h1 style={detailTitleStyle}>Unusual Sign-in Attempt</h1>
                <DetailStatusBadge />
              </div>
            </div>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <LightDetailButton icon={<RefreshCw size={16} />}>Refresh</LightDetailButton>
            <LightDetailButton muted icon={<Pencil size={16} />}>
              Edit campaign
            </LightDetailButton>
          </div>
        </div>

        <SectionRule title="Details" />

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14}}>
          <LightDetailInfo label="Start" value="04/04/2026, 09:14" frame={local} delay={0} />
          <LightDetailInfo label="End" value="06/04/2026, 18:00" frame={local} delay={8} />
          <LightDetailInfo label="Send interval" value="Every 3 minute(s)" frame={local} delay={16} />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 14,
            marginTop: 14,
            alignItems: 'start',
          }}
        >
          <TargetGroupsCard open={targetGroupsOpen} frame={local} delay={24} />
          <SummaryCard title="Phishing kits: 1" body="Unusual sign-in attempt detected" frame={local} delay={32} />
          <SummaryCard title="Sending profiles: 1" body="Security Team <security@yourorg.com>" frame={local} delay={40} />
        </div>

        <SectionRule title="Stats" />

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14}}>
          <LightStatDisplay
            frame={frame}
            start={318}
            label="Open Rate"
            value={`${percent(frame, 350, 462, 60.90).toFixed(2)}%`}
          />
          <LightStatDisplay
            frame={frame}
            start={326}
            label="Click Rate"
            value={`${percent(frame, 362, 462, 7.32).toFixed(2)}%`}
          />
          <LightStatDisplay
            frame={frame}
            start={334}
            label="Phish Rate"
            value={`${percent(frame, 374, 462, 2.18).toFixed(2)}%`}
          />
        </div>

        <div style={{display: 'grid', gridTemplateColumns: '1.82fr 1fr', gap: 14, marginTop: 14}}>
          <ActivityBarChart progress={chartProgress} />
          <CompletionDonut progress={completion} frame={frame} />
        </div>

        <SectionRule title="Email sendings" compact />
        <SendingsTable frame={frame} fps={fps} />
      </div>
      <DetailCursorLayer frame={frame} />
    </div>
  );
};

const detailLight = {
  bg: '#ffffff',
  card: '#ffffff',
  surface: '#ffffff',
  surfaceSubtle: '#f8fafc',
  text: '#020617',
  muted: '#475569',
  border: '#e2e8f0',
};

const detailTitleStyle: Style = {
  margin: 0,
  fontSize: 34,
  lineHeight: 1,
  letterSpacing: 0,
  fontWeight: 760,
  color: detailLight.text,
};

const detailSubheadStyle: Style = {
  margin: '7px 0 0',
  fontSize: 15,
  lineHeight: 1.35,
  color: '#64748b',
};

const bodyCellStyle: Style = {
  color: 'rgba(237,237,237,0.66)',
  fontSize: 16,
};

const numberCellStyle: Style = {
  color: 'rgba(237,237,237,0.88)',
  fontSize: 18,
  fontWeight: 680,
  fontVariantNumeric: 'tabular-nums',
};

const LightButton = ({
  children,
  icon,
  iconRight,
  primary = false,
  hover = 0,
}: {
  children: ReactNode;
  icon?: ReactNode;
  iconRight?: ReactNode;
  primary?: boolean;
  hover?: number;
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: primary ? 56 : 50,
      padding: primary ? '0 26px' : '0 19px',
      borderRadius: 14,
      border: primary ? '1px solid rgba(124,58,237,0.28)' : '1px solid #e7e5ef',
      background: primary
        ? `rgb(${Math.round(124 + (167 - 124) * hover)}, ${Math.round(58 + (139 - 58) * hover)}, ${Math.round(237 + (250 - 237) * hover)})`
        : '#ffffff',
      color: primary ? '#ffffff' : '#5f5b68',
      fontSize: primary ? 17 : 16,
      lineHeight: 1,
      fontWeight: primary ? 760 : 720,
      boxShadow: primary
        ? `0 ${14 + 4 * hover}px ${26 + 10 * hover}px rgba(124,58,237,${0.23 + 0.08 * hover})`
        : '0 1px 0 rgba(15,23,42,0.02)',
    }}
  >
    {icon}
    {children}
    {iconRight}
  </div>
);

const LightMetricCard = ({
  frame,
  start,
  label,
  value,
  color,
}: {
  frame: number;
  start: number;
  label: string;
  value: string;
  color: string;
}) => {
  const active = spring({
    frame: frame - start,
    fps: 30,
    config: {damping: 18, stiffness: 100},
  });
  return (
    <div
      style={{
        border: '1px solid #e7e5ef',
        borderRadius: 20,
        padding: '27px 28px',
        minHeight: 126,
        background: '#ffffff',
        boxShadow: '0 16px 32px rgba(27,23,43,0.045)',
        opacity: active,
        transform: `translateY(${(1 - active) * 10}px)`,
      }}
    >
      <div
        style={{
          fontSize: 13,
          color: '#777482',
          textTransform: 'uppercase',
          letterSpacing: 1.45,
          fontWeight: 720,
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 13,
          fontSize: 44,
          lineHeight: 1,
          fontWeight: 760,
          color,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </div>
    </div>
  );
};

const LightStatusChip = ({status, accent}: {status: string; accent: string}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 'fit-content',
      borderRadius: 9,
      padding: '8px 12px',
      gap: 7,
      fontSize: 13,
      fontWeight: 720,
      color: accent,
      background: `${accent}1c`,
      border: `1px solid ${accent}33`,
    }}
  >
    {status === 'Running' ? (
      <Play size={12} fill="currentColor" strokeWidth={2.3} />
    ) : status === 'Completed' ? (
      <CheckCircle size={13} strokeWidth={2.3} />
    ) : status === 'Scheduled' ? (
      <Clock size={13} strokeWidth={2.3} />
    ) : (
      <XCircle size={13} strokeWidth={2.3} />
    )}
    {status}
  </span>
);

const lightNumberCellStyle: Style = {
  color: '#17151f',
  fontSize: 16,
  fontWeight: 720,
  fontVariantNumeric: 'tabular-nums',
};

const lightRateStyle: Style = {
  color: '#85818d',
  fontSize: 13,
  fontWeight: 600,
};

const Pill = ({
  children,
  muted = false,
  solid = false,
}: {
  children: ReactNode;
  muted?: boolean;
  solid?: boolean;
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: 42,
      padding: '0 17px',
      borderRadius: 13,
      border: solid ? '1px solid rgba(167,139,250,0.44)' : `1px solid ${colors.border}`,
      color: solid ? colors.text : muted ? 'rgba(237,237,237,0.52)' : colors.primarySoft,
      background: solid ? 'linear-gradient(90deg, #7c3aed, #9333ea)' : 'rgba(19,16,25,0.7)',
      fontSize: 14,
      fontWeight: 680,
      boxShadow: solid ? '0 16px 34px rgba(124,58,237,0.22)' : undefined,
    }}
  >
    {children}
  </div>
);

const SectionRule = ({title, compact = false}: {title: string; compact?: boolean}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      margin: compact ? '18px 0 16px' : '25px 0 20px',
    }}
  >
    <span
      style={{
        fontSize: 14,
        fontWeight: 580,
        color: colors.primary,
        textTransform: 'uppercase',
        letterSpacing: 1.7,
      }}
    >
      {title}
    </span>
    <span style={{height: 1, flex: 1, background: colors.primarySoft}} />
  </div>
);

const DetailStatusBadge = () => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 7,
      borderRadius: 999,
      border: '1px solid rgba(245,158,11,0.3)',
      background: 'rgba(245,158,11,0.08)',
      color: colors.amber,
      padding: '6px 13px',
      fontSize: 12,
      fontWeight: 760,
      textTransform: 'uppercase',
      letterSpacing: 0.7,
    }}
  >
    <Lock size={13} />
    running
  </span>
);

const LightDetailButton = ({
  children,
  icon,
  muted = false,
}: {
  children: ReactNode;
  icon?: ReactNode;
  muted?: boolean;
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 44,
      padding: '0 17px',
      borderRadius: 16,
      border: muted ? '1px solid transparent' : `1px solid ${detailLight.border}`,
      background: muted ? '#f1f3f6' : detailLight.card,
      color: muted ? '#a8adb7' : '#475569',
      fontSize: 15,
      fontWeight: 700,
      opacity: muted ? 0.74 : 1,
    }}
  >
    {icon}
    {children}
  </div>
);

const LightDetailInfo = ({
  label,
  value,
  frame,
  delay,
}: {
  label: string;
  value: string;
  frame: number;
  delay: number;
}) => {
  const inValue = spring({
    frame: frame - delay,
    fps: 30,
    config: {damping: 18, stiffness: 110},
  });
  return (
    <div
      style={{
        border: `1px solid ${detailLight.border}`,
        borderRadius: 18,
        padding: '24px 24px',
        background: detailLight.surface,
        opacity: inValue,
        transform: `translateY(${(1 - inValue) * 10}px)`,
      }}
    >
      <div style={{fontSize: 15, color: '#475569', fontWeight: 400}}>{label}</div>
      <div style={{fontSize: 16, marginTop: 9, fontWeight: 520, color: detailLight.text}}>{value}</div>
    </div>
  );
};

const DetailCursorLayer = ({frame}: {frame: number}) => {
  const startPoint = {x: 1396, y: 118};
  const hoverPoint = {x: 502, y: 306};
  const driftPoint = {x: 490, y: 302};
  const travelProgress = easeInOutCubic((frame - 314) / 31);
  const firstPosition = cubicPoint(
    startPoint,
    {x: 1268, y: 128},
    {x: 780, y: 220},
    hoverPoint,
    travelProgress,
  );
  const holdDrift = smoothStep(360, 388, frame);
  const x = interpolate(holdDrift, [0, 1], [firstPosition.x, driftPoint.x]);
  const y = interpolate(holdDrift, [0, 1], [firstPosition.y, driftPoint.y]);
  const opacity = fade(frame, 308, 322) * (1 - fade(frame, 404, 426));
  const pointerActive = frame >= 338;
  const clickFrames = [345, 388];
  const clickPulse = Math.max(
    ...clickFrames.map((clickFrame) => smoothBump(frame, clickFrame - 4, clickFrame + 1, clickFrame + 3, clickFrame + 14)),
  );
  const cursorPress = Math.max(
    ...clickFrames.map((clickFrame) => smoothBump(frame, clickFrame - 2, clickFrame, clickFrame + 1, clickFrame + 7)),
  );

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity,
        zIndex: 60,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: 58,
          height: 58,
          borderRadius: 999,
          border: '3px solid rgba(124,58,237,0.42)',
          background: 'rgba(124,58,237,0.1)',
          opacity: clickPulse,
          transform: `translate(-29px, -29px) scale(${0.58 + clickPulse * 0.72})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          opacity: pointerActive ? 1 : 0,
          transform: `translate(-30px, -4px) scale(${(1 - cursorPress * 0.08)}) rotate(${cursorPress * -3}deg)`,
          transformOrigin: '30px 4px',
          filter: 'drop-shadow(0 13px 18px rgba(27,23,43,0.24))',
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
          transform: `translate(-11px, -10px) scale(${2.55 * (1 - cursorPress * 0.06)}) rotate(${cursorPress * -2}deg)`,
          transformOrigin: '11px 10px',
          filter: 'drop-shadow(0 10px 14px rgba(27,23,43,0.2))',
        }}
      >
        <ThemedArrowCursor />
      </div>
    </div>
  );
};

const TargetGroupsCard = ({
  open,
  frame,
  delay,
}: {
  open: number;
  frame: number;
  delay: number;
}) => {
  const inValue = spring({
    frame: frame - delay,
    fps: 30,
    config: {damping: 18, stiffness: 110},
  });
  const rowReveal = easeOutCubic(clamp01((open - 0.24) / 0.68));
  return (
    <div
      style={{
        border: `1px solid ${detailLight.border}`,
        borderRadius: 18,
        height: 104 + open * 188,
        background: detailLight.card,
        boxShadow: 'none',
        opacity: inValue,
        transform: `translateY(${(1 - inValue) * 10}px)`,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          height: 104,
          padding: '0 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 18,
        }}
      >
        <div style={{minWidth: 0}}>
          <div style={{fontSize: 20, color: detailLight.text, fontWeight: 690}}>Target groups: 2</div>
          <div style={{fontSize: 15, color: '#64748b', marginTop: 11}}>Targeted users: 642</div>
        </div>
        <ChevronDown
          size={22}
          color={colors.primary}
          strokeWidth={2.1}
          style={{transform: `rotate(${open * 180}deg)`}}
        />
      </div>
      <div
        style={{
          borderTop: `1px solid ${detailLight.border}`,
          padding: '25px 32px 28px',
          opacity: rowReveal,
          transform: `translateY(${(1 - rowReveal) * -8}px)`,
        }}
      >
        <TargetGroupRow name="Finance Department" members="426 members" reveal={rowReveal} delay={0} />
        <TargetGroupRow name="Operations Team" members="216 members" reveal={rowReveal} delay={0.14} />
      </div>
    </div>
  );
};

const TargetGroupRow = ({
  name,
  members,
  reveal,
  delay,
}: {
  name: string;
  members: string;
  reveal: number;
  delay: number;
}) => {
  const rowIn = easeOutCubic(clamp01((reveal - delay) / 0.72));
  return (
    <div
      style={{
        height: 52,
        border: `1px solid ${detailLight.border}`,
        borderRadius: 14,
        padding: '0 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: '#ffffff',
        marginTop: delay === 0 ? 0 : 16,
        opacity: rowIn,
        transform: `translateY(${(1 - rowIn) * 8}px)`,
      }}
    >
      <span style={{fontSize: 15, color: colors.primary, textDecoration: 'underline', fontWeight: 560}}>
        {name}
      </span>
      <span style={{fontSize: 14, color: detailLight.muted, fontWeight: 500}}>{members}</span>
    </div>
  );
};

const SummaryCard = ({
  title,
  subtitle,
  frame,
  delay,
}: {
  title: string;
  subtitle?: string;
  body: string;
  frame: number;
  delay: number;
}) => {
  const inValue = spring({
    frame: frame - delay,
    fps: 30,
    config: {damping: 18, stiffness: 110},
  });
  return (
    <div
      style={{
        border: `1px solid ${detailLight.border}`,
        borderRadius: 18,
        minHeight: 104,
        padding: '0 32px',
        background: detailLight.card,
        boxShadow: 'none',
        opacity: inValue,
        transform: `translateY(${(1 - inValue) * 10}px)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 18,
      }}
    >
      <div style={{minWidth: 0}}>
        <div style={{fontSize: 20, color: detailLight.text, fontWeight: 690}}>{title}</div>
        {subtitle ? <div style={{fontSize: 15, color: '#64748b', marginTop: 11}}>{subtitle}</div> : null}
      </div>
      <ChevronDown size={22} color={colors.primary} strokeWidth={2.1} />
    </div>
  );
};

const LightStatDisplay = ({
  frame,
  start,
  label,
  value,
}: {
  frame: number;
  start: number;
  label: string;
  value: string;
}) => {
  const active = spring({
    frame: frame - start,
    fps: 30,
    config: {damping: 18, stiffness: 105},
  });
  return (
    <div
      style={{
        border: `1px solid ${detailLight.border}`,
        borderRadius: 18,
        padding: '31px 28px',
        background: detailLight.card,
        opacity: active,
        transform: `translateY(${(1 - active) * 12}px)`,
      }}
    >
      <div
        style={{
          fontSize: 14,
          color: detailLight.muted,
          textTransform: 'uppercase',
          letterSpacing: 1.55,
          fontWeight: 580,
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 14,
          fontSize: 49,
          lineHeight: 1,
          fontWeight: 430,
          color: colors.primary,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </div>
    </div>
  );
};

const MetricCard = ({
  frame,
  start,
  label,
  value,
  tone = 'purple',
}: {
  frame: number;
  start: number;
  label: string;
  value: string;
  tone?: 'purple' | 'amber' | 'green' | 'red';
}) => {
  const active = spring({
    frame: frame - start,
    fps: 30,
    config: {damping: 18, stiffness: 110},
  });
  const toneColor =
    tone === 'amber'
      ? colors.amber
      : tone === 'green'
        ? colors.green
        : tone === 'red'
          ? colors.red
          : colors.primarySoft;
  return (
    <div
      style={{
        border: `1px solid ${tone === 'purple' ? colors.borderStrong : `${toneColor}55`}`,
        borderRadius: 18,
        padding: '18px 20px',
        background: 'linear-gradient(180deg, rgba(24,21,28,0.82), rgba(9,8,14,0.7))',
        boxShadow: `0 0 ${28 * active}px ${toneColor}22, inset 0 1px 0 rgba(255,255,255,0.05)`,
        opacity: active,
        transform: `translateY(${(1 - active) * 16}px)`,
      }}
    >
      <div
        style={{
          fontSize: 12,
          color: 'rgba(237,237,237,0.48)',
          textTransform: 'uppercase',
          letterSpacing: 1.8,
          fontWeight: 680,
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 9,
          fontSize: 38,
          lineHeight: 1,
          fontWeight: 760,
          letterSpacing: -1.1,
          color: toneColor,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </div>
    </div>
  );
};

const StatusChip = ({
  status,
  accent,
  large = false,
}: {
  status: string;
  accent: string;
  large?: boolean;
}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      width: 'fit-content',
      borderRadius: 999,
      padding: large ? '9px 14px' : '7px 11px',
      gap: 7,
      fontSize: large ? 14 : 13,
      fontWeight: 720,
      color: accent,
      background: `${accent}1c`,
      border: `1px solid ${accent}55`,
      boxShadow: `0 0 22px ${accent}18`,
    }}
  >
    <span
      style={{
        width: large ? 8 : 7,
        height: large ? 8 : 7,
        borderRadius: 999,
        background: accent,
        boxShadow: `0 0 14px ${accent}`,
      }}
    />
    {status}
  </span>
);

const TableHeader = ({
  columns,
  children,
}: {
  columns: string;
  children: ReactNode;
}) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: columns,
      padding: '16px 24px',
      color: 'rgba(237,237,237,0.42)',
      fontSize: 11,
      fontWeight: 760,
      letterSpacing: 1.7,
      textTransform: 'uppercase',
      background: 'rgba(255,255,255,0.025)',
    }}
  >
    {children}
  </div>
);

const DetailInfo = ({
  label,
  value,
  frame,
  delay,
}: {
  label: string;
  value: string;
  frame: number;
  delay: number;
}) => {
  const inValue = spring({
    frame: frame - delay,
    fps: 30,
    config: {damping: 18, stiffness: 110},
  });
  return (
    <div
      style={{
        border: `1px solid ${colors.border}`,
        borderRadius: 16,
        padding: '12px 16px',
        background: 'rgba(19,16,25,0.62)',
        opacity: inValue,
        transform: `translateY(${(1 - inValue) * 10}px)`,
      }}
    >
      <div style={{fontSize: 11, color: 'rgba(237,237,237,0.42)'}}>{label}</div>
      <div style={{fontSize: 16, marginTop: 4, fontWeight: 680}}>{value}</div>
    </div>
  );
};

const chartData = [
  {label: 'Phished', value: 14, color: colors.red},
  {label: 'Clicked', value: 47, color: colors.primary},
  {label: 'Opened', value: 391, color: colors.primary},
  {label: 'Sent', value: 642, color: colors.primary},
  {label: 'Failed', value: 3, color: colors.red},
] as const;

const ActivityBarChart = ({progress}: {progress: number}) => {
  const max = 642;
  return (
    <section
      style={{
        border: `1px solid ${detailLight.border}`,
        borderRadius: 22,
        padding: '28px 30px 30px',
        height: 300,
        background: detailLight.card,
      }}
    >
      <div>
        <h2 style={{margin: 0, fontSize: 22, letterSpacing: 0, color: detailLight.text, fontWeight: 700}}>
          Campaign activity
        </h2>
        <p style={{margin: '8px 0 0', color: detailLight.muted, fontSize: 15}}>
          Sent, engagement, and outcome totals for this campaign.
        </p>
      </div>
      <div style={{position: 'relative', display: 'grid', gap: 8, marginTop: 18}}>
        {[0, 1, 2, 3, 4].map((line) => (
          <div
            key={line}
            style={{
              position: 'absolute',
              left: `calc(92px + ${line * 20}% - ${line * 32}px)`,
              top: 0,
              bottom: 0,
              width: 1,
              backgroundImage: `repeating-linear-gradient(to bottom, ${detailLight.border} 0 6px, transparent 6px 12px)`,
              opacity: 0.85,
              pointerEvents: 'none',
            }}
          />
        ))}
        {chartData.map((item, index) => {
          const rowProgress = clamp01((progress - index * 0.08) / 0.72);
          const width = (item.value / max) * 100 * easeOutCubic(rowProgress);
          const visualWidth = item.value > 0 ? Math.max(width, 2.4) : 0;
          return (
            <div
              key={item.label}
              style={{
                display: 'grid',
                gridTemplateColumns: '82px 1fr 60px',
                alignItems: 'center',
                gap: 14,
                position: 'relative',
              }}
            >
              <span style={{fontSize: 16, color: detailLight.muted}}>{item.label}</span>
              <div
                style={{
                  height: 28,
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${visualWidth}%`,
                    borderRadius: 9,
                    background: item.color,
                    opacity: rowProgress,
                  }}
                />
              </div>
              <span
                style={{
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: 15,
                  fontWeight: 560,
                  color: detailLight.text,
                }}
              >
                {Math.round(item.value * rowProgress)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};

const CompletionDonut = ({progress, frame}: {progress: number; frame: number}) => {
  const value = 71.03 * progress;
  const radius = 82;
  const circumference = Math.PI * 2 * radius;
  const offset = circumference * (1 - value / 100);
  return (
    <section
      style={{
        border: `1px solid ${detailLight.border}`,
        borderRadius: 22,
        padding: '28px 30px 30px',
        height: 300,
        background: detailLight.card,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div>
        <h3 style={{margin: 0, fontSize: 18, color: detailLight.text, fontWeight: 700}}>Completion progress</h3>
      </div>
      <div style={{position: 'relative', width: 214, height: 214, margin: '22px auto 0'}}>
        <svg width="214" height="214" viewBox="0 0 214 214" style={{display: 'block'}}>
          <circle
            cx="107"
            cy="107"
            r={radius}
            fill="none"
            stroke="#f0eef4"
            strokeWidth="30"
          />
          <circle
            cx="107"
            cy="107"
            r={radius}
            fill="none"
            stroke={colors.primary}
            strokeWidth="30"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 107 107)"
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontSize: 34,
              fontWeight: 650,
              color: detailLight.text,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {value.toFixed(2)}%
          </span>
          <span style={{fontSize: 13, color: detailLight.muted, textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 2}}>
            456 / 642 sent
          </span>
        </div>
      </div>
    </section>
  );
};

const SendingsTable = ({frame, fps}: {frame: number; fps: number}) => {
  const feedGlow = fade(frame, 500, 535);
  const internalScroll = smoothStep(520, 562, frame);
  const scrollDistance = 168 * internalScroll;
  return (
  <section
    style={{
      position: 'relative',
      border: `1px solid ${detailLight.border}`,
      borderRadius: 18,
      overflow: 'hidden',
      background: detailLight.card,
      boxShadow: `0 18px 60px rgba(15,23,42,${0.035 + feedGlow * 0.035})`,
      height: 374,
    }}
  >
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1.45fr .58fr .62fr .62fr .62fr .62fr',
        padding: '15px 22px',
        color: detailLight.muted,
        fontSize: 14,
        fontWeight: 650,
        background: detailLight.surfaceSubtle,
        position: 'relative',
        zIndex: 2,
      }}
    >
      <span>Email</span>
      <span>Status</span>
      <span>Sent</span>
      <span>Opened</span>
      <span>Clicked</span>
      <span>Phished</span>
    </div>
    <div
      style={{
        position: 'relative',
        height: 325,
        overflow: 'hidden',
        background: detailLight.card,
      }}
    >
      <div
        style={{
          transform: `translateY(${-scrollDistance}px)`,
        }}
      >
        {sendingRows.map((row, index) => {
          const appearValue = spring({
            frame: frame - 492 - index * 4,
            fps,
            config: {damping: 19, stiffness: 112},
          });
          const appear = clamp01(appearValue);
          const risky = row[2] === 'Phished' || row[2] === 'Clicked';
          const phishedAt = row[2] === 'Phished' ? '9:20 AM' : '-';
          return (
            <div
              key={row[0]}
              style={{
                display: 'grid',
                gridTemplateColumns: '1.45fr .58fr .62fr .62fr .62fr .62fr',
                alignItems: 'center',
                minHeight: 48,
                padding: '0 22px',
                borderTop: `1px solid ${detailLight.border}`,
                opacity: appear,
                transform: `translateY(${(1 - appearValue) * 14}px)`,
                background: risky ? `rgba(124,58,237,${0.045 * appear})` : undefined,
              }}
            >
              <span style={{fontSize: 14, color: colors.primary, textDecoration: 'underline', fontWeight: 620}}>
                {row[0]}
              </span>
              <span style={sendCellStyle}>{row[2]}</span>
              <span style={sendCellStyle}>{row[3]}</span>
              <span style={sendCellStyle}>{row[4]}</span>
              <span style={sendCellStyle}>
                {row[5]}
              </span>
              <span style={sendCellStyle}>{phishedAt}</span>
            </div>
          );
        })}
      </div>
    </div>
    <div
      style={{
        position: 'absolute',
        top: 60,
        right: 8,
        width: 4,
        height: 286,
        borderRadius: 999,
        background: 'rgba(226,232,240,0.85)',
        opacity: 0.72,
      }}
    >
      <div
        style={{
          width: '100%',
          height: 70,
          borderRadius: 999,
          background: colors.primary,
          transform: `translateY(${internalScroll * 112}px)`,
          opacity: 0.72,
        }}
      />
    </div>
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 96,
        pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,0.92))',
        opacity: 0.86,
      }}
    />
  </section>
  );
};

const sendCellStyle: Style = {
  fontSize: 14,
  color: detailLight.text,
  fontVariantNumeric: 'tabular-nums',
};

const statusColor = (status: string) => {
  if (status === 'Phished') return colors.red;
  if (status === 'Clicked') return colors.amber;
  if (status === 'Opened') return colors.blue;
  if (status === 'Remediated') return colors.green;
  return colors.primarySoft;
};

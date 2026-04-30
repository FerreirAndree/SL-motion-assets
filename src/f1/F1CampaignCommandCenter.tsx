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
  Clock,
  Globe,
  Mail,
  MoreVertical,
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
  ['marta.silva@northwind.pt', 'Finance', 'Phished', '9:14 AM', '9:16 AM', '9:17 AM'],
  ['joao.mendes@northwind.pt', 'Finance', 'Clicked', '9:14 AM', '9:18 AM', '9:19 AM'],
  ['ana.costa@northwind.pt', 'Finance', 'Opened', '9:14 AM', '9:21 AM', '-'],
  ['rui.ferreira@northwind.pt', 'Finance', 'Sent', '9:15 AM', '-', '-'],
  ['ines.rocha@northwind.pt', 'Finance', 'Remediated', '9:15 AM', '9:23 AM', '9:24 AM'],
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
  const detailIn = fade(frame, 300, 342);
  const fleetOut = fade(frame, 266, 312);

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
          transform: `translateY(${(1 - globalIntro) * 22}px) scale(${0.985 + globalIntro * 0.015})`,
          opacity: globalIntro,
        }}
      >
        <AppWindow>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `scale(${1 + fleetOut * 0.026}) translateY(${-fleetOut * 18}px)`,
              opacity: 1 - fleetOut,
              filter: `blur(${fleetOut * 7}px)`,
            }}
          >
            <CampaignFleetView frame={frame} fps={fps} />
          </div>

          <CameraTransition frame={frame} />

          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translateY(${(1 - detailIn) * 28}px) scale(${0.985 + detailIn * 0.015})`,
              opacity: detailIn,
              filter: `blur(${(1 - detailIn) * 5}px)`,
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
      background:
        'linear-gradient(180deg, rgba(24,21,28,0.76), rgba(9,8,14,0.94))',
    }}
  >
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(circle at 20% 0%, rgba(167,139,250,0.08), transparent 24%), radial-gradient(circle at 96% 22%, rgba(124,58,237,0.1), transparent 28%)',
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
  const active = fade(frame, 252, 284) * (1 - fade(frame, 302, 342));
  return (
    <div
      style={{
        position: 'absolute',
        left: interpolate(frame, [252, 302], [38, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        right: 0,
        top: 0,
        bottom: 0,
        pointerEvents: 'none',
        opacity: active,
        background:
          'radial-gradient(circle at 35% 43%, rgba(245,158,11,0.26), rgba(124,58,237,0.12) 18%, transparent 38%)',
        mixBlendMode: 'screen',
      }}
    />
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
  <svg width="76" height="82" viewBox="-32 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M358.182 179.361c-19.493-24.768-52.679-31.945-79.872-19.098-15.127-15.687-36.182-22.487-56.595-19.629V67c0-36.944-29.736-67-66.286-67S89.143 30.056 89.143 67v161.129c-19.909-7.41-43.272-5.094-62.083 8.872-29.355 21.795-35.793 63.333-14.55 93.152l109.699 154.001C134.632 501.59 154.741 512 176 512h178.286c30.802 0 57.574-21.5 64.557-51.797l27.429-118.999A67.873 67.873 0 0 0 448 326v-84c0-46.844-46.625-79.273-89.818-62.639zM80.985 279.697l27.126 38.079c8.995 12.626 29.031 6.287 29.031-9.283V67c0-25.12 36.571-25.16 36.571 0v175c0 8.836 7.163 16 16 16h6.857c8.837 0 16-7.164 16-16v-35c0-25.12 36.571-25.16 36.571 0v35c0 8.836 7.163 16 16 16H272c8.837 0 16-7.164 16-16v-21c0-25.12 36.571-25.16 36.571 0v21c0 8.836 7.163 16 16 16h6.857c8.837 0 16-7.164 16-16 0-25.121 36.571-25.16 36.571 0v84c0 1.488-.169 2.977-.502 4.423l-27.43 119.001c-1.978 8.582-9.29 14.576-17.782 14.576H176c-5.769 0-11.263-2.878-14.697-7.697l-109.712-154c-14.406-20.223 14.994-42.818 29.394-22.606zM176.143 400v-96c0-8.837 6.268-16 14-16h6c7.732 0 14 7.163 14 16v96c0 8.837-6.268 16-14 16h-6c-7.733 0-14-7.163-14-16zm75.428 0v-96c0-8.837 6.268-16 14-16h6c7.732 0 14 7.163 14 16v96c0 8.837-6.268 16-14 16h-6c-7.732 0-14-7.163-14-16zM327 400v-96c0-8.837 6.268-16 14-16h6c7.732 0 14 7.163 14 16v96c0 8.837-6.268 16-14 16h-6c-7.732 0-14-7.163-14-16z"
      fill="#7C3AED"
      stroke="#5B21B6"
      strokeWidth="8"
      strokeLinejoin="round"
    />
  </svg>
);

const CampaignDetailView = ({frame, fps}: {frame: number; fps: number}) => {
  const local = frame - 270;
  const chartProgress = fade(frame, 318, 420);
  const completion = fade(frame, 342, 430);

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <TopChrome title="Unusual Sign-in Attempt" section="Campaign Details" />
      <div style={{padding: '42px 72px 52px'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
          <div>
            <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
              <h1 style={pageTitleStyle}>Unusual Sign-in Attempt</h1>
              <StatusChip status="Running" accent={colors.amber} large />
            </div>
            <p style={pageSubheadStyle}>
              Account security lure tracking opens, clicks, and credential submissions.
            </p>
          </div>
          <div style={{display: 'flex', gap: 12}}>
            <Pill muted>Refresh</Pill>
            <Pill>Finance Department</Pill>
          </div>
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginTop: 16}}>
          <DetailInfo label="Start" value="Today, 9:14 AM" frame={local} delay={0} />
          <DetailInfo label="Send interval" value="Every 3 minutes" frame={local} delay={12} />
          <DetailInfo label="Targeted users" value="642 recipients" frame={local} delay={24} />
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18, marginTop: 15}}>
          <MetricCard
            frame={frame}
            start={288}
            label="Open Rate"
            value={`${percent(frame, 288, 390, 60.9).toFixed(1)}%`}
          />
          <MetricCard
            frame={frame}
            start={304}
            label="Click Rate"
            value={`${percent(frame, 304, 404, 7.3).toFixed(1)}%`}
            tone="amber"
          />
          <MetricCard
            frame={frame}
            start={320}
            label="Phish Rate"
            value={`${percent(frame, 320, 418, 2.1).toFixed(1)}%`}
            tone="red"
          />
        </div>

        <div style={{display: 'grid', gridTemplateColumns: '1.36fr .78fr', gap: 20, marginTop: 16}}>
          <ActivityBarChart progress={chartProgress} />
          <CompletionDonut progress={completion} frame={frame} />
        </div>

        <SendingsTable frame={frame} fps={fps} />
      </div>
    </div>
  );
};

const pageTitleStyle: Style = {
  margin: 0,
  fontSize: 36,
  lineHeight: 1,
  letterSpacing: -1.2,
  fontWeight: 760,
};

const pageSubheadStyle: Style = {
  margin: '9px 0 0',
  fontSize: 15,
  lineHeight: 1.35,
  color: 'rgba(237,237,237,0.52)',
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
  {label: 'Sent', value: 642, color: colors.primarySoft},
  {label: 'Opened', value: 391, color: colors.blue},
  {label: 'Clicked', value: 47, color: colors.amber},
  {label: 'Phished', value: 14, color: colors.red},
  {label: 'Failed', value: 3, color: colors.muted},
] as const;

const ActivityBarChart = ({progress}: {progress: number}) => {
  const max = 642;
  return (
    <section
      style={{
        border: `1px solid ${colors.border}`,
        borderRadius: 22,
        padding: '18px 24px',
        height: 224,
        background: 'rgba(8,7,13,0.58)',
      }}
    >
      <div>
        <h2 style={{margin: 0, fontSize: 22, letterSpacing: -0.35}}>Campaign activity</h2>
        <p style={{margin: '5px 0 0', color: 'rgba(237,237,237,0.46)', fontSize: 12}}>
          Sent, engagement, and outcome totals for this campaign.
        </p>
      </div>
      <div style={{display: 'grid', gap: 10, marginTop: 17}}>
        {chartData.map((item, index) => {
          const rowProgress = clamp01((progress - index * 0.08) / 0.72);
          const width = (item.value / max) * 100 * rowProgress;
          return (
            <div
              key={item.label}
              style={{
                display: 'grid',
                gridTemplateColumns: '74px 1fr 54px',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <span style={{fontSize: 13, color: 'rgba(237,237,237,0.56)'}}>{item.label}</span>
              <div
                style={{
                  height: 20,
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.045)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${width}%`,
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${item.color}, ${colors.primaryMid})`,
                    boxShadow: `0 0 22px ${item.color}44`,
                  }}
                />
              </div>
              <span style={{fontVariantNumeric: 'tabular-nums', fontSize: 14, fontWeight: 720}}>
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
  const value = 71 * progress;
  const radius = 66;
  const circumference = Math.PI * 2 * radius;
  const offset = circumference * (1 - value / 100);
  return (
    <section
      style={{
        border: `1px solid ${colors.border}`,
        borderRadius: 22,
        padding: '18px 24px',
        height: 224,
        background: 'rgba(8,7,13,0.58)',
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <div style={{alignSelf: 'start', justifySelf: 'start'}}>
        <h3 style={{margin: 0, fontSize: 16}}>Completion progress</h3>
      </div>
      <div style={{position: 'relative', width: 168, height: 168, marginTop: -22}}>
        <svg width="168" height="168" viewBox="0 0 182 182">
          <circle
            cx="91"
            cy="91"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="22"
          />
          <circle
            cx="91"
            cy="91"
            r={radius}
            fill="none"
            stroke={colors.primarySoft}
            strokeWidth="22"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 91 91)"
            style={{filter: 'drop-shadow(0 0 12px rgba(167,139,250,0.48))'}}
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
              fontWeight: 780,
              color: colors.text,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {percent(frame, 342, 430, 71).toFixed(0)}%
          </span>
          <span style={{fontSize: 12, color: 'rgba(237,237,237,0.45)', textTransform: 'uppercase'}}>
            456 / 642 sent
          </span>
        </div>
      </div>
    </section>
  );
};

const SendingsTable = ({frame, fps}: {frame: number; fps: number}) => (
  <section
    style={{
      marginTop: 16,
      border: `1px solid ${colors.border}`,
      borderRadius: 20,
      overflow: 'hidden',
      background: 'rgba(8,7,13,0.58)',
    }}
  >
    <TableHeader columns="1.45fr .58fr .58fr .58fr .58fr .7fr">
      <span>Email</span>
      <span>Group</span>
      <span>Status</span>
      <span>Sent</span>
      <span>Opened</span>
      <span>Clicked</span>
    </TableHeader>
    {sendingRows.map((row, index) => {
      const appear = spring({
        frame: frame - 356 - index * 16,
        fps,
        config: {damping: 18, stiffness: 105},
      });
      const risky = row[2] === 'Phished' || row[2] === 'Clicked';
      const pulse = risky ? interpolate(Math.sin((frame - index * 5) / 8), [-1, 1], [0.2, 1]) : 0;
      return (
        <div
          key={row[0]}
          style={{
            display: 'grid',
            gridTemplateColumns: '1.45fr .58fr .58fr .58fr .58fr .7fr',
            alignItems: 'center',
            minHeight: 42,
            padding: '0 24px',
            borderTop: '1px solid rgba(255,255,255,0.055)',
            opacity: appear,
            transform: `translateY(${(1 - appear) * 14}px)`,
            background: risky
              ? `linear-gradient(90deg, rgba(245,158,11,${0.03 + pulse * 0.08}), transparent 70%)`
              : undefined,
          }}
        >
          <span style={{fontSize: 14, color: risky ? colors.text : 'rgba(237,237,237,0.72)'}}>
            {row[0]}
          </span>
          <span style={sendCellStyle}>{row[1]}</span>
          <StatusChip status={row[2]} accent={statusColor(row[2])} />
          <span style={sendCellStyle}>{row[3]}</span>
          <span style={sendCellStyle}>{row[4]}</span>
          <span style={{...sendCellStyle, color: risky ? colors.amber : 'rgba(237,237,237,0.54)'}}>
            {row[5]}
          </span>
        </div>
      );
    })}
  </section>
);

const sendCellStyle: Style = {
  fontSize: 13,
  color: 'rgba(237,237,237,0.54)',
  fontVariantNumeric: 'tabular-nums',
};

const statusColor = (status: string) => {
  if (status === 'Phished') return colors.red;
  if (status === 'Clicked') return colors.amber;
  if (status === 'Opened') return colors.blue;
  if (status === 'Remediated') return colors.green;
  return colors.primarySoft;
};

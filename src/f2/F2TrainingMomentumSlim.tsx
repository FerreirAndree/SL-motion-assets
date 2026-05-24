import {
  AbsoluteFill,
  Easing,
  interpolate,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  CourseOverviewLayer,
  RiskGraphHero,
} from './F2TrainingMomentum';

const fontFamily =
  'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const mapFrame = (
  frame: number,
  inputStart: number,
  inputEnd: number,
  outputStart: number,
  outputEnd: number,
) =>
  interpolate(frame, [inputStart, inputEnd], [outputStart, outputEnd], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

const fade = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

const eased = (frame: number, inputStart: number, inputEnd: number) =>
  interpolate(frame, [inputStart, inputEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

const COURSE_START = 38;
const COURSE_OPEN_DONE = 62;
const COURSE_CONTENT_READY = 84;
const COURSE_COMPLETE = 160;

export const F2TrainingMomentumSlim = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const riskRiseFrame = mapFrame(frame, 0, 42, 24, 86);
  const courseFrame =
    frame < COURSE_OPEN_DONE
      ? mapFrame(frame, COURSE_START, COURSE_OPEN_DONE, 408, 462)
      : frame < COURSE_CONTENT_READY
        ? mapFrame(frame, COURSE_OPEN_DONE, COURSE_CONTENT_READY, 462, 516)
        : mapFrame(frame, COURSE_CONTENT_READY, COURSE_COMPLETE, 516, 632);
  const riskDropFrame = mapFrame(frame, 160, 228, 808, 884);
  const graphFrame = frame < 160 ? riskRiseFrame : riskDropFrame;

  const courseIn = eased(frame, COURSE_START - 2, COURSE_START + 20);
  const courseOut = eased(frame, 158, 186);
  const courseOpacity = courseIn * (1 - courseOut);
  const courseY = (1 - courseIn) * 10 - courseOut * 12;
  const graphDim = courseOpacity * 0.42;
  const graphScale = 1 - courseOpacity * 0.045;
  const graphY = courseOpacity * 10;

  return (
    <AbsoluteFill
      style={{
        background: '#07060b',
        color: '#ededed',
        fontFamily,
        overflow: 'hidden',
      }}
    >
      <AbsoluteFill style={{opacity: 0.4}}>
        <OffthreadVideo
          src={staticFile('assets/DarkVeil-bg.mp4')}
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
          muted
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 20%, rgba(7,6,11,0.6) 70%)',
        }}
      />

      <AbsoluteFill
        style={{
          opacity: 1,
          transform: `translateY(${graphY}px) scale(${graphScale})`,
          filter: `brightness(${1 - graphDim}) saturate(${1 - courseOpacity * 0.22})`,
        }}
      >
        <RiskGraphHero
          frame={graphFrame}
          fps={fps}
          focusProgress={0}
          disableCardTilt
          layoutFrameOverride={frame < 160 ? undefined : 86}
          disableLightMode
          fadeAreaOnRiskDrop
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          opacity: courseOpacity,
          transform: `translateY(${courseY}px)`,
          filter: `drop-shadow(0 ${36 + courseIn * 12}px ${70 + courseIn * 34}px rgba(0,0,0,${0.2 + courseIn * 0.24}))`,
        }}
      >
        <CourseOverviewLayer
          frame={courseFrame}
          fps={fps}
          disableCardTilt
          originOverride={{left: 578, top: 390, width: 444, height: 220}}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

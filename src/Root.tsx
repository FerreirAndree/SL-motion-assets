import {Composition} from 'remotion';
import {F1CampaignCommandCenter} from './f1/F1CampaignCommandCenter';
import {F1CampaignCommandCenterShort} from './f1/F1CampaignCommandCenterShort';
import {F2TrainingMomentum} from './f2/F2TrainingMomentum';
import {F2TrainingMomentumSlim} from './f2/F2TrainingMomentumSlim';

export const Root = () => {
  return (
    <>
      <Composition
        id="F1CampaignCommandCenter"
        component={F1CampaignCommandCenter}
        durationInFrames={585}
        fps={30}
        width={1600}
        height={1000}
      />
      <Composition
        id="F1CampaignCommandCenterShort"
        component={F1CampaignCommandCenterShort}
        durationInFrames={501}
        fps={30}
        width={1600}
        height={1000}
      />
      <Composition
        id="F2TrainingMomentum"
        component={F2TrainingMomentum}
        durationInFrames={930}
        fps={30}
        width={1600}
        height={1000}
      />
      <Composition
        id="F2TrainingMomentumSlim"
        component={F2TrainingMomentumSlim}
        durationInFrames={228}
        fps={30}
        width={1600}
        height={1000}
      />
    </>
  );
};

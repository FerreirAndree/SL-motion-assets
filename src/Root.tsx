import {Composition} from 'remotion';
import {F1CampaignCommandCenter} from './f1/F1CampaignCommandCenter';

export const Root = () => {
  return (
    <Composition
      id="F1CampaignCommandCenter"
      component={F1CampaignCommandCenter}
      durationInFrames={585}
      fps={30}
      width={1600}
      height={1000}
    />
  );
};

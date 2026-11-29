import React from "react";
import { Composition, registerRoot } from "remotion";
import {
  SunglassesSpyShort,
  SUNGLASSES_SPY_FRAMES,
} from "./videos/sunglasses-spy/SunglassesSpyShort";

export const EntrySunglassesSpy: React.FC = () => (
  <Composition
    id="SunglassesSpyShort"
    component={SunglassesSpyShort}
    durationInFrames={SUNGLASSES_SPY_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(EntrySunglassesSpy);

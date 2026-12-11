import React from "react";
import { Composition, registerRoot } from "remotion";
import {
  BenavidezScaleShort,
  BENAVIDEZ_SCALE_FRAMES,
} from "./videos/benavidez-scale/BenavidezScaleShort";

export const EntryBenavidezScale: React.FC = () => (
  <Composition
    id="BenavidezScaleShort"
    component={BenavidezScaleShort}
    durationInFrames={BENAVIDEZ_SCALE_FRAMES}
    fps={30}
    width={1440}
    height={2560}
  />
);

registerRoot(EntryBenavidezScale);

import React from "react";
import { Composition, registerRoot } from "remotion";
import {
  MasvidalKneeShort,
  MASVIDAL_KNEE_FRAMES,
} from "./videos/masvidal-knee/MasvidalKneeShort";

export const EntryMasvidalKnee: React.FC = () => (
  <Composition
    id="MasvidalKneeShort"
    component={MasvidalKneeShort}
    durationInFrames={MASVIDAL_KNEE_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(EntryMasvidalKnee);

import React from "react";
import { Composition, registerRoot } from "remotion";
import {
  HoneybeePovShort,
  HONEYBEE_POV_FRAMES,
} from "./videos/honeybee-pov/HoneybeePovShort";

export const EntryHoneybeePov: React.FC = () => (
  <Composition
    id="HoneybeePovVideo"
    component={HoneybeePovShort}
    durationInFrames={HONEYBEE_POV_FRAMES}
    fps={30}
    width={1920}
    height={1080}
  />
);

registerRoot(EntryHoneybeePov);

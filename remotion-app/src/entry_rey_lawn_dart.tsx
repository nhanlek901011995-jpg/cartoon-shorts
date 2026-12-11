import React from "react";
import { Composition, registerRoot } from "remotion";
import {
  ReyLawnDartShort,
  REY_LAWN_DART_FRAMES,
} from "./videos/rey-lawn-dart/ReyLawnDartShort";

export const EntryReyLawnDart: React.FC = () => (
  <Composition
    id="ReyLawnDartShort"
    component={ReyLawnDartShort}
    durationInFrames={REY_LAWN_DART_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(EntryReyLawnDart);

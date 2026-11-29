import { registerRoot } from "remotion";
import React from "react";
import { Composition } from "remotion";
import { FuryUsykShort, FURY_USYK_FRAMES } from "./videos/fury-usyk/FuryUsyk";

const FuryUsykRoot: React.FC = () => (
  <Composition
    id="FuryUsykShort"
    component={FuryUsykShort}
    durationInFrames={FURY_USYK_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(FuryUsykRoot);

import React from "react";
import { Composition, registerRoot } from "remotion";
import { WarrenBuffettShort, WARREN_BUFFETT_FRAMES } from "./videos/warren-buffett/WarrenBuffettShort";

export const EntryWarrenBuffett: React.FC = () => (
  <Composition
    id="WarrenBuffettShort"
    component={WarrenBuffettShort}
    durationInFrames={WARREN_BUFFETT_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(EntryWarrenBuffett);

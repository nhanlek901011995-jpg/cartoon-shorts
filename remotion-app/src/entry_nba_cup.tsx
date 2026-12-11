import React from "react";
import { Composition, registerRoot } from "remotion";
import { NbaCupShort, NBA_CUP_FRAMES } from "./videos/nba-cup/NbaCupShort";

export const EntryNbaCup: React.FC = () => (
  <Composition
    id="NbaCupShort"
    component={NbaCupShort}
    durationInFrames={NBA_CUP_FRAMES}
    fps={30}
    width={1440}
    height={2560}
  />
);

registerRoot(EntryNbaCup);

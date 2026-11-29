// WarGames-only entry: isolates bundle from other in-progress shorts in src/index.ts
import React from "react";
import { Composition, registerRoot } from "remotion";
import { WarGamesShort, WARGAMES_FRAMES } from "./videos/wargames/WarGamesShort";

const Entry: React.FC = () => (
  <Composition
    id="WarGamesShort"
    component={WarGamesShort}
    durationInFrames={WARGAMES_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(Entry);

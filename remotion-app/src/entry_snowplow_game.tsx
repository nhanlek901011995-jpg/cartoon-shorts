import React from "react";
import { Composition, registerRoot } from "remotion";
import {
  SnowplowGameShort,
  SNOWPLOW_GAME_FRAMES,
} from "./videos/snowplow-game/SnowplowGameShort";

export const EntrySnowplowGame: React.FC = () => (
  <Composition
    id="SnowplowGameShort"
    component={SnowplowGameShort}
    durationInFrames={SNOWPLOW_GAME_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(EntrySnowplowGame);

// Isolated entry for ChristmasBanShort so parallel builds on other shorts cannot break its bundle.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { ChristmasBanShort, CHRISTMAS_BAN_FRAMES } from "./videos/christmas-ban/ChristmasBanShort";

const Entry: React.FC = () => (
  <Composition
    id="ChristmasBanShort"
    component={ChristmasBanShort}
    durationInFrames={CHRISTMAS_BAN_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(Entry);

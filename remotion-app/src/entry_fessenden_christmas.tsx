// Isolated entry for FessendenChristmasShort so parallel builds cannot break its bundle.
import React from "react";
import { Composition, registerRoot } from "remotion";
import {
  FessendenChristmasShort,
  FESSENDEN_CHRISTMAS_FRAMES,
} from "./videos/fessenden-christmas/FessendenChristmasShort";

const Entry: React.FC = () => (
  <Composition
    id="FessendenChristmasShort"
    component={FessendenChristmasShort}
    durationInFrames={FESSENDEN_CHRISTMAS_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(Entry);

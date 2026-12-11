// Themistocles-only entry: isolates bundle from other in-progress shorts in src/index.ts
import React from "react";
import { Composition, registerRoot } from "remotion";
import { ThemistoclesShort, THEMISTOCLES_FRAMES } from "./videos/themistocles/ThemistoclesShort";

const Entry: React.FC = () => (
  <Composition
    id="ThemistoclesShort"
    component={ThemistoclesShort}
    durationInFrames={THEMISTOCLES_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(Entry);

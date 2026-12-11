import React from "react";
import { Composition, registerRoot } from "remotion";
import { RickClipsCharTest } from "./sandboxes/rickclips_char/RickClipsCharTest";

const Entry: React.FC = () => (
  <Composition
    id="RickClipsCharTest"
    component={RickClipsCharTest}
    durationInFrames={60}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(Entry);

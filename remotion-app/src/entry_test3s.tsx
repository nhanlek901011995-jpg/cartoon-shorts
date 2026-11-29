import React from "react";
import { Composition, registerRoot } from "remotion";
import { Test3s } from "./sandboxes/phase_test/Test3s";

const Entry: React.FC = () => (
  <Composition
    id="PhaseTest3s"
    component={Test3s}
    durationInFrames={90}
    fps={30}
    width={720}
    height={1280}
  />
);

registerRoot(Entry);

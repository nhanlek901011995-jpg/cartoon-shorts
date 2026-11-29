// Standalone entry so Apollo stills render even while another composition in Root.tsx is mid-edit.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Apollo8, APOLLO8_FRAMES } from "../../videos/apollo8/Apollo8";

const Root: React.FC = () => (
  <Composition id="Apollo8" component={Apollo8} durationInFrames={APOLLO8_FRAMES} fps={30} width={1080} height={1920} />
);

registerRoot(Root);

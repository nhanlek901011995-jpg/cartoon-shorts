// Bastogne-only entry: the shared src/index.ts also registers shorts that may be mid-build in another
// session, and one unresolved import there takes the whole bundle down for everyone.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { BastogneShort, BASTOGNE_FRAMES } from "./videos/bastogne/Bastogne";

const Entry: React.FC = () => (
  <Composition id="BastogneShort" component={BastogneShort} durationInFrames={BASTOGNE_FRAMES} fps={30} width={1080} height={1920} />
);

registerRoot(Entry);

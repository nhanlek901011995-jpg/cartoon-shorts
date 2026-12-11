import React from "react";
import { Composition, registerRoot } from "remotion";
import { JaMorantSnacksShort, JA_MORANT_SNACKS_FRAMES } from "./videos/ja-morant-snacks/JaMorantSnacksShort";

export const EntryJaMorantSnacks: React.FC = () => (
  <Composition
    id="JaMorantSnacksShort"
    component={JaMorantSnacksShort}
    durationInFrames={JA_MORANT_SNACKS_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(EntryJaMorantSnacks);

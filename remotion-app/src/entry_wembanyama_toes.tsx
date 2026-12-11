import React from "react";
import { Composition, registerRoot } from "remotion";
import { WembanyamaToesShort, WEMBANYAMA_TOES_FRAMES } from "./videos/wembanyama-toes/WembanyamaToesShort";

export const EntryWembanyamaToes: React.FC = () => (
  <Composition
    id="WembanyamaToesShort"
    component={WembanyamaToesShort}
    durationInFrames={WEMBANYAMA_TOES_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(EntryWembanyamaToes);

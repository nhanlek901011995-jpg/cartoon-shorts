import React from "react";
import { Composition, registerRoot } from "remotion";
import {
  CieslakCashbagShort,
  CIESLAK_CASHBAG_FRAMES,
} from "./videos/cieslak-cashbag/CieslakCashbagShort";

export const EntryCieslakCashbag: React.FC = () => (
  <Composition
    id="CieslakCashbagShort"
    component={CieslakCashbagShort}
    durationInFrames={CIESLAK_CASHBAG_FRAMES}
    fps={30}
    width={1440}
    height={2560}
  />
);

registerRoot(EntryCieslakCashbag);

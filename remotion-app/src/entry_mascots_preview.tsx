import React from "react";
import { Composition, registerRoot } from "remotion";
import { MascotsPreview } from "./videos/_shared/mascots/MascotsPreview";
import { MascotsSpinDemo } from "./videos/_shared/mascots/MascotsSpinDemo";
import { MascotsTestRig, mascotTestSchema } from "./videos/_shared/mascots/MascotsTestRig";
import { MascotsTurnaround } from "./videos/_shared/mascots/MascotsTurnaround";

const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MascotsTest"
        component={MascotsTestRig}
        schema={mascotTestSchema}
        defaultProps={{
          character: "both",
          viewMode: "interactive",
          torsoTurn: 0,
          headFollowRatio: 1,
          headTurnOffset: 0,
          clothesOnCylinder: true,
          lightAngle: -45,
          expression: "happy",
          showDebugGrid: true,
          autoAnimate360: true,
        }}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Mascots4PanelTurnaround"
        component={MascotsTestRig}
        schema={mascotTestSchema}
        defaultProps={{
          character: "both",
          viewMode: "turnaround_4panel",
          torsoTurn: 0,
          headFollowRatio: 1,
          headTurnOffset: 0,
          clothesOnCylinder: true,
          lightAngle: -45,
          expression: "happy",
          showDebugGrid: false,
          autoAnimate360: false,
        }}
        durationInFrames={30}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="MascotsSpinDemo"
        component={MascotsSpinDemo}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="MascotsTurnaround"
        component={MascotsTurnaround}
        durationInFrames={30}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="MascotsPreview"
        component={MascotsPreview}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};

registerRoot(RemotionRoot);

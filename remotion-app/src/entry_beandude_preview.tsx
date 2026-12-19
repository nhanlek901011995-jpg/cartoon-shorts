import React from "react";
import { Composition, registerRoot } from "remotion";
import { BeanDudeSpinDemo } from "./videos/_shared/mascots/BeanDudePreview";

const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="BeanDude2D-360"
      component={BeanDudeSpinDemo}
      durationInFrames={360}
      fps={30}
      width={1080}
      height={1080}
    />
  </>
);

registerRoot(RemotionRoot);

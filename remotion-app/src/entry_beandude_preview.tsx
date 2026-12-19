import React from "react";
import { Composition, registerRoot } from "remotion";
import { BeanDudeSpinDemo } from "./videos/_shared/mascots/BeanDudePreview";
import {
  MASCOT_LIGHT_DEMO_DEFAULTS,
  MascotPlane3DDemo,
  mascotLightDemoSchema,
} from "./videos/_shared/mascots/MascotPlane3DDemo";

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
    <Composition
      id="BeanCharacter3D-LightDemo"
      component={MascotPlane3DDemo}
      schema={mascotLightDemoSchema}
      defaultProps={MASCOT_LIGHT_DEMO_DEFAULTS}
      durationInFrames={180}
      fps={30}
      width={1280}
      height={720}
    />
  </>
);

registerRoot(RemotionRoot);

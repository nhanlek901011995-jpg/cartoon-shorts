import React from "react";
import { Composition, registerRoot } from "remotion";
import { BeanDudeSpinDemo } from "./videos/_shared/mascots/BeanDudePreview";
import {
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
      defaultProps={{
        autoOrbit: false,
        camera: {
          yawDeg: -10,
          height: 2.15,
          distance: 5.4,
        },
        warmLamp: {
          intensity: 10,
          color: "#FF9B42",
          x: 0.3,
          y: 1.8,
          z: 1.4,
        },
        sunLight: {
          intensity: 1.9,
          x: -4.2,
        },
        cyanRim: {
          intensity: 7,
          color: "#46E5FF",
          x: 2.8,
        },
        room: {
          ambient: 0.45,
          normalStrength: 0.9,
        },
      }}
      durationInFrames={180}
      fps={30}
      width={1280}
      height={720}
    />
  </>
);

registerRoot(RemotionRoot);

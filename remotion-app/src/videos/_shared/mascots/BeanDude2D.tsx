import React from "react";
import { BeanCharacter2D } from "./BeanCharacter2D";
import { Mascot2DProps } from "./types";

/** Backward-compatible wrapper around the canonical `BeanCharacter2D` rig (`kitchenGuy` preset). */
export const BeanDude2D: React.FC<Mascot2DProps> = (props) => (
  <BeanCharacter2D preset="kitchenGuy" {...props} />
);

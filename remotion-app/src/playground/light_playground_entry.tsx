import React from "react";
import { createRoot } from "react-dom/client";
import { LightPlayground } from "./LightPlayground";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<LightPlayground />);
}

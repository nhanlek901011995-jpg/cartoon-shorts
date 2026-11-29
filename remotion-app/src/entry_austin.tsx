// Austin Beer Truck-only entry: the shared src/index.ts also registers shorts that may be mid-build in another
// session, and one unresolved import there takes the whole bundle down for everyone.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { AustinBeerTruckShort, AUSTIN_BEER_TRUCK_FRAMES } from "./videos/austin-beer-truck/AustinBeerTruckShort";

const Entry: React.FC = () => (
  <Composition
    id="AustinBeerTruckShort"
    component={AustinBeerTruckShort}
    durationInFrames={AUSTIN_BEER_TRUCK_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(Entry);

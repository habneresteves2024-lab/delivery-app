import React from "react";
import { Composition, registerRoot } from "remotion";
import { Title } from "./Title";
registerRoot(() => (
  <Composition id="Title" component={Title} durationInFrames={420} fps={60} width={1920} height={1080}
    defaultProps={{ word: "PUS", accent: "5.6", caption: "a short test." }} />
));

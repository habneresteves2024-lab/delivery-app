// Every *.demo.jsx in this folder exports `demos = [{id, component, durationInFrames}]`.
const ctx = import.meta.webpackContext('./', {recursive: false, regExp: /\.demo\.jsx$/});
export const demos = ctx.keys().flatMap((k) => ctx(k).demos ?? []);

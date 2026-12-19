// A child may save a session with or without a file, or none at all.
// A later session frame replaces the whole pair, not just the id.
let phase = "live";
let saved = "none";
let id = "none";
let file = false;
let paragraph = false;
export function saveWithFile() {
  if (phase === "live") saved = "withFile";
}
export function saveIdOnly() {
  if (phase === "live") saved = "idOnly";
}
export function stop() {
  if (phase === "live") phase = "stopped";
}
export function start() {
  if (phase !== "stopped") return;
  id = saved;
  file = saved === "withFile";
  paragraph = id === "none";
  phase = "started";
}
export const matchingSession = () =>
  phase !== "started" || (id === saved && file === (saved === "withFile"));
export const freshOnly = () => phase !== "started" || paragraph === (saved === "none");

// The original child answered one parented prompt. A second and third are queued.
// A replacement can start either before or after a queued prompt is withdrawn.
let child = "original";
let session = false;
let left = 2;
let delivered = 0;
let pending = false;
let paragraphs = 0;
export function saveSession() {
  if (child === "original") session = true;
}
export function stop() {
  if (child !== "original" || left === 0) return;
  child = "stopped";
  delivered = 0;
}
export function launch() {
  if (child !== "stopped" || left === 0) return;
  pending = !session;
  child = "replacement";
}
export function cancelBeforeDispatch() {
  if (left > 0) left--;
}
export function dispatch() {
  if (child === "stopped" || left === 0) return;
  if (pending) paragraphs++;
  pending = false;
  delivered++;
  left--;
}
export const oncePerFreshChild = () =>
  paragraphs === (child === "replacement" && !session && delivered > 0 ? 1 : 0);
export const retainedUntilDispatch = () =>
  child !== "replacement" || session || delivered > 0 || pending;

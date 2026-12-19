// A running turn and one queued follow-up. An interrupt may lose to normal
// completion. The process can outlive the last turn until the host reaps it.
let thread = "open";
let first = "running";
let second = "queued";
let interrupt = false;
let retracted = false;
let child = true;

export function interruptFirst() {
  if (first === "running") interrupt = true;
}
export function acknowledgeInterrupt() {
  if (interrupt && first === "running") first = "interrupted";
}
export function finishFirst() {
  if (first === "running") first = "done";
}
export function retract() {
  if (second !== "queued") return;
  second = "canceled";
  retracted = true;
}
export function dispatch() {
  if (thread !== "open" || first === "running" || second !== "queued") return;
  second = "running";
}
export function finishSecond() {
  if (second === "running") second = "done";
}
export function forceClose() {
  if (thread !== "open") return;
  thread = "closing";
  if (second === "queued") second = "canceled";
}
export function stopRunning() {
  if (thread !== "closing") return;
  if (first === "running") first = "interrupted";
  if (second === "running") second = "interrupted";
}
export function reap() {
  if (thread === "closing" && first !== "running" && second !== "running") child = false;
}
export function acknowledgeClose() {
  if (thread === "closing" && !child) thread = "closed";
}
export const serial = () => first !== "running" || second !== "running";
export const withdrawalWins = () => !retracted || second === "canceled";
export const closedIsQuiet = () =>
  thread !== "closed" || (!child && first !== "running" && second !== "running" && second !== "queued");

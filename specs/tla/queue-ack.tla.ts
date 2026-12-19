// Middle turn of three. The first has ended; the third is queued locally.
// An agent-side queued ack still reserves the wire for the middle turn.
let middle = "awaiting";
let third = "queued";
let accepted = false;
let settled = false;
let canceled = false;

export function accept() {
  if (middle !== "awaiting") return;
  accepted = true;
  middle = "active";
}
export function defer() {
  if (middle !== "awaiting") return;
  accepted = true;
  middle = "queued";
}
export function reject() {
  if (middle !== "awaiting") return;
  settled = true;
  middle = "rejected";
}
function finish(previous: boolean) {
  if (!accepted || previous) return;
  if (accepted && !previous) settled = true;
  middle = "ended";
}
export function taggedLate() {
  finish(true);
}
export function untagged() {
  finish(false);
}
export function retract() {
  if (third !== "queued") return;
  canceled = true;
  third = "retracted";
}
export function dispatch() {
  if (third !== "queued") return;
  if (middle !== "ended" && middle !== "rejected") return;
  third = "running";
}
export const exclusive = () => third !== "running" || (settled && !canceled);
export const complete = () =>
  (middle === "ended" || middle === "rejected") === settled;

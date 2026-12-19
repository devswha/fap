// The previous turn has ended. The next prompt is on the wire.
let phase = "waiting";
let accepted = false;
let wrote = false;
let stale = false;

function ack(matches: boolean, status: string) {
  if (phase !== "waiting" || !matches) return;
  if (status === "active" || status === "queued") {
    accepted = matches;
    phase = "open";
  } else phase = "rejected";
}
export function active() {
  ack(true, "active");
}
export function queued() {
  ack(true, "queued");
}
export function reject() {
  ack(true, "rejected");
}
export function otherAck() {
  ack(false, "active");
}

function receive(tag: string, terminal: boolean) {
  if (phase !== "open" || tag === "previous") return;
  if (tag === "previous" || !accepted) stale = true;
  if (terminal) phase = "ended";
  else wrote = true;
}
export function oldText() {
  receive("previous", false);
}
export function oldEnd() {
  receive("previous", true);
}
export function untaggedText() {
  receive("none", false);
}
export function untaggedEnd() {
  receive("none", true);
}
export function currentEnd() {
  receive("current", true);
}

export const owned = () => !stale && (!wrote || accepted);
export const matched = () =>
  accepted === (phase === "open" || phase === "ended");

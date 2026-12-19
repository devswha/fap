// One request. Count writes to the transport, not acknowledgements.
let phase = "new";
let route = "pipe";
let op = "read";
let attempts = 0;
let generation = 1;

export function chooseWrite() {
  if (phase === "new") op = "write";
}
export function choosePerCall() {
  if (phase === "new") route = "perCall";
}
export function failBeforeSend() {
  if (phase === "new") phase = "notReached";
}
export function send() {
  if (phase !== "new" && phase !== "redialed") return;
  attempts++;
  phase = "sent";
}
export function answer() {
  if (phase === "sent") phase = "answered";
}
export function loseReply() {
  if (phase !== "sent") return;
  if (op === "read" && route === "pipe" && attempts === 1) {
    phase = "retry";
    return;
  }
  phase = op === "write" ? "unknown" : "unanswered";
}
export function redial() {
  if (phase !== "retry") return;
  generation++;
  phase = "redialed";
}
export const noDuplicateWrite = () => op !== "write" || attempts <= 1;
export const perCallIsSingleShot = () => route !== "perCall" || attempts <= 1;
export const freshPipe = () => attempts <= generation && generation <= 2;
export const notReachedIsUnsent = () => phase !== "notReached" || attempts === 0;
export const uncertainWrite = () => op !== "write" || phase !== "unanswered";

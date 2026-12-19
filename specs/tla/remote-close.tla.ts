// After a lost reply the host can still dispatch the in-flight write. Losing
// the link does not recall the request or grant the client a second send.
let host = "open";
let caller = "ready";
let request = "absent";
let publications = 0;
let atClose = 0;
let queued = false;

export function send() {
  if (caller !== "ready") return;
  caller = "waiting";
  request = "inFlight";
}
export function loseLink() {
  if (caller === "waiting") caller = "unknown";
}
export function validate() {
  if (request !== "inFlight") return;
  request = host === "open" ? "validated" : "refused";
}
export function publish() {
  if (request !== "validated") return;
  if (host !== "open") {
    request = "refused";
    return;
  }
  publications++;
  queued = true;
  request = "accepted";
}
export function receive() {
  if (caller !== "waiting") return;
  if (request === "refused" || request === "accepted") caller = request;
}
export function forceClose() {
  if (host !== "open") return;
  atClose = publications;
  host = "closing";
}
export function cancelQueue() {
  if (host === "closing") queued = false;
}
export function acknowledgeClose() {
  if (host === "closing" && !queued) host = "closed";
}
export const noLatePublication = () => host === "open" || publications === atClose;
export const archivedQueueEmpty = () => host !== "closed" || !queued;
export const receiptBacked = () => caller !== "accepted" || publications === 1;
export const refusalIsClean = () => caller !== "refused" || publications === 0;

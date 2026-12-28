import type { Tables } from "./supabase/database.types";

export type Reading = Pick<
  Tables<"telemetry">,
  "recorded_at" | "lat" | "lng" | "heading" | "speed" | "battery" | "turbidity" | "mode"
>;
export type CommandType = "stop" | "start";
export type CommandRow = Tables<"commands">;

/** The last command tapped on this phone, from the tap until the boat's answer. */
export type SentCommand = {
  type: CommandType;
  sentAt: number;
  id?: number;
  status: "sending" | "unsent" | "pending" | "received" | "done" | "failed" | "expired";
  note?: string | null;
};

export const READING_COLUMNS = "recorded_at, lat, lng, heading, speed, battery, turbidity, mode";
export const TRACK_POINTS = 360; // half an hour of path on the map
export const LIVE_FOR = 15; // seconds without a reading before the boat counts as lost
export const ANSWER_WITHIN = 10; // seconds to wait for the boat before warning
export const LOW_BATTERY = 25; // percent

const time = (reading: Reading) => Date.parse(reading.recorded_at);

/** Adds a reading to the path. Readings saved while the boat was offline arrive late, so sort them in. */
export function addReading(track: Reading[], reading: Reading): Reading[] {
  const last = track.at(-1);
  if (!last || time(reading) > time(last)) return [...track, reading].slice(-TRACK_POINTS);
  if (track.some((point) => time(point) === time(reading))) return track;
  return [...track, reading].sort((a, b) => time(a) - time(b)).slice(-TRACK_POINTS);
}

export const secondsSince = (reading: Reading, now: number) => Math.max(0, (now - time(reading)) / 1000);

export type Link = { state: "waiting" | "live" | "lost" | "offline"; text: string };

export function describeLink(last: Reading | undefined, now: number, phoneOnline: boolean): Link {
  if (!phoneOnline) return { state: "offline", text: "Your phone is offline" };
  if (!last) return { state: "waiting", text: "Waiting for the first reading" };
  const age = secondsSince(last, now);
  if (age < LIVE_FOR) return { state: "live", text: "Live" };
  return { state: "lost", text: `Last seen ${ago(age)}` };
}

export function ago(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)} s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)} h ago`;
  const days = Math.floor(seconds / 86_400);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

/** Turns the short way round: from 350 to 10 degrees is 20 degrees, not 340. */
export function turnTo(shown: number, heading: number): number {
  return shown + (((((heading - shown) % 360) + 540) % 360) - 180);
}

export const isOpen = (command: SentCommand | null) => command?.status === "pending" || command?.status === "received";

/** Offers Start only when the boat itself says it has stopped. In every other case, Stop. */
export function nextCommand(last: Reading | undefined, command: SentCommand | null): CommandType {
  const starting = command?.type === "start" && isOpen(command);
  return last?.mode === "STOPPED" && !starting ? "start" : "stop";
}

/** Applies news from the database, ignoring older commands and ones already finished. */
export function updateCommand(current: SentCommand | null, row: CommandRow): SentCommand | null {
  if (!current || current.id !== row.id || !isOpen(current)) return current;
  if (current.status === "received" && row.status === "pending") return current;
  return { ...current, status: row.status as SentCommand["status"], note: row.note };
}

export function describeCommand(command: SentCommand | null, now: number): { text: string; warn: boolean } {
  if (!command) return { text: "", warn: false };
  const stop = command.type === "stop";
  const name = stop ? "Stop" : "Start";
  const ok = (text: string) => ({ text, warn: false });
  const warn = (text: string) => ({ text, warn: true });

  switch (command.status) {
    case "sending":
      return ok(`Sending ${name}...`);
    case "unsent":
      return warn(`Could not confirm that ${name} was sent. Check your internet and try again.`);
    case "done":
      return ok(stop ? "The boat confirmed: stopped" : "The boat confirmed: moving");
    case "failed":
      return warn(`The boat could not do it: ${command.note ?? "unknown reason"}`);
    case "expired":
      return warn(`${name} was canceled because the boat was offline.`);
    default:
      if (now - command.sentAt > ANSWER_WITHIN * 1000) return warn(`${name} sent, but the boat has not answered.`);
      return ok(command.status === "received" ? "The boat received it..." : `${name} sent. Waiting for the boat...`);
  }
}

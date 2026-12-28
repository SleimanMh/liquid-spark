import { describe, expect, it } from "vitest";
import {
  addReading,
  ago,
  describeCommand,
  describeLink,
  nextCommand,
  turnTo,
  updateCommand,
  type CommandRow,
  type Reading,
  type SentCommand,
} from "./boat";

const T0 = Date.parse("2027-05-20T10:00:00Z");
const reading = (second: number, more: Partial<Reading> = {}): Reading => ({
  recorded_at: new Date(T0 + second * 1000).toISOString(),
  lat: 33.5692,
  lng: 35.6942,
  heading: 90,
  speed: 1.2,
  battery: 80,
  turbidity: 15,
  mode: "SEARCH",
  ...more,
});
const sent = (more: Partial<SentCommand> = {}): SentCommand => ({
  type: "stop",
  id: 7,
  sentAt: T0,
  status: "pending",
  ...more,
});
const row = (more: Partial<CommandRow> = {}) => ({ id: 7, status: "done", note: null, ...more }) as CommandRow;

describe("addReading", () => {
  it("adds a new reading at the end", () => {
    expect(addReading([reading(0)], reading(5))).toHaveLength(2);
  });
  it("sorts in readings that arrive late", () => {
    const track = addReading([reading(0), reading(10)], reading(5));
    expect(track.map((r) => (Date.parse(r.recorded_at) - T0) / 1000)).toEqual([0, 5, 10]);
  });
  it("ignores a reading it already has, however the time is written", () => {
    const again = { ...reading(0), recorded_at: "2027-05-20T10:00:00.000+00:00" };
    expect(addReading([reading(0), reading(5)], again)).toHaveLength(2);
  });
  it("keeps the last 360 readings", () => {
    let track: Reading[] = [];
    for (let i = 0; i < 400; i++) track = addReading(track, reading(i * 5));
    expect(track).toHaveLength(360);
    expect(track.at(-1)).toEqual(reading(399 * 5));
  });
});

describe("describeLink", () => {
  it("is live until 15 seconds without a reading", () => {
    expect(describeLink(reading(0), T0 + 14_000, true).state).toBe("live");
    expect(describeLink(reading(0), T0 + 15_000, true)).toEqual({ state: "lost", text: "Last seen 15 s ago" });
  });
  it("blames the phone when the phone is offline", () => {
    expect(describeLink(reading(0), T0, false).state).toBe("offline");
  });
  it("waits when there is no reading yet", () => {
    expect(describeLink(undefined, T0, true).state).toBe("waiting");
  });
  it.each([
    [59, "59 s ago"],
    [60, "1 min ago"],
    [7200, "2 h ago"],
    [86_400, "1 day ago"],
    [200_000, "2 days ago"],
  ])("writes %i seconds as %s", (seconds, text) => expect(ago(seconds)).toBe(text));
});

describe("turnTo", () => {
  it("turns the short way round", () => {
    expect(turnTo(350, 10)).toBe(370);
    expect(turnTo(10, 350)).toBe(-10);
    expect(turnTo(-370, 0)).toBe(-360);
  });
});

describe("nextCommand", () => {
  it("offers Stop when nothing is known about the boat", () => {
    expect(nextCommand(undefined, null)).toBe("stop");
  });
  it("offers Start only when the boat says it has stopped", () => {
    expect(nextCommand(reading(0), sent({ status: "done" }))).toBe("stop");
    expect(nextCommand(reading(0, { mode: "STOPPED" }), null)).toBe("start");
  });
  it("offers Stop again while a Start is on its way", () => {
    expect(nextCommand(reading(0, { mode: "STOPPED" }), sent({ type: "start" }))).toBe("stop");
  });
});

describe("updateCommand", () => {
  it("follows the command to done", () => {
    expect(updateCommand(sent(), row())?.status).toBe("done");
  });
  it("ignores other commands, late news and news after the end", () => {
    expect(updateCommand(sent(), row({ id: 6 }))?.status).toBe("pending");
    expect(updateCommand(sent({ status: "received" }), row({ status: "pending" }))?.status).toBe("received");
    expect(updateCommand(sent({ status: "done" }), row({ status: "received" }))?.status).toBe("done");
    expect(updateCommand(null, row())).toBeNull();
  });
});

describe("describeCommand", () => {
  it("warns when the boat does not answer within 10 seconds", () => {
    expect(describeCommand(sent(), T0 + 9_000).warn).toBe(false);
    expect(describeCommand(sent(), T0 + 11_000)).toEqual({
      text: "Stop sent, but the boat has not answered.",
      warn: true,
    });
  });
  it("never claims a command was sent when that is unknown", () => {
    expect(describeCommand(sent({ status: "unsent" }), T0).text).toContain("Could not confirm");
  });
});

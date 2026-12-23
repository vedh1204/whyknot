import { describe, expect, it } from "vitest";
import { createPace } from "./pace";

const feed = (p: ReturnType<typeof createPace>, ms: number, frames: number) => {
  for (let i = 0; i < frames; i++) p.frame(ms);
  return p.sharpness;
};

describe("matching quality to the device", () => {
  it("leaves a fast device alone", () => expect(feed(createPace(2), 16, 500)).toBe(2));
  it("draws fewer pixels when that makes frames faster, until it's smooth", () => {
    const p = createPace(2);
    for (let i = 0; i < 600; i++) p.frame(10 + 9 * p.sharpness * p.sharpness);
    expect(p.sharpness).toBeLessThan(1.3);
    expect(p.sharpness).toBeGreaterThanOrEqual(0.75);
  });
  it("puts the quality back when drawing less didn't help, such as a 30 Hz screen", () => expect(feed(createPace(2), 33, 600)).toBe(2));
  it("ignores one long pause", () => {
    const p = createPace(2);
    feed(p, 16, 60);
    p.frame(4000);
    expect(feed(p, 16, 60)).toBe(2);
  });
});

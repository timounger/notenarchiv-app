/**
 * Tests for the playback rules of the feed's video player.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  PLAYER,
  mustGoSilent,
  playerStill,
  soundAllowedAtStart,
} from "./playback";

describe("playerStill", () => {
  it("leaves a playing or finished player alone", () => {
    expect(playerStill(PLAYER.playing, true, true)).toBe("moving");
    expect(playerStill(PLAYER.ended, true, true)).toBe("moving");
  });

  it("waits while a video that already played is loading", () => {
    expect(playerStill(PLAYER.buffering, true, true)).toBe("moving");
  });

  it("counts a player that has not answered yet as loading", () => {
    expect(playerStill(-1, false, false)).toBe("loading");
  });

  it("counts a first start still loading as loading", () => {
    expect(playerStill(PLAYER.buffering, false, true)).toBe("loading");
  });

  it("counts a ready player that does not play as standing", () => {
    expect(playerStill(-1, false, true)).toBe("standing");
    expect(playerStill(PLAYER.paused, true, true)).toBe("standing");
    expect(playerStill(PLAYER.cued, false, true)).toBe("standing");
  });
});

describe("mustGoSilent", () => {
  it("goes silent when a ready player keeps standing", () => {
    expect(mustGoSilent("standing", 2)).toBe(false);
    expect(mustGoSilent("standing", 3)).toBe(true);
  });

  it("gives a loading player much longer", () => {
    // Swiping fast lands on players still loading - not a blocked sound.
    expect(mustGoSilent("loading", 3)).toBe(false);
    expect(mustGoSilent("loading", 11)).toBe(false);
    expect(mustGoSilent("loading", 12)).toBe(true);
  });

  it("never silences a moving player", () => {
    expect(mustGoSilent("moving", 100)).toBe(false);
  });
});

describe("soundAllowedAtStart", () => {
  it("allows sound once the page was touched", () => {
    expect(soundAllowedAtStart({ hasBeenActive: true })).toBe(true);
  });

  it("starts silent before the first touch", () => {
    expect(soundAllowedAtStart({ hasBeenActive: false })).toBe(false);
  });

  it("starts silent where the browser cannot tell", () => {
    expect(soundAllowedAtStart(undefined)).toBe(false);
  });
});

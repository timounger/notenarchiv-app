/**
 * Tests for the demo's pieces.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import entries from "../../demo/catalog.json";
import { DEMO, demoCatalog } from "./demo";

describe("demo", () => {
  it("is off unless the build asks for it", () => {
    expect(DEMO).toBe(false);
  });

  it("has a video for every piece", async () => {
    const catalog = await demoCatalog();
    const ids = catalog?.songs.map((song) => song.id) ?? [];
    expect(ids).toHaveLength(Object.keys(entries).length);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id) => catalog?.videos[id] === undefined)).toEqual([]);
  });
});

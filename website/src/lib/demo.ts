/**
 * The public demo: the example club with a few pieces, without a database.
 *
 * @module
 * @remarks
 * Built with `NEXT_PUBLIC_DEMO=true` (see the "demo" job in github-ci.yml).
 * The pieces come from `demo/catalog.json` instead of Firebase; stars, likes
 * and comments stay in the visitor's browser, as in local mode. No club's
 * site is affected: without the flag the pieces are not even loaded.
 */
import { catalogOf, type Catalog } from "./catalog";

/** Whether this build is the public demo. */
export const DEMO = process.env.NEXT_PUBLIC_DEMO === "true";

/** Where a club reads how to set up its own archive. */
export const SETUP_GUIDE_URL =
  "https://github.com/timounger/notenarchiv-app/blob/main/docs/neuer-verein.md";

/** Name filled in for visitors who only want to look around. */
export const DEMO_NAME = { firstName: "Demo", lastName: "Gast" } as const;

/**
 * Loads the demo's pieces and videos.
 *
 * @returns the catalog, in the same shape the database holds it
 */
export async function demoCatalog(): Promise<Catalog | null> {
  const { default: entries } = await import("../../demo/catalog.json");
  return catalogOf(entries);
}

/**
 * Rules for when the feed's video player has to be nudged, and whether it
 * may start with sound.
 *
 * @module
 */

/** States the YouTube player reports; -1 is "not started yet". */
export const PLAYER = {
  ended: 0,
  playing: 1,
  paused: 2,
  buffering: 3,
  cued: 5,
} as const;

/**
 * How a player on screen is doing: playing (or done), still loading, or
 * ready but standing still.
 */
export type Stillness = "moving" | "loading" | "standing";

/**
 * Checks in a row a ready player may stand still before it is started
 * silently - then its sound is taken to be blocked until the first touch.
 */
const SILENT_AFTER_STANDING = 3;

/**
 * Checks in a row a player may keep loading before the same happens.
 *
 * @remarks
 * Much longer: swiping fast lands on players still loading, and silencing
 * the feed for those would ask for a touch again and again. Only a player
 * loading for this long is taken to be held up by a blocked sound.
 */
const SILENT_AFTER_LOADING = 12;

/**
 * How a player on screen is doing.
 *
 * @param state - the player state it last reported, -1 before any
 * @param started - whether this player has played at all yet
 * @param answered - whether the player has reported anything yet
 * @returns "moving" if it plays, finished, or loads on after having
 *   played; "loading" if it has not answered or not started yet; else
 *   "standing"
 */
export function playerStill(
  state: number,
  started: boolean,
  answered: boolean,
): Stillness {
  let result: Stillness = "standing";
  if (
    state === PLAYER.playing ||
    state === PLAYER.ended ||
    (state === PLAYER.buffering && started)
  ) {
    result = "moving";
  } else if (!answered || state === PLAYER.buffering) {
    result = "loading";
  }
  return result;
}

/**
 * Whether a player still not moving has to be started silently.
 *
 * @param stillness - how it is doing now
 * @param checks - how many checks in a row found it not moving
 * @returns true once it is taken to be held up by a blocked sound
 */
export function mustGoSilent(stillness: Stillness, checks: number): boolean {
  let limit = SILENT_AFTER_STANDING;
  if (stillness === "moving") {
    limit = Infinity;
  } else if (stillness === "loading") {
    limit = SILENT_AFTER_LOADING;
  }
  return checks >= limit;
}

/**
 * Whether the feed may start its first video with sound.
 *
 * @param activation - the browser's `navigator.userActivation`, if it has one
 * @returns true once the page was touched
 * @remarks
 * Browsers refuse to play a video with sound before the visitor touched the
 * page. A player loaded with sound then does not start at all - so before
 * the first touch the feed starts silent, and the first touch turns the
 * sound on. Without the browser saying, silent is the safe guess.
 */
export function soundAllowedAtStart(
  activation: { readonly hasBeenActive: boolean } | undefined,
): boolean {
  return activation?.hasBeenActive === true;
}

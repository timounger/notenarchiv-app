/**
 * Tells the visitor when stars are not shared with everybody.
 *
 * @module
 */
"use client";

import type { ReactElement } from "react";
import type { ArchiveMode } from "@/lib/archive-store";
import { DEMO, SETUP_GUIDE_URL } from "@/lib/demo";

/** The notice per mode; online and starting need none. */
const NOTICES: Readonly<Record<ArchiveMode, string | null>> = {
  starting: null,
  online: null,
  local: "Lokaler Modus - Bewertungen nur auf diesem Gerät",
  error: "Offline - Bewertungen nur auf diesem Gerät",
};

/**
 * Renders the notice, if the mode needs one.
 *
 * @param props - the archive's connection mode
 * @returns a small pill, or null; in the demo it links to the setup guide
 */
export function ModeNotice({
  mode,
}: {
  readonly mode: ArchiveMode;
}): ReactElement | null {
  const notice = NOTICES[mode];
  const pillClass =
    "w-full rounded-full bg-black/60 px-3 py-1 text-center text-xs text-amber-300 backdrop-blur sm:w-auto";
  let pill: ReactElement | null = null;

  if (DEMO) {
    pill = (
      <a
        href={SETUP_GUIDE_URL}
        target="_blank"
        rel="noreferrer"
        className={`${pillClass} block`}
      >
        Demo - <span className="underline">für den eigenen Verein nutzen</span>
      </a>
    );
  } else if (notice !== null) {
    pill = <span className={pillClass}>{notice}</span>;
  }
  return pill;
}

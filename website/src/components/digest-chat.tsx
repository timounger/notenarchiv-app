/**
 * The inbox's two automatic groups: the daily count of new likes and
 * ratings, and the daily list of new pieces. Nobody writes in them.
 *
 * @module
 */
"use client";

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";
import type { RatingDigest, SongDigest } from "@/lib/news";
import { timeAgo } from "@/lib/social";
import { ClubLogo } from "./club-logo";
import { ChatEnd, ChatHeader } from "./news-chat";

/** Title of the group with the daily likes and ratings. */
export const RATINGS_TITLE = "⭐ Bewertungen";

/** Title of the group with the new pieces. */
export const SONGS_TITLE = "🎵 Neue Musikstücke";

/**
 * The text of a day's likes and ratings, without names.
 *
 * @param digest - the day's counts
 * @returns e.g. "Montag, 1. November: 3 neue Likes und 1 neue Bewertung
 *   von 2 Personen"
 */
export function ratingText(digest: RatingDigest): string {
  const parts = [
    digest.likes > 0 &&
      (digest.likes === 1 ? "1 neues Like" : `${digest.likes} neue Likes`),
    digest.ratings > 0 &&
      (digest.ratings === 1
        ? "1 neue Bewertung"
        : `${digest.ratings} neue Bewertungen`),
  ].filter((part) => part !== false);
  const people = digest.people === 1 ? "1 Person" : `${digest.people} Personen`;
  return `${dayLabel(digest.day)}: ${parts.join(" und ")} von ${people}`;
}

/**
 * The heading of a day's new pieces.
 *
 * @param digest - the day's pieces
 * @returns e.g. "Montag, 1. November: 2 neue Stücke"
 */
export function songsText(digest: SongDigest): string {
  const count = digest.songs.length;
  return `${dayLabel(digest.day)}: ${count === 1 ? "1 neues Stück" : `${count} neue Stücke`}`;
}

/**
 * The group with the daily likes and ratings.
 *
 * @param props - the days, the time to count from, where new ones begin,
 *   and how to go back
 * @returns the chat
 */
export function RatingChat({
  digests,
  now,
  seenBefore,
  onBack,
}: {
  readonly digests: readonly RatingDigest[];
  readonly now: number;
  readonly seenBefore: number | null;
  readonly onBack: () => void;
}): ReactElement {
  return (
    <DigestChat
      title={RATINGS_TITLE}
      empty="Noch keine Nachrichten. Hier steht einmal am Tag, wie viele neue Likes und Bewertungen es gab und von wie vielen Personen - ohne Namen."
      onBack={onBack}
    >
      {digests.map((digest) => (
        <Bubble
          key={digest.day}
          at={digest.at}
          now={now}
          unread={seenBefore !== null && digest.at > seenBefore}
        >
          <p>{ratingText(digest)}</p>
        </Bubble>
      ))}
    </DigestChat>
  );
}

/**
 * The group with the new pieces, each listed and linked to Play.
 *
 * @param props - the days, the time to count from, where new ones begin,
 *   and how to go back
 * @returns the chat
 */
export function SongChat({
  digests,
  now,
  seenBefore,
  onBack,
}: {
  readonly digests: readonly SongDigest[];
  readonly now: number;
  readonly seenBefore: number | null;
  readonly onBack: () => void;
}): ReactElement {
  return (
    <DigestChat
      title={SONGS_TITLE}
      empty="Noch keine Nachrichten. Hier steht einmal am Tag, welche Stücke neu ins Archiv gekommen sind."
      onBack={onBack}
    >
      {digests.map((digest) => (
        <Bubble
          key={digest.day}
          at={digest.at}
          now={now}
          unread={seenBefore !== null && digest.at > seenBefore}
        >
          <p className="font-semibold">{songsText(digest)}</p>
          <ul className="mt-1 space-y-0.5">
            {digest.songs.map((song) => (
              <li key={song.id}>
                <Link
                  href={`/#${song.id}`}
                  className="text-amber-300 hover:underline"
                >
                  {song.number === null
                    ? song.title
                    : `${song.number} - ${song.title}`}
                </Link>
              </li>
            ))}
          </ul>
        </Bubble>
      ))}
    </DigestChat>
  );
}

/** An automatic group: header, messages oldest first, no field to write. */
function DigestChat({
  title,
  empty,
  onBack,
  children,
}: {
  readonly title: string;
  readonly empty: string;
  readonly onBack: () => void;
  readonly children: readonly ReactNode[];
}) {
  return (
    <div className="space-y-4">
      <ChatHeader title={title} onBack={onBack} />
      {children.length === 0 && <p className="text-white/60">{empty}</p>}
      <ul className="space-y-3">{children}</ul>
      <p className="text-xs text-white/40">
        Diese Nachrichten schreibt das Archiv selbst.
      </p>
      <ChatEnd count={children.length} />
    </div>
  );
}

/** One message of an automatic group. */
function Bubble({
  at,
  now,
  unread,
  children,
}: {
  readonly at: number;
  readonly now: number;
  readonly unread: boolean;
  readonly children: ReactNode;
}) {
  return (
    <li className="flex items-end gap-2">
      <ClubLogo className="size-7 shrink-0" />
      <div
        className={`max-w-[85%] rounded-2xl rounded-bl-sm px-4 py-2.5 ${
          unread ? "bg-amber-400/15" : "bg-white/10"
        }`}
      >
        {children}
        <p className="mt-1 text-xs text-white/40">{timeAgo(at, now)}</p>
      </div>
    </li>
  );
}

/** A day given as `YYYY-MM-DD`, written out, e.g. "Montag, 1. November". */
function dayLabel(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date).toLocaleDateString("de-DE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

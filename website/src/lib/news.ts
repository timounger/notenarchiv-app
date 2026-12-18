/**
 * The inbox: the admins' news chat, a daily count of new likes and ratings,
 * a daily list of new pieces, and the others' comments.
 *
 * @module
 * @remarks
 * Likes and ratings carry no time themselves, so whenever somebody likes,
 * rates or adds a piece the archive also notes when, under
 * `notenarchiv/news/{songId}/{personId}/{kind}` - see archive-store.ts.
 * Taking a like or a rating back removes its note again. The inbox only
 * counts these notes per day and never shows whose they are. Comments
 * bring their own time and are read as they are.
 *
 * The daily messages are worked out in the browser, by local day: a day
 * gets its message once it is over, a day without news gets none.
 *
 * Which news the visitor has seen is kept in this browser only.
 */
import { useSyncExternalStore } from "react";
import { readStored, storageKey, writeStored } from "./local-store";
import type { AllVotes } from "./ratings";
import type { AllComments } from "./social";
import type { Song } from "./song";

/** What a note in `notenarchiv/news` stands for. */
export type NewsKind = "like" | "rating" | "added";

/** Every kind of note. */
export const NEWS_KINDS: readonly NewsKind[] = ["like", "rating", "added"];

/** When each person liked, rated or added each piece, in epoch ms. */
export type NewsTimes = Readonly<
  Record<string, Readonly<Record<string, Partial<Record<NewsKind, number>>>>>
>;

/** A comment of somebody else, as the inbox lists it. */
export type NewsItem = {
  /** Unique within the inbox, for React keys. */
  readonly key: string;
  readonly song: Song;
  /** The name the writer gave. */
  readonly name: string;
  readonly at: number;
  readonly text: string;
};

/** What the inbox is built from - the archive's state. */
export type NewsSources = {
  readonly songs: readonly Song[];
  readonly news: NewsTimes;
  readonly comments: AllComments;
  readonly votes: AllVotes;
  readonly me: string;
};

/** One day's count of new likes and ratings, without names. */
export type RatingDigest = {
  /** The day, `YYYY-MM-DD`; unique, for React keys. */
  readonly day: string;
  /** When the day ended, which counts as the time of the message. */
  readonly at: number;
  readonly likes: number;
  readonly ratings: number;
  /** How many people gave them - just the number, never who. */
  readonly people: number;
};

/** The pieces that came into the archive on one day. */
export type SongDigest = {
  /** The day, `YYYY-MM-DD`; unique, for React keys. */
  readonly day: string;
  /** When the day ended, which counts as the time of the message. */
  readonly at: number;
  /** The pieces, by archive number and title. */
  readonly songs: readonly Song[];
};

/** A message of the archive's news chat, written by an admin. */
export type Announcement = {
  readonly id: string;
  readonly text: string;
  readonly at: number;
  /** When an admin last changed the text, if they did. */
  readonly edited?: number;
};

/** Longest news message, as the database rules allow. */
export const MAX_ANNOUNCEMENT = 1000;

/** The groups at the top of the inbox, each a chat of its own. */
export type InboxGroup = "news" | "ratings" | "songs";

/** Every inbox group, by the name it has in the address. */
const INBOX_GROUPS: readonly InboxGroup[] = ["news", "ratings", "songs"];

/**
 * The inbox group named in the address hash.
 *
 * @param hash - the hash without its `#`, or null during the prerender
 * @returns the open group, or null for the overview
 * @remarks
 * An open group has its own address (`/posteingang#news`), so the browser's
 * back button closes it instead of leaving the inbox.
 */
export function inboxGroup(hash: string | null): InboxGroup | null {
  return INBOX_GROUPS.find((group) => group === hash) ?? null;
}

/**
 * The inbox groups in the order they are listed, as in any messenger.
 *
 * @param lasts - when each group got its last message, if it has any
 * @returns the group with the newest message first; groups without any
 *   last; on a tie the usual order (news, ratings, songs)
 */
export function groupOrder(
  lasts: Readonly<Record<InboxGroup, number | undefined>>,
): readonly InboxGroup[] {
  // The sort is stable, so a tie keeps the order of INBOX_GROUPS.
  return [...INBOX_GROUPS].sort(
    (a, b) => (lasts[b] ?? -Infinity) - (lasts[a] ?? -Infinity),
  );
}

/** Most comments the inbox shows. */
export const MAX_NEWS = 200;

/** Local key of the time the visitor last opened the inbox. */
const SEEN_KEY = storageKey("news", "seen");

/** Schema version of the local entry. */
const SEEN_VERSION = 1;

/**
 * The others' comments for the inbox.
 *
 * @param sources - the archive's state
 * @returns the comments, newest first, at most {@link MAX_NEWS}
 * @remarks
 * The visitor's own comments and pieces no longer shown are left out.
 */
export function newsItems(sources: NewsSources): readonly NewsItem[] {
  const songs = new Map(sources.songs.map((song) => [song.id, song]));
  const items: NewsItem[] = [];
  for (const [songId, byId] of Object.entries(sources.comments)) {
    const song = songs.get(songId);
    for (const [id, comment] of Object.entries(byId ?? {})) {
      if (song !== undefined && comment.person !== sources.me) {
        items.push({
          key: `${songId}/${id}`,
          song,
          name: comment.name,
          at: comment.at,
          text: comment.text,
        });
      }
    }
  }
  return items.sort((a, b) => b.at - a.at).slice(0, MAX_NEWS);
}

/**
 * How many likes and ratings came in per day.
 *
 * @param sources - the archive's state
 * @param now - the current time; today is left out until it is over
 * @returns one message per past day with at least one like or rating,
 *   oldest first
 * @remarks
 * Everybody's likes and ratings count, the visitor's own too. Taken back
 * ones and those of pieces no longer shown do not. A changed rating counts
 * on the day it was changed.
 */
export function ratingDigests(
  sources: NewsSources,
  now: number,
): readonly RatingDigest[] {
  const shown = new Set(sources.songs.map((song) => song.id));
  const today = dayKey(now);
  const counts = new Map<
    string,
    { likes: number; ratings: number; givers: Set<string> }
  >();
  const count = (
    at: number | undefined,
    field: "likes" | "ratings",
    person: string,
  ) => {
    const day = at === undefined ? today : dayKey(at);
    if (day < today) {
      const entry = counts.get(day) ?? {
        likes: 0,
        ratings: 0,
        givers: new Set<string>(),
      };
      entry[field] += 1;
      entry.givers.add(person);
      counts.set(day, entry);
    }
  };

  for (const [songId, byPerson] of Object.entries(sources.news)) {
    if (shown.has(songId)) {
      for (const [person, times] of Object.entries(byPerson ?? {})) {
        count(times?.like, "likes", person);
        if (sources.votes[songId]?.[person] !== undefined) {
          count(times?.rating, "ratings", person);
        }
      }
    }
  }

  // Only the number of people leaves here, so the message names nobody.
  return [...counts]
    .map(([day, { likes, ratings, givers }]) => ({
      day,
      at: endOfDay(day),
      likes,
      ratings,
      people: givers.size,
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Which pieces came in per day.
 *
 * @param songs - the pieces shown
 * @param now - the current time; today is left out until it is over
 * @returns one message per past day with new pieces, oldest first
 * @remarks
 * Goes by the day each piece came in (`added`). The earliest day is when
 * the archive was filled first and is left out - that is the stock, not
 * news.
 */
export function songDigests(
  songs: readonly Song[],
  now: number,
): readonly SongDigest[] {
  const today = dayKey(now);
  const byDay = new Map<string, Song[]>();
  for (const song of songs) {
    if (song.added !== undefined) {
      byDay.set(song.added, [...(byDay.get(song.added) ?? []), song]);
    }
  }
  const first = [...byDay.keys()].sort()[0];
  return [...byDay]
    .filter(([day]) => day !== first && day < today)
    .map(([day, list]) => ({
      day,
      at: endOfDay(day),
      songs: list.sort(
        (a, b) =>
          (a.number ?? "").localeCompare(b.number ?? "", "de", {
            numeric: true,
          }) || a.title.localeCompare(b.title, "de"),
      ),
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Reads the news chat.
 *
 * @param value - what the database holds at `notenarchiv/announcements`
 * @returns the well-formed messages, oldest first
 */
export function validAnnouncements(value: unknown): readonly Announcement[] {
  const messages: Announcement[] = [];
  for (const [id, raw] of Object.entries(asRecord(value))) {
    const { text, at, edited } = asRecord(raw);
    if (typeof text === "string" && text !== "" && typeof at === "number") {
      messages.push({
        id,
        text,
        at,
        ...(typeof edited === "number" ? { edited } : {}),
      });
    }
  }
  return messages.sort((a, b) => a.at - b.at);
}

/**
 * How much is new in the inbox since the visitor last opened it.
 *
 * @param sources - the archive's state, with the news chat
 * @param lastSeen - when the inbox was opened last, 0 while unknown
 * @param now - the current time, for the daily messages
 * @returns the number of new comments and of new messages in the three
 *   groups
 */
export function unreadCount(
  sources: NewsSources & { readonly announcements: readonly Announcement[] },
  lastSeen: number,
  now: number = Date.now(),
): number {
  const entries = [
    ...newsItems(sources),
    ...sources.announcements,
    ...ratingDigests(sources, now),
    ...songDigests(sources.songs, now),
  ];
  return lastSeen === 0 ? 0 : entries.filter(({ at }) => at > lastSeen).length;
}

/**
 * Keeps only well-formed notes.
 *
 * @param value - what the database holds at `notenarchiv/news`
 * @returns the notes with a number as time
 */
export function validNews(value: unknown): NewsTimes {
  const news: Record<
    string,
    Record<string, Partial<Record<NewsKind, number>>>
  > = {};
  for (const [songId, byPerson] of Object.entries(asRecord(value))) {
    for (const [person, times] of Object.entries(asRecord(byPerson))) {
      const valid = Object.fromEntries(
        NEWS_KINDS.map((kind) => [kind, asRecord(times)[kind]]).filter(
          ([, at]) => typeof at === "number",
        ),
      );
      if (Object.keys(valid).length > 0) {
        news[songId] = { ...(news[songId] ?? {}), [person]: valid };
      }
    }
  }
  return news;
}

/**
 * When the visitor last opened the inbox, in this browser.
 *
 * @returns epoch ms; until the first visit, the time the app was opened
 *   first, so old news do not all count as new
 */
export function useLastSeen(): number {
  return useSyncExternalStore(
    subscribeSeen,
    () => lastSeen,
    () => 0,
  );
}

/**
 * Notes that the visitor has seen everything up to now.
 *
 * @param at - the time of the newest entry they saw
 */
export function markSeen(at: number): void {
  if (at > lastSeen) {
    lastSeen = at;
    writeStored(SEEN_KEY, SEEN_VERSION, at);
    seenListeners.forEach((listener) => listener());
  }
}

let lastSeen = 0;
let seenRead = false;
const seenListeners = new Set<() => void>();

/** Adds a listener and reads the stored time on first use. */
function subscribeSeen(listener: () => void): () => void {
  seenListeners.add(listener);
  if (!seenRead) {
    seenRead = true;
    const stored = readStored(
      SEEN_KEY,
      SEEN_VERSION,
      (value): value is number => typeof value === "number",
    );
    lastSeen = stored ?? Date.now();
    if (stored === null) {
      writeStored(SEEN_KEY, SEEN_VERSION, lastSeen);
    }
    listener();
  }
  return () => seenListeners.delete(listener);
}

/** The local day of a time, `YYYY-MM-DD`. */
function dayKey(at: number): string {
  const date = new Date(at);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
}

/** The local midnight that ends a day given as `YYYY-MM-DD`. */
function endOfDay(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date + 1).getTime();
}

/** A value as a plain object, or an empty one. */
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

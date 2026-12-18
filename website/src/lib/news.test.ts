/**
 * Tests for the inbox.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import {
  groupOrder,
  inboxGroup,
  newsItems,
  ratingDigests,
  songDigests,
  unreadCount,
  validNews,
} from "./news";
import { TEST_SONGS } from "./test-songs";

/** Local time of a day and hour, in epoch ms. */
function at(day: number, hour: number): number {
  return new Date(2026, 10, day, hour).getTime();
}

describe("inbox", () => {
  const [a, b] = TEST_SONGS;
  const now = at(3, 12);
  const sources = {
    songs: TEST_SONGS,
    news: validNews({
      [a.id]: {
        anna: { like: at(1, 9), rating: at(1, 10) },
        me: { like: at(1, 23) },
        dora: { like: at(3, 8) },
      },
      [b.id]: { ben: { added: at(1, 8), junk: "x" }, carl: { rating: 5000 } },
      gone: { anna: { like: at(1, 9) } },
    }),
    comments: {
      [b.id]: {
        c1: { person: "dora", name: "Dora", text: "Toll!", at: at(2, 9) },
        c2: { person: "me", name: "Ich", text: "Meins", at: at(2, 10) },
      },
    },
    votes: { [a.id]: { anna: 4 } },
    me: "me",
  };

  it("lists the others' comments only", () => {
    expect(newsItems(sources).map((item) => item.name)).toEqual(["Dora"]);
  });

  it("counts likes and ratings per finished day, without names", () => {
    expect(ratingDigests(sources, now)).toEqual([
      { day: "2026-11-01", at: at(2, 0), likes: 2, ratings: 1, people: 2 },
    ]);
  });

  it("counts each person once a day, however much they gave", () => {
    const busy = {
      ...sources,
      news: validNews({
        [a.id]: { anna: { like: at(1, 9), rating: at(1, 10) } },
        [b.id]: { anna: { like: at(1, 11) }, ben: { like: at(2, 9) } },
      }),
      votes: { [a.id]: { anna: 5 } },
    };
    expect(
      ratingDigests(busy, now).map((digest) => [digest.day, digest.people]),
    ).toEqual([
      ["2026-11-01", 1],
      ["2026-11-02", 1],
    ]);
  });

  it("gives no message for today until it is over", () => {
    const tomorrow = ratingDigests(sources, at(4, 0));
    expect(tomorrow.map((digest) => [digest.day, digest.likes])).toEqual([
      ["2026-11-01", 2],
      ["2026-11-03", 1],
    ]);
  });

  it("lists new pieces per day, leaving out the first stock", () => {
    const songs = [
      { ...TEST_SONGS[0], added: "2026-01-01" },
      { ...TEST_SONGS[1], added: "2026-01-01" },
      { ...TEST_SONGS[3], added: "2026-11-01" },
      { ...TEST_SONGS[2], added: "2026-11-01" },
      { ...TEST_SONGS[4], added: "2026-11-03" },
    ];
    const digests = songDigests(songs, now);
    expect(digests.map((digest) => digest.day)).toEqual(["2026-11-01"]);
    expect(digests[0].songs.map((song) => song.number)).toEqual(["12", "1001"]);
  });

  it("counts every new message and comment as unread", () => {
    const all = { ...sources, announcements: [] };
    expect(unreadCount(all, at(1, 12), now)).toBe(2);
    expect(unreadCount(all, 0, now)).toBe(0);
  });
});

describe("inboxGroup", () => {
  it("opens the group named in the address", () => {
    expect(inboxGroup("news")).toBe("news");
    expect(inboxGroup("ratings")).toBe("ratings");
    expect(inboxGroup("songs")).toBe("songs");
  });

  it("shows the overview for anything else", () => {
    expect(inboxGroup("")).toBeNull();
    expect(inboxGroup(null)).toBeNull();
    expect(inboxGroup("1001-a-banda")).toBeNull();
  });
});

describe("groupOrder", () => {
  it("puts the group with the newest message first", () => {
    expect(groupOrder({ news: 1, ratings: 3, songs: 2 })).toEqual([
      "ratings",
      "songs",
      "news",
    ]);
  });

  it("puts groups without messages last, in their usual order", () => {
    expect(
      groupOrder({ news: undefined, ratings: undefined, songs: 5 }),
    ).toEqual(["songs", "news", "ratings"]);
  });

  it("keeps the usual order on a tie", () => {
    expect(groupOrder({ news: 4, ratings: 4, songs: 4 })).toEqual([
      "news",
      "ratings",
      "songs",
    ]);
  });
});

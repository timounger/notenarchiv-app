/**
 * The inbox: three groups - the admins' news, the daily likes and ratings,
 * the new pieces - and below them the others' comments.
 *
 * @module
 */
"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { useArchive } from "@/lib/archive-store";
import { setAddressHash, useAddressHash } from "@/lib/browser-values";
import {
  groupOrder,
  inboxGroup,
  markSeen,
  newsItems,
  ratingDigests,
  songDigests,
  useLastSeen,
  type InboxGroup,
} from "@/lib/news";
import { timeAgo } from "@/lib/social";
import {
  RATINGS_TITLE,
  RatingChat,
  SONGS_TITLE,
  SongChat,
  ratingText,
  songsText,
} from "./digest-chat";
import { ModeNotice } from "./mode-notice";
import { GroupCard, NEWS_TITLE, NewsChat } from "./news-chat";

/** Longest comment shown in full; the rest is cut. */
const MAX_TEXT = 140;

/**
 * Renders the inbox.
 *
 * @returns the groups and the comments, newest first
 * @remarks
 * Opening it counts everything shown as seen; the entries that were new
 * keep their mark until the page is left.
 */
export function InboxView(): ReactElement {
  const archive = useArchive();
  const lastSeen = useLastSeen();
  const [now] = useState(() => Date.now());
  const items = newsItems(archive);
  const ratings = ratingDigests(archive, now);
  const songs = songDigests(archive.songs, now);
  const lastNews = archive.announcements.at(-1);
  const lastRating = ratings.at(-1);
  const lastSongs = songs.at(-1);
  const newest = Math.max(
    items[0]?.at ?? 0,
    lastNews?.at ?? 0,
    lastRating?.at ?? 0,
    lastSongs?.at ?? 0,
  );
  // The open group lives in the address, see inboxGroup.
  const open = inboxGroup(useAddressHash());
  // Whether this page opened the group - then going back is a browser step.
  const openedHere = useRef(false);
  // What was new when the page opened, kept while it is open.
  const [seenBefore, setSeenBefore] = useState<number | null>(null);
  if (seenBefore === null && lastSeen > 0) {
    // Set while rendering, as React allows for state derived from props.
    setSeenBefore(lastSeen);
  }
  const isNew = (at: number | undefined) =>
    seenBefore !== null && at !== undefined && at > seenBefore;

  useEffect(() => {
    if (archive.ready && seenBefore !== null) {
      markSeen(newest);
    }
  }, [archive.ready, newest, seenBefore]);

  // The overview starts at its top again, not where the chat was scrolled.
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open === null) {
      top.current?.scrollIntoView({ block: "start" });
    }
  }, [open]);

  const openGroup = (group: InboxGroup) => {
    openedHere.current = true;
    setAddressHash(group, "push");
  };
  // The arrow in the chat does what the browser's back button does - unless
  // the chat was opened by its address, where that would leave the inbox.
  // What each group's card shows in the overview.
  const cards = {
    news: {
      title: NEWS_TITLE,
      preview: lastNews?.text,
      last: lastNews?.at,
      unread: archive.announcements.some((message) => isNew(message.at)),
    },
    ratings: {
      title: RATINGS_TITLE,
      preview: lastRating && ratingText(lastRating),
      last: lastRating?.at,
      unread: isNew(lastRating?.at),
    },
    songs: {
      title: SONGS_TITLE,
      preview: lastSongs && songsText(lastSongs),
      last: lastSongs?.at,
      unread: isNew(lastSongs?.at),
    },
  };

  const back = () => {
    if (openedHere.current) {
      openedHere.current = false;
      window.history.back();
    } else {
      setAddressHash("", "replace");
    }
  };
  let content: ReactElement;
  switch (open) {
    case "news":
      content = (
        <NewsChat
          messages={archive.announcements}
          now={now}
          seenBefore={seenBefore}
          onBack={back}
        />
      );
      break;
    case "ratings":
      content = (
        <RatingChat
          digests={ratings}
          now={now}
          seenBefore={seenBefore}
          onBack={back}
        />
      );
      break;
    case "songs":
      content = (
        <SongChat
          digests={songs}
          now={now}
          seenBefore={seenBefore}
          onBack={back}
        />
      );
      break;
    default:
      content = (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="mr-auto text-2xl font-black tracking-tight">
              Posteingang
            </h1>
            <ModeNotice mode={archive.mode} />
          </div>

          <div className="space-y-2">
            {groupOrder({
              news: cards.news.last,
              ratings: cards.ratings.last,
              songs: cards.songs.last,
            }).map((group) => (
              <GroupCard
                key={group}
                {...cards[group]}
                now={now}
                onOpen={() => openGroup(group)}
              />
            ))}
          </div>

          {archive.ready && items.length === 0 && (
            <p className="text-white/60">
              Noch keine Kommentare. Hier erscheint, was die anderen zu den
              Stücken schreiben.
            </p>
          )}

          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.key}>
                <Link
                  href={`/#${item.song.id}`}
                  className={`flex gap-3 rounded-2xl p-3 hover:bg-white/10 ${
                    isNew(item.at) ? "bg-amber-400/10" : "bg-white/5"
                  }`}
                >
                  <span className="text-2xl leading-none" aria-hidden>
                    💬
                  </span>
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="block">
                      <strong>{item.name}</strong> hat „{item.song.title}“
                      kommentiert:
                    </span>
                    <span className="block text-sm text-white/70">
                      „{cut(item.text)}“
                    </span>
                    <span className="block text-xs text-white/40">
                      {timeAgo(item.at, now)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      );
  }

  return (
    <div ref={top} className="mx-auto w-full max-w-xl space-y-4 px-4 py-6">
      {content}
    </div>
  );
}

/** A long comment cut to a preview. */
function cut(text: string): string {
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)} …` : text;
}

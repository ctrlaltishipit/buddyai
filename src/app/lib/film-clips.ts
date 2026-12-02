/**
 * Clips cut from the buddy launch film (public/media/film). Each one appears
 * in exactly one place on the site:
 *
 *   hero    Landing, How it works          06  /tour #home
 *   01      Landing, Pick your buddy       07  /tour #streak
 *   09      Landing, end of Why buddy      08  /tour #map
 *   02      /tour #reflector               05  /tour #limits, "Your words stay yours."
 *   03, 04  /tour #journal
 */
export interface FilmClip {
  name: string;
  /** Read by screen readers in place of the clip. */
  label: string;
}

export const CLIPS = {
  hero: {
    name: "buddy-hero",
    label:
      "Write it down, and buddy gets you. Someone writes a sentence about a hard week, buddy notices the feelings in it and asks if they fit, and they decide which to keep.",
  },
  pick: {
    name: "buddy-01-meet-buddy-pick-sage-sol-or-ember",
    label: "Meet buddy, a companion and a journal in one, on your phone. Pick Sage, Sol or Ember. All three listen first.",
  },
  listens: {
    name: "buddy-02-2am-buddy-listens-and-asks",
    label: "2 a.m.? buddy's up. Type it however it comes out. buddy listens and asks, and never tells you what to do.",
  },
  yourWay: {
    name: "buddy-03-write-it-down-your-way",
    label: "Write it down your way: a sentence, a fragment, or the whole story.",
  },
  notices: {
    name: "buddy-04-it-notices-you-decide",
    label: "It notices, it asks, you decide. buddy marks the feelings it hears in the entry and asks if they fit. You tick or cross each one.",
  },
  private: {
    name: "buddy-05-private-export-or-delete",
    label: "Private, and yours to take or delete. No one else will read it. Export it all, or delete your account.",
  },
  tap: {
    name: "buddy-06-no-words-tap-how-you-feel",
    label: "No words tonight? Tap how you feel. A quick check-in by tapping feelings, and it still counts.",
  },
  noRed: {
    name: "buddy-07-miss-a-day-nothing-turns-red",
    label: "Miss a day, nothing turns red. Come back whenever you like.",
  },
  threads: {
    name: "buddy-08-feelings-become-threads",
    label: "Feelings become threads on your map. The feelings you confirm become threads over a week, a month, or all of it.",
  },
  record: {
    name: "buddy-09-a-record-helps-in-six-months",
    label: "Talking helps in the moment. A record helps in six months. You can tell a bad night from a bad month.",
  },
} satisfies Record<string, FilmClip>;

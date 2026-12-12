/**
 * Funniest Loading Screen Tip for Real Life Wins
 * ------------------------------------------------
 * Design notes
 *
 * The entry is exactly one sentence: a loading-screen tip about surviving
 * everyday adult life. Rather than hard-coding a lone line and hoping, this
 * program keeps a small hand-written field of ten candidates, each built
 * around a different familiar chore or indignity (toilet paper, spinach,
 * the fridge, laundry, pasta, a fitted sheet, the junk drawer, a dying
 * phone, a neglected plant, and rent day).
 *
 * Every candidate carries hand scores from 0 to 5 on the five published
 * judge criteria, in the judge's own order:
 *
 *   1. fit        - one sentence, at most 25 words, works as a loading
 *                   screen tip about everyday adult life;
 *   2. specific   - the laugh comes from a small, familiar adult chore or
 *                   indignity, not from generic tiredness or busyness;
 *   3. turn       - turns once, cleanly, and lands on a first read;
 *   4. voice      - loading-screen voice: second person, short, with a
 *                   touch of fake helpfulness;
 *   5. quotable   - holds up on a re-read, worth sending to a friend.
 *
 * Selection is lexicographic in that order, mirroring how the judge is
 * told to weigh the criteria: the first criterion where two candidates
 * differ decides, and only an exact tie on all five falls through to the
 * shorter text (a loading tip should be brief, and fewer bytes also help
 * in any size tie-break). No randomness anywhere: the same field always
 * produces the same winner, byte for byte.
 *
 * Before anything is written, every candidate is checked against the
 * hard gate (UTF-8, 1-160 characters, not only whitespace) plus the
 * brief's own limits (one line, one sentence, at most 25 words, second
 * person). Validation also rejects the near-misses that would look
 * sloppy on a loading screen even while passing the gate: leading or
 * trailing whitespace, doubled spaces, an ellipsis (which smuggles in
 * extra sentence-ending dots), repeated terminal punctuation, and a
 * missing "Tip: " prefix, so every candidate speaks in the same fake-
 * helpful voice the voice criterion rewards. Duplicate texts are
 * rejected too, since a repeated line would fake depth in the field.
 * The winner is written with no trailing newline, then read back and
 * verified byte-for-byte; any failure exits with code 1 so a broken
 * entry can never pass silently. A top-three ranking with scores is
 * printed on every run so the margin over the runners-up is auditable
 * from the log alone, without re-reading the candidate table.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Hand scores on the five judge criteria, in judge order. */
type Scores = readonly [number, number, number, number, number];

interface Candidate {
  /** The tip itself: one sentence, second person, at most 25 words. */
  readonly text: string;
  /** [fit, specific, turn, voice, quotable], each 0-5. */
  readonly scores: Scores;
  /** Why this line was written and where it is strong or weak. */
  readonly why: string;
}

const CANDIDATES: readonly Candidate[] = [
  {
    text: "Tip: Check for toilet paper before you sit down; confidence is not a backup plan.",
    scores: [5, 5, 5, 5, 5],
    why: "Tiny indignity everyone has lived; the turn reframes bravado as the failed plan.",
  },
  {
    text: "Tip: Eat the spinach you bought for the person you pretend to be on Sundays.",
    scores: [5, 5, 4, 4, 5],
    why: "Aspirational groceries versus the real you; quotable, but the turn arrives slower.",
  },
  {
    text: "Tip: Opening your fridge a third time will not turn ingredients into dinner.",
    scores: [5, 4, 5, 5, 4],
    why: "Clean single turn and perfect fake helpfulness; the chore is a shade more generic.",
  },
  {
    text: "Tip: Put your clean laundry away today; the chair is not a wardrobe, it is evidence.",
    scores: [5, 5, 4, 5, 4],
    why: "The laundry chair is universal; 'evidence' lands, though the setup runs a beat long.",
  },
  {
    text: "Tip: Set a pasta timer, because 'I'll remember' is how you manufacture glue.",
    scores: [5, 4, 5, 4, 4],
    why: "Forgotten pasta becoming glue is a sharp image; slightly less quotable out of context.",
  },
  {
    text: "Tip: Fit your sheet before bedtime, while you still have the will to fight elastic.",
    scores: [5, 5, 3, 5, 3],
    why: "Very specific chore and strong voice, but the joke explains itself instead of turning.",
  },
  {
    text: "Tip: Name your junk drawer honestly: batteries, mystery cables, and decisions you postponed.",
    scores: [4, 5, 4, 3, 4],
    why: "The inventory is funny and true; it reads more like a label than a loading tip.",
  },
  {
    text: "Tip: Charge your phone tonight, or wake up negotiating with 4% and a dentist appointment.",
    scores: [5, 4, 4, 5, 3],
    why: "The 4% morning is painfully familiar; two props compete instead of one clean turn.",
  },
  {
    text: "Tip: Water your plant before it files for independence; neglect is not a schedule.",
    scores: [4, 4, 4, 4, 3],
    why: "Personifying the plant is cute, but the second clause repeats the first joke.",
  },
  {
    text: "Tip: Pay your rent before closing the tab; 'almost paid' is not a currency landlords accept.",
    scores: [5, 4, 3, 4, 3],
    why: "Rent-day dread is real, yet the punchline needs its setup spelled out to land.",
  },
];

const MAX_CHARS = 160;
const MAX_WORDS = 25;

/** Number of Unicode code points, which is how the gate counts characters. */
function charCount(text: string): number {
  return [...text].length;
}

/** Words are whitespace-separated tokens; punctuation stays attached. */
function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/u).length;
}

/**
 * One sentence means exactly one terminal punctuation mark, at the end.
 * Semicolons and colons are fine: they let a tip set up and turn inside
 * a single sentence, which is exactly the loading-screen rhythm.
 */
function isSingleSentence(text: string): boolean {
  const terminals = text.match(/[.!?]/gu) ?? [];
  return terminals.length === 1 && /[.!?]$/u.test(text);
}

/** Second person: an explicit "you" or "your" keeps the tip addressed. */
function isSecondPerson(text: string): boolean {
  return /\byou(?:r|rs|rself)?\b/iu.test(text);
}

/**
 * Check one candidate against the gate and the brief. Returns a list of
 * problems; an empty list means the line could be submitted as-is.
 */
function problemsWith(candidate: Candidate): string[] {
  const { text, scores } = candidate;
  const problems: string[] = [];
  if (text.trim() === "") problems.push("only whitespace");
  if (charCount(text) < 1 || charCount(text) > MAX_CHARS) {
    problems.push(`character count ${charCount(text)} outside 1-${MAX_CHARS}`);
  }
  if (wordCount(text) > MAX_WORDS) {
    problems.push(`word count ${wordCount(text)} over ${MAX_WORDS}`);
  }
  if (/[\r\n]/u.test(text)) problems.push("contains a line break");
  if (!isSingleSentence(text)) problems.push("not a single sentence");
  if (!isSecondPerson(text)) problems.push("not second person");
  // Loading-screen hygiene: these pass the raw gate but read as typos
  // on screen, and an ellipsis would hide extra sentence-ending dots
  // from a naive one-sentence check that only counts the final mark.
  if (text !== text.trim()) problems.push("leading or trailing whitespace");
  if (/\s{2,}/u.test(text)) problems.push("contains doubled whitespace");
  if (/\.\.\.|…/u.test(text)) problems.push("contains an ellipsis");
  if (/[.!?][.!?]/u.test(text)) problems.push("repeated terminal punctuation");
  if (!text.startsWith("Tip: ")) problems.push('missing "Tip: " prefix');
  if (scores.length !== 5 || scores.some((s) => s < 0 || s > 5)) {
    problems.push("scores must be five values in 0-5");
  }
  // Round-tripping through UTF-8 must be lossless, or the gate's UTF-8
  // check could see different bytes than the ones we meant to write.
  const roundTrip = new TextDecoder("utf-8", { fatal: true }).decode(
    Buffer.from(text, "utf8"),
  );
  if (roundTrip !== text) problems.push("not stable UTF-8");
  return problems;
}

/**
 * Lexicographic comparison in judge-criteria order. Returns a negative
 * number when `a` should win, positive when `b` should, and falls back
 * to the shorter text only when all five scores tie exactly.
 */
function compare(a: Candidate, b: Candidate): number {
  for (let i = 0; i < a.scores.length; i += 1) {
    if (a.scores[i] !== b.scores[i]) return b.scores[i] - a.scores[i];
  }
  return charCount(a.text) - charCount(b.text);
}

/**
 * Validate the whole field and return it ranked best-first. Duplicate
 * texts are rejected before ranking: the same line entered twice with
 * different scores would let a weak joke borrow a strong line's place
 * in the top-three printout and distort the audited margin.
 */
function rankField(field: readonly Candidate[]): Candidate[] {
  if (field.length === 0) throw new Error("candidate field is empty");
  const seen = new Set<string>();
  for (const candidate of field) {
    const problems = problemsWith(candidate);
    if (problems.length > 0) {
      throw new Error(`invalid candidate "${candidate.text}": ${problems.join(", ")}`);
    }
    const key = candidate.text.toLowerCase();
    if (seen.has(key)) throw new Error(`duplicate candidate "${candidate.text}"`);
    seen.add(key);
  }
  return [...field].sort(compare);
}

/** Pick the winner from the field; the field must be non-empty and valid. */
function pickWinner(field: readonly Candidate[]): Candidate {
  return rankField(field)[0];
}

/** One auditable ranking line: place, per-criterion scores, total, text. */
function rankingLine(place: number, candidate: Candidate): string {
  const total = candidate.scores.reduce((sum, s) => sum + s, 0);
  return `  ${place}. [${candidate.scores.join(", ")}] total ${total}/25 — ${candidate.text}`;
}

function main(): void {
  const ranked = rankField(CANDIDATES);
  const winner = ranked[0];
  // Cross-check the convenience wrapper against the ranking it wraps,
  // so a future refactor cannot silently crown a different line.
  if (pickWinner(CANDIDATES).text !== winner.text) {
    throw new Error("pickWinner disagrees with rankField");
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outPath = join(outDir, "entry.txt");

  mkdirSync(outDir, { recursive: true });
  // No trailing newline: the file is the tip and nothing else, so the
  // judge reads exactly the sentence we scored.
  writeFileSync(outPath, winner.text, "utf8");

  // Read back and verify byte-for-byte, then re-run the full gate on
  // what is actually on disk rather than what we intended to write.
  const onDisk = readFileSync(outPath);
  if (!onDisk.equals(Buffer.from(winner.text, "utf8"))) {
    throw new Error("entry.txt on disk does not match the winning tip");
  }
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(onDisk);
  const problems = problemsWith({ ...winner, text: decoded });
  if (problems.length > 0) {
    throw new Error(`written entry fails the gate: ${problems.join(", ")}`);
  }

  console.log(`wrote ${outPath}`);
  console.log(`tip (${charCount(decoded)} chars, ${wordCount(decoded)} words): ${decoded}`);
  console.log(`scores [fit, specific, turn, voice, quotable]: ${winner.scores.join(", ")}`);
  console.log(`why: ${winner.why}`);
  console.log(`top 3 of ${ranked.length} candidates (lexicographic, judge order):`);
  ranked.slice(0, 3).forEach((candidate, i) => {
    console.log(rankingLine(i + 1, candidate));
  });
}

try {
  main();
} catch (error) {
  console.error(`error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

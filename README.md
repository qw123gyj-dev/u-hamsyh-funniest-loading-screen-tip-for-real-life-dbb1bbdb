[![make.fun](https://make.fun/badge/u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb.svg)](https://make.fun/bounty/u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb)
[![rank](https://make.fun/badge/u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb/qw123gyj-dev/u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb/rank.svg)](https://make.fun/bounty/u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb)
[![reward](https://make.fun/badge/u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb/qw123gyj-dev/u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb/reward.svg)](https://make.fun/bounty/u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb?utm_source=github&utm_medium=readme&utm_campaign=u-hamsyh-funniest-loading-screen-tip-for-real-life-dbb1bbdb)

# Funniest Loading Screen Tip for Real Life Wins

A small deterministic Node 22 program (standard library only, no
dependencies) that writes one loading screen tip for surviving everyday
adult life to `entry.txt`.

## Approach

Instead of hard-coding a single line, `main.ts` keeps a hand-written
field of ten candidate tips, each built around a different familiar
adult chore or indignity: toilet paper, aspirational spinach, the
fridge that only holds ingredients, the laundry chair, forgotten
pasta, a fitted sheet, the junk drawer, a phone at 4%, a neglected
plant, and rent day.

Every candidate carries hand scores from 0 to 5 on the five published
judge criteria, in the judge's order: (1) a single sentence of at most
25 words that works as a loading screen tip about everyday adult life,
(2) a laugh from a small familiar chore or indignity rather than
generic tiredness, (3) one clean turn that lands on a first read,
(4) loading-screen voice — second person, short, fake helpfulness, and
(5) quotable enough to send to a friend. Selection is lexicographic in
that order, with the shorter text winning an exact tie, mirroring how
the judge is told to weigh the criteria.

Before writing, every candidate is validated against the gate (UTF-8,
1–160 characters, not only whitespace) and the brief (one line, one
sentence, at most 25 words, second person). Validation also rejects
leading/trailing whitespace, doubled spaces, ellipses, repeated
terminal punctuation, a missing `Tip: ` prefix, and duplicate texts —
near-misses that would pass the raw gate but read as typos on a
loading screen. The winner is written with no trailing newline, then
read back and verified byte-for-byte; any failure exits with code 1.
Each run also prints a top-three ranking with per-criterion scores and
totals, so the winner's margin over the runners-up is auditable from
the log alone.

## Run

```sh
MAKEFUN_OUTPUT_DIR=/tmp/loading-tip-out node main.ts
cat /tmp/loading-tip-out/entry.txt
```

Without `MAKEFUN_OUTPUT_DIR`, the program writes to `/output/entry.txt`.

## Winning line

> Tip: Check for toilet paper before you sit down; confidence is not a backup plan.

81 characters, 15 words, one sentence. It wins because the indignity is
tiny, specific, and universally lived — everyone has sat down on
confidence alone — and the turn reframes that bravado as the failed
backup plan in five words. The fake-helpful "Tip:" framing and second
person keep it in loading-screen voice, and it stays funny on a re-read
because the image arrives before the punchline finishes.

# Design Plan — OSS Issue Finder

## Subject
College/early-career devs hunting for their first real OSS contribution.
The pain: GitHub is a wall of text, "good first issue" labels are unreliable,
and you can't tell from a glance whether an issue is a 10-minute typo fix
or a 3-day rabbit hole. Product thesis: an honest, transparent difficulty
read — show the signals, not just a colored label.

## Avoiding the defaults
Rejected: warm-cream-serif (editorial, doesn't fit a dev tool), 
near-black-acid-accent (overused for "AI/dev tool" cliché), broadsheet
columns (wrong content shape — these are scannable issue cards, not prose).

Going with something closer to a diagnostics/terminal aesthetic — monospace
for data points, a light "paper" surface (not pure white, not black) so
syntax-colored difficulty markers actually pop, real signal readouts visible
on each card instead of hidden behind hover states.

## Color (4-6 named hex)
- paper:      #F7F5F0  — base background, warm but desaturated (not cream-cliché)
- ink:        #1C1B19  — primary text, near-black not pure black
- ink-soft:   #5C5950  — secondary text
- line:       #DEDAD0  — hairline borders, dividers
- easy:       #2F7A4F  — calm green, "go do this"
- medium:     #B8740A  — amber, "think first"
- hard:       #B4452F  — terracotta-red, "bring snacks"

## Type
- Display/headers: "Fragment Mono" or "JetBrains Mono" — monospace as a
  personality choice, not just for code. Reinforces "this is a tool that
  reads signals," ties to the diagnostic-readout concept.
- Body: "Inter" — clean, gets out of the way for issue titles/descriptions.
- Data/labels: same mono family, smaller, for the signal readouts (age,
  comments, score breakdown) — these should look like terminal output.

## Layout concept
Hero: not a generic headline+CTA. Instead, one real scored issue card,
already rendered, sitting in the hero — the product demoing itself
immediately. Small eyeball-line above it: "here's what an Easy issue
actually looks like." Search bar below that.

Issue list: cards with difficulty as a left-edge color bar (not a pill
badge — more like a status indicator), title, repo, and a collapsed-by-
default signal strip (age · comments · maintainer-scoped?) in mono,
small, secondary color. Click/expand reveals the full score breakdown.

ASCII wireframe (issue card):
+-|-------------------------------------------+
+-| react-query · TS              [EASY]      |
+-| Fix typo in useQuery docstring             |
+-| 3d old · 2 comments · maintainer scoped    |
+-|-------------------------------------------+
  ^ color bar (easy/medium/hard) sits on left edge, not a pill

## Signature element
The "score breakdown" readout — when you expand a card, you see the
actual signals (age, comment count, scoped-by-maintainer, repo size)
laid out like a diagnostic report with their weights, not just a single
number. This is the one thing this product has that GitHub's own labels
don't: it shows its work. Transparency as a UI element.

## Motion
Minimal — a quiet hover lift on cards, an accordion expand for the score
breakdown (this should feel satisfying, like opening a panel). No
page-load choreography; the target user wants to scan results fast,
not watch an animation.

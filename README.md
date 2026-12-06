[![make.fun competition](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206)
[![make.fun rank](https://make.fun/badge/news-image-20261206/semutadv/news-image-20261206-entry/rank.svg)](https://make.fun/bounty/news-image-20261206)
[![make.fun reward](https://make.fun/badge/news-image-20261206/semutadv/news-image-20261206-entry/reward.svg)](https://make.fun/bounty/news-image-20261206)

# The Sunday Ledger — 6 December 2026 in one page

An entry for the make.fun contest **news-image-20261206**, "Sum up 6
December's world news in one image".

`main.ts` is a small Node program (standard library only) that draws a
complete broadsheet front page for Sunday 6 December 2026 — masthead,
the Hormuz tanker lead, six main stories, a rail of further headlines
and a timed wire briefs column — into a pixel buffer with a hand-drawn
5x7 bitmap typeface, and writes it as a 1024x1024 PNG to
`/output/entry.png` (or to `$MAKEFUN_OUTPUT_DIR` when set).

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Every story on the page was reported on 6 December 2026 by the wire
services and outlets credited in the footer of the page itself. The
headlines are this paper's own; the facts are as reported.

## Layout of the page

- **Masthead** — the paper's name, the date line (Sunday 6 December
  2026) and the edition line: 33 stories from one day.
- **The lead** — five tankers ablaze in the Strait of Hormuz, with an
  "Also on Sunday" rail beside it (Gaia's star map, Barcelona in Vigo,
  Europa Clipper, NATO over Ukraine, Lavrov, the South China Sea).
- **Six main stories** — Reko Diq, Fort Hood, Kyiv, Jerusalem, Banjul
  and the Fujian tunnel fire, each with a short standfirst.
- **The Day in Brief** — twenty wire briefs with GMT times, from Gaza
  City at 00:40 to Hadjar's Abu Dhabi pole at 08:00.
- **Footer** — the reporting credits and Friday's closing figures
  (Brent, Nasdaq, Nikkei, gold, Bitcoin).

The renderer draws at twice the final size and box-downsamples, so
the bitmap letterforms come out smooth; the output is deterministic
and byte-identical between runs.

# Performance

Measured on 17 December 2026 with Chrome and `npx http-server`, gzip on. "Before" is the new film added to the old site, before any optimisation.

The test Mac is a 1.1GHz dual core, and its free speed changed between runs. Old and new Lighthouse runs alternated in one sitting. The "after" column is the final build, measured shortly afterwards. Expect a few points of variation.

## Lighthouse, median run

| | Before | After | Target | |
| --- | --- | --- | --- | --- |
| Mobile score | 64 | 93 | 90 | Met |
| Mobile LCP | 7.8s | 0.9s | 2.5s | Met |
| Mobile TBT | 138ms | 224ms | 200ms | Missed |
| Mobile CLS | 0.061 | 0.008 | 0.1 | Met |
| Desktop score | 84 | 98 | 95 | Met |
| Desktop LCP | 2.4s | 0.8s | | |

Mobile runs, before: 58, 64, 72. After: 91, 93, 96. Desktop runs, before: 62, 84, 96. After: 92, 98, 100. LCP, TBT and CLS "after" are medians of their own.

Mobile TBT is missed by a small margin (207, 224 and 318ms). Most of it is the first layout of the page, while the film is starting. The "before" figure is low because the old page was still downloading when the test ended.

### After the cleanup, 20 December 2026

Old and new builds alternated in one sitting: six mobile runs and three desktop runs each, medians.

| | Before the cleanup | After |
| --- | --- | --- |
| Mobile score | 92 (75 to 98) | 92.5 (89 to 98) |
| Mobile LCP | 1.0s | 0.9s |
| Mobile TBT | 348ms | 255ms |
| Desktop score | 98 | 100 |
| Images after scrolling the whole page, desktop | 930KB | 424KB |
| Images after scrolling the whole page, phone | 704KB | 512KB |

Mobile TBT still misses the 200ms target and swings a lot between runs on this Mac.

## Loading on a phone, slow 4G and 4x slower CPU

| | Before | After | Target | |
| --- | --- | --- | --- | --- |
| Film starts | Never, site opened after 10.9s | 1.9 to 2.3s | 2.5s | Met |
| Loaded before the film, without video | 402KB | 138 to 165KB | 400KB | Met |
| Requests before the film | 58 | 10 to 15 | 25 | Met |
| Whole page, without video | 797KB | 627KB | 1.5MB | Met |
| Video | 6.8 to 9.0MB | 2.6MB for both files | | |

In one earlier run on a very busy machine the film missed its 2.5s limit, and the site opened without it at 3.8s.

On desktop the whole page without video went from 2.2MB to 1.0MB.

## File sizes

| | Size | Budget | |
| --- | --- | --- | --- |
| JS, gzipped | 34KB | 60KB | Met |
| CSS, gzipped | 9KB, plus 2.5KB inline | 25KB | Met |
| Inline first-screen CSS | 7.5KB | about 6KB | Missed |
| `intro-film.mp4` | 2.91MB | 3.5MB | Met |
| `intro-film-m.mp4` | 1.09MB | 1.2MB | Met |
| `hero-loop.mp4` | 0.67MB | 4.5MB | Met |
| `hero-loop-m.mp4` | 0.30MB | 2.5MB | Met |

The budgets for the hero were set for the full 60s video (`hero-ivb.mp4`, 2.79MB, and `hero-ivb-m.mp4`, 1.49MB). Those now load only on "Hear my 60s intro".

The inline CSS covers both the film and the hero, at every screen size. It is 2.5KB over the network.

## Scrolling at 4x slower CPU

| | Before | After | Target |
| --- | --- | --- | --- |
| Phone, average | 59fps | 56fps | 60fps |
| Phone, tasks over 50ms | 0 to 2 | 2 | 0 |
| Desktop, average | 45fps | 39fps | 60fps |
| Desktop, tasks over 50ms | 10 to 20 | 4 | 0 |

Missed. There are fewer long tasks on desktop, but the average did not improve on this Mac. On the phone test, every section except About runs at 59 to 61fps, and both long tasks (280 and 179ms) fall at the same moment in About. Desktop stays slowest in the Work gallery, at 24fps. It moves 24 cards in 3D. Since the cleanup the gallery loads only when someone opens it; scrolling has not been measured again.

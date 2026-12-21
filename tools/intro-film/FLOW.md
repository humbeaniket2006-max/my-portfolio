# Site flow

How the page loads, how the intro film runs, how it hands off to the hero, and what keeps running afterwards.

## Load order

Sections, top to bottom: preloader film (`#preloader`, fixed on top, `body.loading` blocks scrolling), hero (`#hero`), About (`#about`), Work (`#proj-wrapper`), Journey (`#journey`), Skills (`#skills`), Awards (`#awards`), Contact (`#contact`). Marquees follow the hero and Work.

What happens, in order:

1. `index.html` arrives with the critical CSS inlined (variables, base, preloader, hero). The rest (`css/site.min.css`) and Google Fonts load without blocking.
2. A small boot script right after `#plfilm` picks the video size once (900px or narrower adds `is-m` to `<html>` and uses the `-m` files). Every video and poster URL ends in `?v=` plus a hash of the file. `npm run build` updates those, so run it after changing anything in `assets/video`. If the film should not play it adds `no-intro` and downloads nothing for it. Otherwise it loads the poster and starts the film download.
3. `js/site.min.js` runs `runPreloader()`. Meanwhile it waits for the stylesheet, then fills the marquees, Journey, Skills, Awards, Contact, the project modal and the six featured projects, one idle slice each. The zero-gravity spiral is built when it is within 900px of the screen.
4. Once the intro has ended and the sections exist, it starts the nav state, hero parallax and sound button, then reveals, About counters and the animation sleeper.
5. After the page `load` event, when idle: project schema and Google Analytics.

The film is skipped when: it has been seen before (`intro-seen` in localStorage; "Replay intro" in the footer clears it), reduced motion is on, data saver is on, or the browser reports a 2g or 3g connection.

## What runPreloader(onDone) does

1. With `no-intro`, it calls `finish()` straight away.
2. Otherwise it builds the welcome lines and plays the film as soon as 3 seconds are buffered (`BUFFER_AHEAD`).
3. At 1.5s after navigation it calls `play()` anyway, because iOS does not buffer ahead on its own. If nothing is playing at 2.5s (`START_BY`), it fades to the hero.
4. While the film plays, `tick()` updates the lines, caption, bars, counter and shade from `film.currentTime`.
5. Halfway through, it starts loading the hero video and parks it at 4.267s (`HERO_CUE`).
6. If the film stands still for 1.5s (`STALL_MS`), it fades to the hero. Time in a hidden tab does not count.
7. `leave()` runs once: film end, Skip, Enter, Escape, error or stall.
8. `finish()` hides the overlay, unloads the film, plays the hero, shows the nav, reveals the title (`#hL1`, `#hL2`, `#hSub`) and calls `onDone`.

## Hand-off to the hero

The film lands on the hero video itself: its last 3.5s are `hero-loop.mp4` from 0.73s, pulled back slowly to the full frame. Its last frame is the hero at 4.233s, so `HERO_CUE` is the next frame, 4.267s. `cut_film.py` prints the value.

- **Framing:** one rule in `css/preloader.css` sets `object-fit`, `object-position` and `scale(1.06)` for the poster, the film and `.h-img`. The wide files use 68%. The square `-m` crops use 61%, which centres the TV.
- **Brightness:** `.pl-shade` and `.h-overlay` share one gradient. The shade fades in over 2.8s, starting 3s before the end.
- **Swap:** the film holds its last frame until the hero has decoded the frame at 4.267s (at most 1.5s), then the overlay fades out in 0.25s.

Skip, Enter, Escape, errors and stalls start the hero at 0s with a 0.5s fade.

The `-m` files are a 720x720 crop of the 1280x720 originals, starting at x=560. If you change the hero video or its framing, update the film and both crops.

`hero-loop*.mp4` is the first 18.7s (562 frames) of `hero-ivb*.mp4`, copied without re-encoding and without sound, so every frame is identical. Cut it again if `hero-ivb` changes: `ffmpeg -i hero-ivb.mp4 -t 18.66 -an -c copy -movflags +faststart hero-loop.mp4`.

## Overlay lines

From `LINES` in `js/preloader.js`, in film seconds. Each line starts fading 0.5s before its end time.

| Line | Start | End | Picture |
| --- | --- | --- | --- |
| Welcome. | 0.6 | 2.6 | Marina Beach shoreline |
| I'm Aniket Humbe. | 3.0 | 5.2 | Rising from the beach toward the city |
| I build MCP servers and AI agents. | 6.5 | 9.6 | Dusk, through the window |

The caption shows from 0.5 to 2.6. The letterbox bars slide away from 10.5, over 1.8s.

**`cut_film.py` makes the current film (13.7s)** from two older ones in the git history. Its header has the commands.

- 0 to 5.8s: the drone flight over Marina Beach into the dusk skyline. Normal speed for 4s, then it gathers speed and pushes in. It used to drift almost to a stop before the join.
- 5.8 to 6.3s: dissolve to the building.
- 6.3 to 10.2s: the last clip of the first (Manhattan) film, at its own speed with its own frames. One frame is added where the clip had lost one.
- 10.2s to the end: the landing, one slow pull-back that eases to a stop. In the older films it took one second and looked rushed.

`edit_intro.py` made the Manhattan film. `slow_ending.py` made a slowed ending that is no longer used, but `cut_film.py` borrows its in-between frames for the skyline.

## Animation loops

| Loop | Starts when | Stops when |
| --- | --- | --- |
| Film overlay, `preloader.js` | Film starts playing | Intro ends |
| Hero parallax, `hero-parallax.js` | Pointer moves over the hero (mouse only) | Layers settle, or hero leaves the screen |
| Work gallery, `project-gallery.js` | The stage is on screen or is used (mouse only) | Off screen, tab hidden, a project pop-up is open, or at rest about 9s after the last input |
| Tool tilt, `tool-tilt.js` | Pointer enters a tool tile | Tile settles |
| About counters, `about-stats.js` | Tiles come into view, once | Count finishes |
| Nav and progress bar, `nav.js` | Scroll, one frame at a time | Same frame |

CSS animations (marquees, Journey pulse, italic drift, scroll hints, sound bars) pause when their section is off screen or the tab is hidden (`js/sleep.js`). The hero video pauses off screen.

## Scroll and pointer listeners

| Where | Event | Work done |
| --- | --- | --- |
| `nav.js` | window scroll, passive | Queues one frame: nav background and progress bar |
| `project-gallery.js` | window scroll, passive | Clears the cached stage position |
| `project-gallery.js` | window pointermove | Returns at once unless dragging |
| `project-gallery.js` | stage pointermove and pointerdown, card pointermove | Tilt, drag and label |
| `hero-parallax.js` | hero pointermove, passive, mouse only | Sets the target |
| `tool-tilt.js` | tile pointermove | Sets the target |

## Backdrop filters

One: `.proj-modal`, only while a project is open and only with a mouse. Touch screens get a darker flat background. Nothing over a video uses one.

## Assets by section

| Section | Files | Size |
| --- | --- | --- |
| All | `site.min.js`, `site.min.css` | 34KB and 9KB gzipped |
| All | Google Fonts: Anton, DM Mono, Playfair Display, Syne | see PERF.md |
| Intro, phone | `intro-film-m.mp4`, poster | 1.54MB, 21KB |
| Intro, desktop | `intro-film.mp4`, poster | 2.91MB, 33KB |
| Hero loop, phone | `hero-loop-m.mp4`, poster | 0.30MB, 14KB |
| Hero loop, desktop | `hero-loop.mp4`, poster | 0.67MB, 26KB |
| Full intro with sound, phone | `hero-ivb-m.mp4` | 1.49MB, only on "Hear my 60s intro" |
| Full intro with sound, desktop | `hero-ivb.mp4` | 2.79MB, only on "Hear my 60s intro" |
| Nav | `logo.webp`, `logo-black.webp` | 2KB each |
| Work | `me-cutout-480.webp` or `me-cutout.webp` | 31KB or 72KB |
| Work | 24 posters, 480px or 720px wide, lazy | 640KB or 1MB for all 24 |
| Project modal | One poster, 720px or 960px, when opened | about 40 to 60KB |
| Journey | `logos/inhaus.webp` | 8KB |
| About, Skills, Awards, Contact | No images, inline SVG only | 0 |

## Checking a single moment

Open `/?introtest` and run `__intro.seek(7.3)` in the console. Use a server that supports range requests, such as `npx http-server`.

## The zero-gravity spiral

Posters wind down a two-turn spiral: over the head, round the back (hidden), then past the feet. It opens with the twelve projects that have `pick: 1` to `pick: 12` in `data/projects.js`. The three group filters cover all 24, and none has more than ten.

## Texture

`css/texture.css` holds all of it: fine paper grain on the light sections and halftone dots like the ones in the posters. `tools/textures/make.py` makes the files.

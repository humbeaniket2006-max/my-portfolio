# Showcase video

`record.mjs` drives the real site through a one minute tour in the installed Chrome. `finish.mjs` crops, joins and exports the recordings as a silent 1080p video.

```
npm install                          # Playwright only, no browser download
npx http-server ../.. -p 8080        # or pass the live address below
```

1. Start the computer's own screen recorder.
2. Run `SCREEN=1 VIEW=1280x720 node record.mjs site 16x9 http://127.0.0.1:8080/` and leave the mouse alone.
3. Record the Google search by hand. Google blocks automated browsers, and the script stops if that happens.
4. Export, giving each clip as `file,start,length,width:height:x:y`:

```
node finish.mjs ../../showcase/portfolio-showcase-16x9.mp4 \
  "google.mov,1.6,11.55,2880:1620:0:178" "tour.mov,13.3,52.4,2560:1440:0:176"
```

Without `SCREEN=1`, `record.mjs` captures the frames itself and prints the frame rate of each shot. That needs a fast computer. Use `9x16` for a phone-sized tour.

Needs `ffmpeg` on the PATH, or its full path in `FFMPEG`. Recordings and exports are not committed.

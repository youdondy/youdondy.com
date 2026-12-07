# youdondy.com

**A personal portfolio that lives inside a fake smartphone.**
To unlock the phone, you climb Mount Everest (8,848 m) in a one-tap jumping game, or type the passcode if you know the trick.

Live site: **https://youdondy.com**

![youdondy.com preview](og-image.png)

## What's inside

- **A phone OS in the browser:** lock screen, home screen, dock, push-style notifications, dark mode, and a "zero gravity" switch that lets app icons float around so you can grab and throw them.
- **16 apps:** profile (the portfolio itself), mail, games, browser, settings, photos, notes, calendar, calculator, weather (live Seoul weather drawn as a crayon-style SVG scene), music, flashlight, guestbook, help, and more.
- **32 mini-games:** 8848 (the Everest climb), claw machine, planet merge, brick breaker, snake, rhythm game, maze, perfect pitch, Stroop test, mental math, and others.
- **22 collectible pet characters:** each one has its own personality (MBTI), facial expressions, idle behaviors and banter. You get them from a capsule gacha and can play with them on the home screen.
- **Music player:** visitors can recommend songs. The server matches the song title to a music video automatically, and a mini player keeps it playing while you move between apps.
- **Desktop layout:** on a wide screen, a scrolling portfolio page sits on the left and the phone follows along on the right. Both read from one data file (`portfolio.js`).

## How it's built

- Plain HTML, CSS and JavaScript. No framework, no bundler, no build step.
- Games are drawn on `<canvas>` at a low internal resolution for a pixel-art look.
- Every sound effect and background track is synthesized at runtime with the Web Audio API. There are no audio files.
- App icons and illustrations are hand-written inline SVG.
- Hosted on Cloudflare Pages with a strict Content Security Policy and other security headers (`_headers`).

The serverless API behind the guestbook and song matching (Cloudflare Pages Functions) is kept in a separate private repository, so this repository contains the frontend only.

## Run it locally

No install needed. Serve the folder with any static file server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. The guestbook and song search need the private API, so those parts won't work locally.

## Note

The interface is currently in Korean.

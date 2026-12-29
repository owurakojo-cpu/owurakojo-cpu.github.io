---
title: Kay Console
summary: One control panel for a home server. Check on the computers, manage files and turn the PC on or off, even from a phone.
status: now
date: 2026-12-28
context: Personal project
tools:
  javascript: "Keeps the dashboard current and handles the uploads, file moves and power buttons."
  html: "One page that holds every part of the console."
  css: "The charcoal and amber design, and the layout that lets it all work from a phone."
  node: "Runs the console on the Raspberry Pi, so it still works when the PC is off."
  express: "Checks the password, then passes each request to the PC with a secret key the browser never sees."
  raspberry-pi: "Hosts the console. It watches over the PC from the outside."
  wake-on-lan: "The Raspberry Pi sends this signal when you press the button to turn the PC on."
  ffmpeg: "Does the video converting on the PC. The console shows its progress and can pause it."
featured: true
resume: true
color: "#171a23"
ink: "#f5a524"
links:
  - { label: Try the demo, url: /demo/kay-home-server/console/index.html }
  - { label: See Kay Home Server, url: /work/kay-home-server/ }
  - { label: See Kay Remote, url: /work/kay-remote/ }
mediaNote: The computers, files and movies in these pictures are made up for the demo.
captions:
  01-dashboard.jpg: The dashboard says in words whether everything is running.
  02-files.jpg: Files can be uploaded, moved, renamed and deleted from any browser.
  03-library.jpg: Videos that won't play in a browser are converted on their own.
  04-remote.jpg: Each computer has buttons for its screen, terminal and files.
  05-power.jpg: The PC can be woken up, restarted or shut down from here.
---

## What it does

Kay Console is the manager's side of [Kay Home Server](/work/kay-home-server/), the movie service I built for the home. Everyone else sees the movies. Whoever runs the server sees this.

The first page answers the main question: is everything running? It shows how hard the PC and the Raspberry Pi are working and how much storage is left.

From there you can:

- add, move and rename files
- watch videos being converted, or pause the work
- fix a movie that got the wrong title or poster
- find subtitles
- wake the PC, restart it or shut it down

It is also the way into [Kay Remote](/work/kay-remote/), which controls either computer's screen from the browser.

## Try it yourself

The demo opens straight into the console, with no password. Shut the PC down and watch the dashboard change. Then switch to KAY's Movies at the top of the page to see what viewers would see.

Nothing in it is a real computer, so you can't break anything.

## How I built it

The console runs on the Raspberry Pi, not on the PC it looks after. That way it still works when the PC is off, and it can send the signal that wakes the PC up.

The Pi passes each request to a small program on the PC, which only answers if the Pi sends the right secret key. The key is never sent to the browser.

---
title: Kay Home Server
summary: A private movie service for the home. Family films stream from a PC in the house to any phone, tablet, laptop or TV.
status: now
date: 2026-12-28
context: Personal project
tools:
  javascript: "Both halves of the service are written in it: the programs on the two computers, and KAY's Movies itself."
  html: "The pages of KAY's Movies, including the one that appears when there is no connection."
  css: "The dark, cinema-style look, sized to work on a phone, a laptop or a TV."
  powershell: "One script sets up the Windows PC: it installs what is needed, shares the movie folder and opens the firewall only to the home's own devices."
  bash: "One script sets up the Raspberry Pi and makes the apps start again by themselves after a power cut."
  node: "Runs the file and streaming program on the PC, and the two web apps on the Raspberry Pi."
  express: "Answers each request: list the movies, stream this one, remember where I stopped."
  ffmpeg: "Converts older video formats in the background so they play in any browser. The original file is kept."
  raspberry-pi: "Stays on all day, using very little power, so the apps are there whenever someone wants a movie."
  tailscale: "Makes the movies reachable away from home without opening the house to the internet."
featured: true
home: true
resume: true
color: "#ffb347"
ink: "#0b0b0f"
links:
  - { label: Try the demo, url: /demo/kay-home-server/index.html }
  - { label: See Kay Console, url: /work/kay-console/ }
mediaNote: The movies and posters in these pictures are made up for the demo.
captions:
  01-home.jpg: KAY's Movies opens on whatever you were watching last.
  02-movies.jpg: Every movie, sorted by folder. Home videos without a poster get one made for them.
  03-series.jpg: A series remembers which episode comes next.
  04-detail.jpg: The details for a movie, with its story, rating and cast.
  05-player.jpg: The player, with subtitles on.
---

## What it does

I built Kay Home Server to turn two small computers into a private streaming service. The movies stay in the house, and there is no subscription.

People watch through an app called **KAY's Movies**. It keeps your place, lines up the next episode, and offers subtitles and other audio languages. It installs on a phone like any other app.

Behind it is [Kay Console](/work/kay-console/), a control panel I made for the person who looks after the server, and [Kay Remote](/work/kay-remote/), which lets them control the computers from anywhere.

It runs today on a real mini PC and a Raspberry Pi.

## Try it yourself

Start a film in the demo, leave halfway, and find it waiting on the home page. The movies are made up, with short, silent clips.

## How I built it

I split the work between the two computers. A Windows PC holds the movies and does the heavy lifting. A Raspberry Pi, which uses very little power, stays on all day to run the apps.

Old video formats often won't play in a browser. The PC spots them and converts them in the background, and keeps the original.

I never open the house to the internet. Tailscale, a private network between your own devices, makes it reachable away from home. The movie app can only play films, so nobody watching can delete one by accident.

I also wrote an illustrated guide that takes someone from two unopened boxes to a working movie night.

---
title: Kay Remote
summary: Control the home server's computers from a browser. One click opens a computer's screen, terminal or files, already signed in.
status: now
date: 2026-12-28
context: Personal project
tools:
  javascript: "Sets up the remote control server and makes the one-time sign-in link behind each button."
  bash: "Installs everything on the Raspberry Pi, and can give it a small desktop on a virtual screen."
  css: "Restyles MeshCentral's screens to match the rest of Kay."
  node: "Runs the setup program and MeshCentral itself."
  meshcentral: "Does the screen sharing, terminal and file access. I set it up, connected it to Kay Console and gave it a new look."
  raspberry-pi: "Hosts the whole thing at home, so no outside company sits in the middle."
  tailscale: "The only way in from outside the house. Nothing is opened to the internet."
featured: true
resume: true
color: "#12304d"
ink: "#a9d8ff"
links:
  - { label: Try the demo, url: /demo/kay-home-server/console/index.html#remote }
  - { label: See Kay Console, url: /work/kay-console/ }
mediaNote: The computers here are made up. The screen and terminal pictures show the demo's stand-in for a remote session, not a real one.
captions:
  01-devices.jpg: Each computer has its own card, with its screen, terminal and files one click away.
  02-screen.jpg: The demo's pretend screen, with windows you can move and type in.
  03-terminal.jpg: The demo's pretend terminal.
  04-add-pc.jpg: A new Windows PC is added in three steps.
---

## What it does

Kay Remote is for the times when something on the [home server](/work/kay-home-server/) needs hands on the keyboard and nobody is sitting in front of it.

It lives inside [Kay Console](/work/kay-console/). Pick a computer, then open its screen, a terminal or its files. It opens in a new tab, already signed in.

It does the same kind of job as NinjaOne and Splashtop, which I use at work. The difference is that it runs entirely on a Raspberry Pi at home. No outside company sits in the middle, and there is nothing to pay.

## Try it yourself

In the demo, pick a computer and press Remote desktop, Terminal or Files. What opens is a pretend computer, so go ahead and type.

## How I built it

I didn't write the screen sharing itself. That comes from MeshCentral, an open-source remote control server. My part was making it fit the house: setting it up automatically, connecting it to Kay Console, making it one click to use, and restyling its screens to match the rest of Kay.

Each button makes a sign-in link that works once and expires after an hour, so there is no second password to remember.

The Raspberry Pi has no monitor, which means it has no screen to share. The installer can give it a small desktop on a virtual screen, so there is something to see.

Nothing is opened to the internet. Away from home, it is reached through Tailscale, a private network between your own devices.

## Where it stands

Setup, sign-in, the Windows installer and the new design have been checked against a real MeshCentral server. The next step is confirming a full remote session from start to finish.

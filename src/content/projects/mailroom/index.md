---
title: Mailroom
summary: Package pickup for a residential building. Residents swipe a card to see and collect their packages, and staff log each one as it arrives.
status: done
date: 2026-06-09
context: Personal project
tools:
  javascript: "Handles the rules of the mailroom: who can see what, what is waiting, and what was picked up."
  html: "The layout of each screen, from the front scanner to the admin pages."
  css: "The dark front desk look, with large text that is easy to read while standing."
  vue: "Each screen is a Vue page: the scanner, the resident's list, the staff desk and the admin panel."
  pinia: "Remembers who just swiped in, and forgets them when they leave."
  vite: "Ran the app while I built it, and packs it up for release."
  firebase: "Stores the people, cards and packages. When one is collected, it leaves the staff list right away."
  card-reader: "Types a card's number like a very fast keyboard. The app spots that burst and looks up the person."
featured: true
resume: true
color: "#64b4ff"
ink: "#0a0e17"
links:
  - { label: Try the demo, url: /demo/mailroom/index.html }
mediaNote: The people, cards and packages here are made up.
captions:
  01-scan.jpg: The front screen waits for a card. Email works too.
  02-pickup.jpg: A resident's packages, with a button to collect each one or all of them.
  03-queue.jpg: Everything waiting to be collected. Packages older than three days are marked in red.
  04-log.jpg: Staff log a new package in four short steps.
  05-users.jpg: Admins manage people, roles and cards.
  06-audit.jpg: Every check-in and pickup is kept in a log.
---

## What it does

Mailroom keeps track of packages from the moment they arrive until someone takes them home.

A resident swipes their card at the front screen and sees what is waiting for them. They press Pick Up, take the package and go. After a minute with nothing pressed, the screen goes back to the start so the next person doesn't see their list.

Staff get their own view. They log a package by choosing who it is for and which carrier brought it, then hand it over when the person comes by. Anything waiting more than three days stands out in red.

Admins register new cards, decide who is a resident, staff or admin, and can look back at who checked in or collected each package.

## Try it yourself

You don't need a card reader. Use the buttons at the top to swipe as a resident, a member of staff or an admin. Log a package for Rosa Delgado as staff, then swipe as the resident to see it waiting.

## How I built it

To a computer, a magnetic card reader is just a very fast keyboard. The app listens for that burst of typing, picks out the card number and looks up who it belongs to. The demo's buttons send the same burst, so they go through the same code as a real card.

The screens are built with Vue, and the data lives in Firebase. Changes show up everywhere at once: when a resident collects a package, it leaves the staff list without anyone refreshing the page.

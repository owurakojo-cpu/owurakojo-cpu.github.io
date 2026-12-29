---
title: StatsHub
summary: Look up any NBA player, team or game, save favorites, then predict a player's stat line and see how close you got.
status: done
date: 2025-04-22
context: Course project
tools:
  javascript: "Handles the search, the statistics and the scoring of predictions."
  html: "The structure of the player, team and game pages."
  css: "The design and layout, from the court drawing to the stat tables."
  vue: "Every page is built from shared pieces, such as the game card, the player photo and the search box."
  pinia: "Remembers who is signed in as you move between pages."
  vite: "Runs the app while I work on it, and packs it up for release."
  espn: "Where the live players, teams, games and scores come from. All of it passes through one file, so it is easy to replace."
featured: true
home: true
resume: true
color: "#fa8123"
ink: "#0b1f3a"
links:
  - { label: Try the demo, url: /demo/statshub/index.html }
mediaNote: These screens show live NBA data. StatsHub isn't connected to the NBA, its teams or ESPN.
captions:
  01-home.jpg: The home page, with search, today's games and the season's leaders.
  02-player.jpg: A player's season, recent games and career on one page.
  03-players.jpg: Every player this season, sorted by any stat and filtered by team or position.
  04-game.jpg: A finished game, with the score by quarter and every player's line.
  05-predict.jpg: Predictions scored against what really happened.
---

## What it does

StatsHub puts NBA players, teams and games in one searchable place. Start typing a name and the matches appear with their photos. Open a player for their season, recent games and career, or a team for its record, schedule and players.

The prediction game is the fun part. Pick a player and an upcoming game, then predict points, rebounds, assists, steals and threes. Once the game is played, StatsHub adds up how far off each number was and ranks your predictions from closest to furthest.

## Try it yourself

The demo is the full app with live NBA data, and you don't need an account. To see a score right away, go to Predict, choose a player and practice on a past game.

## How it's built

StatsHub started as a course project. I've since rebuilt it with a new design and live data.

It's a Vue app. Every request for NBA data goes through one file, which turns ESPN's public feed into the simple shapes the pages use. That feed isn't an official product, so keeping it in one place makes it easy to replace. The full player list loads once and is reused, which is why search and sorting respond right away.

Favorites and predictions are kept in the visitor's own browser. When someone comes back, the app looks up any games that have finished and scores the predictions that were waiting.

---
title: Nkwapa Health
summary: One place for patients, doctors and preceptors to keep profiles, find each other and message privately.
status: now
date: 2025-09-01
context: My final-year project, pitched to Akomapa
tools:
  javascript: "Used on both sides: the pages people see, and the server that decides what they may see."
  html: "The structure of every page, from sign-up to the patient record."
  css: "The design, built around the original Nkwapa logo and green."
  vue: "Builds the pages. Patients, doctors and preceptors share the same pieces but each see their own version."
  pinia: "Keeps track of who is signed in, their conversations and their visits."
  vite: "Runs the app while I work on it, and packs it up for release."
  node: "Runs the server."
  express: "Receives each request, such as sending a message or adding a reading, after checking who is asking."
  mongodb: "Stores the profiles, messages, visits and readings."
  mongoose: "Sets each role's rules: a patient must have an emergency contact, and a doctor must belong to a cohort."
  jwt: "Keeps people signed in safely, without sending their password again."
featured: true
home: true
resume: true
color: "#22705a"
ink: "#ffffff"
links:
  - { label: Try the demo, url: /demo/nkwapa-health/index.html }
mediaNote: The people and messages on these screens are made-up demo data.
captions:
  01-home.jpg: A patient's home page, with the next visit, readings and recent chats.
  02-chat.jpg: A doctor and a patient in a private chat, with other chats alongside.
  03-record.jpg: A patient's record, where clinic staff update details and add readings.
  04-visits.jpg: A preceptor's visits, both upcoming and past.
  05-people.jpg: Everyone a doctor can reach. The actions depend on both people's roles.
---

## How it started

Nkwapa Health began as my final-year project at Bridgewater College. I wanted to make communication and organization easier in clinics, particularly in underserved communities.

What you see here is the mock-up. I took it to the leadership of Akomapa, a nonprofit health organization, and pitched it to them.

That pitch is how I joined Akomapa. Today I'm a software developer there, and I help maintain the production version of Nkwapa Health. That version is separate from the one on this page, which I've since tidied up and redesigned, keeping the original logo and colors.

## What it does

Clinic conversations involve three kinds of people, and each needs something different. Nkwapa Health gives patients, doctors and preceptors their own sign-up, home page and actions inside the same app.

- **Patients** keep their contact, emergency and health insurance details in one profile, see their readings and next visit, and can message a doctor or preceptor.
- **Doctors** have a profile with their specialization, cohort and reviews, and can find patients, open their records, add readings such as blood pressure and message them.
- **Preceptors** can also set up appointments: screening, acute, follow-up or counseling.

## Try it yourself

The demo runs the mock-up in your browser, with made-up people and a stand-in for the server. Use it as a patient, a doctor or a preceptor. Send a message as one person, then switch to the other and read it from their side.

## How it's built

The front end is a Vue single-page app, with Pinia keeping track of who is signed in. It talks to an Express API backed by MongoDB.

Most of the thinking went into the data. All three roles share one way of signing in, but each has its own rules: a patient must have an emergency contact, and a doctor or preceptor must belong to a cohort. The records follow the ideas in FHIR, the standard healthcare systems use to exchange information, so a planned appointment is kept apart from what happened in the visit.

Access is checked on the server in one place. Patients can't look up other patients, and new doctors and preceptors see no patients until they are approved.

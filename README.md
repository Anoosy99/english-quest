# English Quest (working title)

Browser game where English is the tool you use to play. Saudi pixel village, A1 level.
Prototype: one playable village + one mission that uses all four skills.

## Run
```
python -m http.server 5610 --bind 127.0.0.1
```
Open http://127.0.0.1:5610 in Chrome or Edge (needed for the microphone step).

Live: https://english-quest-nu-beryl.vercel.app (auto-deploys from main on Vercel)

## What's in v0.1
- Opening scene: sunset desert drive with your uncle (radio, phone message, spoken English) → arrives at the village
- Title screen, character creator ("Who's stepping out of the car?") (skin, thobe/outfit, shemagh/ghutra/cap/hijab/hair)
- Walkable A1 Village: home, café, school (locked), souq stalls, well, Town gate; 5 NPCs
- Mission 1 "The First Order" at the café (random order each time):
  Listen (voice message → build the tray), Read (menu + special offer, typed answers),
  Speak (mic, scored on being understood, not accent), Write (reply to Noura, rule-based feedback)
- Profile: English skills kept apart from game XP; mistakes remembered; words with spaced review
- Town gate needs all four skills ≥ 60 (XP alone does not open it)
- Arabic/English UI with RTL, Arabic help lines (can turn off), chiptune music + SFX
- Cars: asphalt main road with traffic (stops and honks if you block it), your own car to drive (pick its colour)
- Saves in the browser (localStorage). No backend, no accounts yet.

## Not yet
AI writing/speaking evaluation, NPC free conversation, placement test, accounts, A2 Town.

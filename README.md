# Linux Master

[![Tests](https://github.com/SaharHalili95/linux-master/actions/workflows/tests.yml/badge.svg)](https://github.com/SaharHalili95/linux-master/actions/workflows/tests.yml)
[![Live site](https://img.shields.io/badge/live-saharhalili95.github.io%2Flinux--master-b4f36b)](https://saharhalili95.github.io/linux-master/)

A Linux course that runs entirely in the browser, in English and Hebrew. It takes a learner from their first command to certification prep, and checks every typed answer by running it in a Linux shell simulator written from scratch in JavaScript. It is an installable, offline-capable PWA with no account and no build step, and an adaptive coach that learns where each learner struggles and builds a practice stage for it.

**Live:** https://saharhalili95.github.io/linux-master/

**Stack:** JavaScript (ES2022), HTML, CSS · PWA and Service Worker · Playwright · Docker · GitHub Actions CI/CD · Lighthouse CI · axe accessibility testing

<p align="center">
  <img src="docs/screenshots/coach-en.webp" width="300" alt="The live coach: cat runs but the task is not done, gerp is flagged as a typo, grep started is flagged at the word started, and grep with started$ completes the task">
</p>

## Why I built it

Most Linux learning material assumes English, a laptop and a steady connection. I built Linux Master so that Hebrew speakers in Israel can learn Linux easily on any device, anywhere and at any time, online or offline, and so that more of them can earn official Linux certifications such as LPIC-1, RHCSA and CompTIA Linux+.

That goal set the technical requirements: a full course that works offline on a phone, practice on a real command line without a server, and answers that are checked the way Linux itself would run them.

## Engineering highlights

- **A shell simulator written from scratch** ([`shell.js`](shell.js)): a lexer and parser for a POSIX-like command line (quotes, `|`, `&&`, `||`, `;`, redirections, globs, variables, arithmetic), an in-memory file system with modes, owners and locked directories, and 69 commands including `find`, `awk`, `sed`, `sort`, `tr` and `base64`.
- **Answers are checked by behaviour, not by string matching.** A typed command is normalised first (flag order, merged flags like `-la`, quoting, spacing). If it still differs from the reference, both run in the simulator and the answer is accepted when the output matches. `sameOutput()` returns true, false or "can't tell" for unsupported commands, so the checker never guesses.
- **The simulator is tested against real Linux.** A differential test runs 692 commands in the simulator and in Ubuntu 24.04 in Docker and requires identical output.
- **No invented output.** Commands the simulator cannot run (package managers, `systemctl`, networking) show output recorded on real Ubuntu, AlmaLinux and openSUSE machines by [`tests/sandbox`](tests/sandbox).
- **An adaptive coach with a knowledge model** ([`coach-model.js`](coach-model.js), [`coach-bank.js`](coach-bank.js)). Every exercise is read into the concepts it practises: commands, options, operators, globs and root causes such as paths, permissions and quoting. 99% of the 3,232 exercises are tagged more precisely than their unit. Every answer updates the learner's record per concept, and a wrong answer is blamed only on the words that made it wrong: the simulator replays it with one word changed at a time to find them.
- **Fast on a phone.** The first screen paints before the course arrives: the shell simulator and all 97 units download once it is on screen. Lighthouse CI measures the course page and blocks any release that scores below 90 on performance.

## Features

- **97 units in 11 parts, plus 6 mock exams, about 3,200 exercises,** from your first command to every LPIC-1 v5.0 objective, plus topics from RHCSA, LFCS, Linux Essentials, SUSE SCA and CompTIA Linux+, and Ansible automation for RHCE. The full unit list is in [`materials/curriculum.md`](materials/curriculum.md).
- **Six certification tracks.** Pick one and see only its units: LPIC-1 (71 units), RHCSA (56), LFCS (49), Linux Essentials (47), SUSE SCA (43) or CompTIA Linux+ (76). Progress is shared between tracks. A seventh, RHCE in Ansible, is being built: the first 4 units of the Automation part are live, with output recorded from real Ansible runs.
- **Six mock exams,** one per certification, each with the exam's question count and pass mark. LPIC-1 has 60 questions, a 90-minute timer and a 500/800 pass mark.
- **Lessons in the style of a language-learning app:** teach cards, multiple choice, fill-in, word tiles, "what will this print?" and live terminal tasks, with lives, streaks, daily quests and a boss at the end of each unit.
- **A Practice tab** that brings your mistakes back and drills from a bank of about 1,100 command questions.
- **Your data stays yours.** Progress stays in the browser, with a backup file you can save and restore. To find the lessons that need work, the site can send anonymous daily counts per exercise (no id, name or time of day). It is off until a Supabase project is configured, and a learner can turn it off in the profile.

### From the first command to advanced topics

Every part of the course is its own world, from The Gateway (`pwd`, `ls`, `cat`) through text processing, files and permissions, processes, networking, scripting and security, to New Frontiers with topics from other certifications and The Command Tower, where one command configures many machines with Ansible. Each unit ends with a challenge, and a learner climbs through ranks as they earn XP. Below, a learner beats the last challenge of River of Text and moves on to City of Files.

<p align="center">
  <img src="docs/screenshots/play-en.webp" width="300" alt="A learner learns tar, answers a question, runs grep in the terminal, beats the challenge, and the path moves on from River of Text to City of Files">
</p>

### Certification prep

<p align="center">
  <img src="docs/screenshots/certifications-en.webp" alt="Track picker with six certifications, an LPIC-1 mock exam with a 90-minute timer, and an RHCSA mock exam task in the terminal">
</p>

### Feedback that teaches

Feedback is what turns the exercises into a course:

- **A live coach in the terminal.** After every command it says what happened without giving the answer away: that the task is done, that a command that works usually prints nothing, which word looks misspelled, or what an error such as a missing file or a permission problem means.
- **An explanation for every wrong answer:** what the chosen command actually does, and why it doesn't solve this task.
- **Hints on terminal tasks,** and a review of every question at the end of a mock exam.
- **A review stage built for each learner.** When the coach sees a concept the learner keeps forgetting or mixing up, it adds a stage to the path: a teach card, a card that contrasts the two commands that got mixed up, the learner's own wrong commands to fix ("find the mistake"), and new exercises generated from the course. A wrong choice is offered only when the simulator proves it prints something different. A concept counts as mastered after two different typed exercises are right without help, and it comes back inside regular lessons after 1, 3 and 7 days.
- **What the coach knows** appears in the profile: the concepts the learner has mastered and the ones still being practised.
- **A skip test** lets a learner who already knows Linux jump ahead: it asks about every stage it would skip, terminal tasks included.

In the recording at the top of this page, the coach reacts to three wrong attempts, each in its own way: `cat` runs but doesn't do the task, `gerp` is a typo, and `grep started` also matches "started backup", so the coach points at the word to fix. Then the right command passes.

<p align="center">
  <img src="docs/screenshots/lessons-en.webp" alt="A grep terminal task accepted, a wrong answer with its explanation, and the course path in part 8 with rank, streak and XP">
</p>

### Fully in Hebrew

<p align="center">
  <img src="docs/screenshots/hebrew-he.webp" width="600" alt="The course path and a terminal task in Hebrew, right to left">
</p>

## Architecture

Plain HTML, CSS and classic scripts that share one global scope, loaded in order. No framework and no bundler.

```mermaid
flowchart TB
  S["<b>shell.js</b><br>shell simulator, 69 commands"]
  U["<b>units.js, parts/</b><br>97 units, 6 mock exams"] --> A
  R["<b>recorded/</b><br>real Linux output"] --> A
  D["<b>data/</b><br>practice questions"] --> A
  S --> A["<b>app.js</b><br>lessons, exams, answer checking"]
  S --> C["<b>coach-model.js, coach-bank.js</b><br>knowledge model, review stages"]
  C <--> A
  A --> L[("localStorage")]
  A -. "anonymous daily counts, opt-out" .-> G["<b>learn-data.js</b> → Supabase<br>nightly report"]
  W["<b>sw.js</b><br>network-first service worker"] -. offline cache .- A
```

- **Content is bilingual at the source.** Every string is written as `T(hebrew, english)`, so both languages ship together and the interface switches without a reload.
- **The simulator and the coach load after the first screen,** so the first paint never waits for them.
- **Anonymous learning data:** [`learn-data.js`](learn-data.js) sends finished days once a day to an insert-only Supabase table ([`supabase/migrations`](supabase/migrations)): the page can add rows but never read, change or delete them. A nightly workflow ranks the exercises learners get wrong most and names each one by its prompt.
- **Offline and updates:** the service worker serves navigations network-first and falls back to the cache, and every asset URL is versioned, so phones pick up a new release on the next open.

## Testing

Every push runs four CI jobs, and GitHub Pages deploys only after all of them pass.

| Job | What it checks |
| --- | --- |
| **browser** | About 1,000 Playwright tests on 4 devices (desktop Chrome, iPhone 13 WebKit, Pixel 7, iPhone SE): lesson and game flow, the coach's knowledge model and review stages, typing checks with hundreds of generated variations, both languages, offline and update flow, layout overflow, size budget, **axe WCAG 2.1 AA** on every screen in both languages, and a safety check that none of the 202 wrong options the simulator can judge is accepted by its output |
| **course** | Plays the whole course to the end in Chromium, all 11 parts and the mock exams, as 12 parallel jobs |
| **ubuntu-answers** | Runs every correct and wrong command answer in the practice question bank on real Ubuntu 24.04 in Docker. Then the **differential test** runs 692 commands in both the simulator and Ubuntu and requires identical output |
| **quality** | ESLint, html-validate, and Lighthouse CI with hard thresholds (performance 90, accessibility, best practices and SEO 100) |

### Bugs the tests caught

- **Wrong options that were actually right.** The Ubuntu sandbox found a ROT13 distractor that decoded correctly, and a `|` option that worked by race condition.
- **Simulator drift.** The differential test caught `file` column alignment, `wc` field widths, `ls` with several operands, `cp` into a missing directory, and a missing `/tmp`.
- **Output checking too lenient.** The safety check found 15 wrong options that produced the "right" output in a too-simple fixture (for example `cat -` waiting on the keyboard, or `grep` missing a line at the end of a file). The fixtures were made richer until it reached 0.
- **Phones.** The stats row overflowed on iPhone SE, and long answers overflowed narrow screens.
- **Mixed languages.** A scan for Hebrew characters in the English UI found sentences assembled from Hebrew fragments.

## Development

```bash
cd tests && npm ci && npx playwright install chromium webkit
npx playwright test        # browser tests (serves the site itself)
npm run sandbox            # answers on Ubuntu in Docker
npm run diff               # simulator vs Ubuntu
bash sandbox/db-check.sh   # Supabase rules on a throwaway Postgres in Docker
npm run quality            # lint + HTML validation
npx lhci autorun           # Lighthouse
node screenshots.js        # regenerate README screenshots (site on :8766)
```

## Install on a phone

Open the site in Safari or Chrome and choose **Add to Home Screen**. After the first load it works without a network.

## Author

Built by **Sahar Halili**, B.Sc. in Computer Science (HIT). [LinkedIn](https://www.linkedin.com/in/sahar-halili) · [Portfolio](https://saharhalili95.github.io/html-portfolio/) · [GitHub](https://github.com/SaharHalili95)

## Legal

© 2026 Sahar Halili. All rights reserved, except the third-party material credited on the page linked below.

Linux Master is an independent project and is not affiliated with LPI, Red Hat, the Linux Foundation, SUSE, CompTIA or OverTheWire. Certification names are marks of their owners. See the [legal, privacy and accessibility page](https://saharhalili95.github.io/linux-master/legal.html).

# Build Tracker VI

**Live tracker of community PC compatibility & recompilation efforts.** Build Tracker VI is a static GitHub Pages dashboard for community projects. The data refresh scout can run without paid API keys; optional integrations can be enabled with secrets.

- One headline progress bar shows the closest effort, with the top projects pinned to it.
- The dashboard tracks the reported release of Xbox Series executable v1.0.2.1 and measures PC compatibility layer progress.
- A leaderboard card per effort shows its own bar, milestone ladder, groundwork breakdown, what works and what's blocking.
- Further sections cover the watchlist of early projects, a toolkit of asset tools, the scout's inbox of new candidates, and fake-download warnings.

No game files, keys or executables are hosted or linked.

## Deploy on GitHub Pages

1. Create a new GitHub repository and push this folder to its `main` branch.
2. In the repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Settings → Actions → General** and make sure workflows are allowed.
4. Open **Actions → Scout → Run workflow** to run the first scout. It commits fresh data and deploys the site.

Each deploy also runs `scripts/build-site.mjs`, which turns `data/tracker.json` into pages search engines can read: one page per news story (`news/<id>.html`), a news archive, an RSS feed (`news/feed.xml`) and `sitemap.xml`. The Pages workflow sets the repository's GitHub Pages URL for canonical, RSS, social and sitemap metadata. It then pings [IndexNow](https://www.indexnow.org/) with changed URLs. For Google, add the published site in Search Console and submit `sitemap.xml`.

From then on, `Scout` runs every 3 hours (00:17, 03:17, 06:17 … UTC) on GitHub's servers, so no computer of yours needs to be on. Any push to `main` redeploys the site through `Deploy site`. To change the frequency, edit the `cron` line in `.github/workflows/scout.yml`. For example, `17 6 * * *` runs it once a day. GitHub can delay scheduled runs by a few minutes when it's busy.

## What the scout does (`scripts/scout.mjs`)

1. **Refreshes** every tracked repo: stars, forks, issues, last push, commits in the last 7 days, and whether it's gone (404, or 451 for a DMCA block). It also hashes each README to notice changes.
2. **Spots claims.** If a README newly says GTA VI boots, reaches the menu or runs at some FPS, the card shows an "unverified claim" banner and the change feed records it.
3. **Discovers** new repos from GitHub and GitLab searches (`scout.queries` in `data/tracker.json`), Hacker News, Bluesky, Mastodon, Lemmy and 4chan, plus Reddit and X when keys are set, by pulling GitHub links out of posts. It also gathers **headlines** from the Google News and Bing News feeds, keeping only stories about the leak, ports, takedowns, scams or official news. And it **watches GitHub's public DMCA log** for new Take-Two or Rockstar notices, flagging any tracked project they name. On 4chan it uses the free read-only API, at one request per second. It opens only /v/ threads that mention GTA VI together with port terms (recomp, emulator, leak, executable, GitHub…), plus /vg/'s /gtag/ and /emugen/ generals. Change the boards with `scout.chan.boards`. Nothing from 4chan is shown on the site except, indirectly, repo names that pass every filter.
4. **Filters out spam** such as clone networks, download lures and "PC installer" repos. Their names are counted under *There is no download*, never linked.
5. **Filters out copies.** Re-uploads of tracked projects are flagged when they reuse a tracked project's name or have a README that is 60% or more identical, renamed copies included. Original fan games and repos without a real README are skipped too. Candidates already waiting are re-checked every run.
6. **Scores substance** from code language, size, technical depth, status tables, tests and commit activity. Repos with real code go to **New candidates**, shown as plain text and not linked until reviewed. Thin or off-topic ones are remembered and skipped.
7. **Writes news** when `ANTHROPIC_API_KEY` is configured. Without it, news generation is skipped and the scout continues normally.
8. **Records** a change feed, the day's leader score for the sparkline, and a run summary.

### Optional secrets (Settings → Secrets and variables → Actions)

| Secret | What it enables |
|---|---|
| `ANTHROPIC_API_KEY` | Optional AI review and news writing. Not needed to build the site or run the scout. |
| `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET` | Optional Reddit search. Reddit is skipped if credentials are absent or access is unavailable. |
| `X_BEARER_TOKEN` | Optional X search; omit it to keep the scout keyless. |

Without these optional secrets, the scout still runs on its public sources. GitHub's anonymous rate limit is lower; set the free workflow `GITHUB_TOKEN` for higher limits. Private or unauthenticated GitHub repositories are treated as unavailable and do not stop the static site build.

### Daily Claude editor (alternative to an API key)

Instead of `ANTHROPIC_API_KEY`, a scheduled Claude session on the maintainer's PC can run once a day, following [EDITOR.md](EDITOR.md). It re-scores changed projects, reviews candidates, verifies leads, keeps the countdown accurate and writes news, then commits `data/tracker.json`. It also reads 4chan's /v/, /vg/ and /g/ in full through `tools/chan-scan.ps1`, which gathers GTA VI port discussion from live threads and the public archives into a local digest (`.chan/`, never committed). The scout only picks GitHub links out of those threads. It uses the maintainer's Claude plan and needs no separate billing. It runs while the Claude desktop app is open; a missed run happens on the next launch.

## Editing the data by hand

Everything lives in `data/tracker.json`:

- `efforts[]`: each effort has a `tier` (`tracked` puts it in the race, `watchlist` lists it below). Each also carries `groundwork` (four 0–1 values), `gta` (`loads`/`boots`/`menu`/`ingame` are 0, 0.5 or 1, plus `fps` and `stability`), and short `highlights` and `blockers`.
- `exe`: records the reported Xbox Series executable v1.0.2.1 release. The tracker measures PC compatibility layer progress.
- `candidates[]`: move one into `efforts` to promote it, or into `ignored` to dismiss it.
- `teamBars[]`: a team tracked on its own goals, shown as a collapsed card under the headline bar. Each has `parts` (`label`, `weight`, `note`, and either `value` from 0 to 1 or `current` against `target` with a `unit`, such as 17 of 30 fps), and its score is their weighted average. `avatar`, `summary`, `goals`, `later` (plans for after 100%), `access` and `updatedAt` are optional. Team bars aren't ranked and don't count in the headline.
- `site.heroImage`: the hero photo (see below). An optional `site.heroCredit` adds a credit line under it.

Scoring is in `assets/js/scoring.js`, shared by the site and the scout. Groundwork fills 0–25%. After that, milestones sit at Exe runs 25, First frame 40, Main menu 55, In-game 70, 30 FPS 85 and Stable 100.

## Hero photo

The hero uses `assets/img/hero-miami.jpg`. `assets/img/social-build-tracker.png` is the Build Tracker VI share card.

## Local preview

Any static server works. On Windows without Node or Python:

```powershell
powershell -ExecutionPolicy Bypass -File tools/serve.ps1 -Port 8080
```

Then open http://localhost:8080. To try the scout locally with Node 20+, run `node scripts/scout.mjs --dry-run`. Setting `GITHUB_TOKEN` avoids the 60-requests-per-hour anonymous limit. Generate the news archive, RSS feed and sitemap with `node scripts/build-site.mjs`; the build needs no API keys.

## Disclaimer

Fan-made and unofficial. Not affiliated with Rockstar Games, Take-Two or Microsoft. Scores are editorial estimates from public READMEs, commits and issues, and self-reported claims are labelled. Maintainers who think their project is mis-scored can open an issue with evidence.

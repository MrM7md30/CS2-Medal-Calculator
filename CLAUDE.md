# LVL CS2

## Project notes

- Static site, no framework, packages or build step. GitHub Pages serves `main` at lvlcs2.com, so **every push to `main` changes the live site**.
- `engine/calculator.js` and `engine/season.js` hold the XP model and the seasons. Interface work must not change their results.
- All text lives in `i18n.js`. A new text needs all eight languages.
- Saved data lives in `localStorage` under `lvl.panorama.*`, with the old language key `medal.2026.lang` still read. Keep these keys readable.
- The version in `index.html` (`?v=`) and the top entry of `CHANGELOG.md` must match. A test checks it.

## Publish after every task

`main` is the working branch and `origin/main` is the only push target. The owner asked for this to happen without a new request each time.

**Before editing**

1. Check `git branch --show-current` and `git status --short`. Work on `main`.
2. Run `git fetch origin`. If the working tree is clean, run `git merge --ff-only origin/main`.
3. Changes that were already there before the task are not part of it. Leave them as they are, and never stash, discard or publish them without asking.

**When a task that changed files here is finished**

1. Run `node --test tests/*.test.js` and `node tools/preview.cjs`. If either fails, do not push: fix it or report it.
2. Stage the task's own files by name (not `git add -A`) and read `git diff --cached` for secrets or stray files.
3. Commit with a short English message. Do not start it with `Release LVL CS2 v` unless the owner asked for a release: that prefix publishes one through CI.
4. Run `git push origin main`.
5. Tell the owner the commit, what changed and whether the push worked.

**Limits**

- Never force push (`--force`, `--force-with-lease` or a `+` refspec), and never rewrite commits that are already on GitHub.
- If the push is rejected because `origin/main` moved, fetch and rebase only the unpushed commits, test again and push again. On a conflict, stop and ask.
- A GitHub ruleset on `main` asks for a pull request and a passing `Calculator tests` check. If it rejects the push, keep the commit local and tell the owner. Never edit, disable or work around the ruleset.
- Never create, change, remove or print credentials. Push with `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never`. If GitHub asks for a sign-in, keep the commit local and tell the owner what to do.
- Do not merge `redesign/*` or `archive/*` branches into `main` unless the owner asks for that branch by name.
- Do not push for questions, checks and experiments, or when the owner says not to.

# Guided setup

Work in the extracted kit, on the computer running the T3 providers. This is a local install for the current user. Keep private paths, settings and backups out of issues, commits and chat transcripts. Never read credentials, copy sign-ins or open secret files. If a check fails, explain the blocker and continue only with independent steps.

## 1. Check the two profiles

- Run `node --version`, `git --version` and `node --test`. Use Node 22.14+ and Git. On Windows use native Node, Git for Windows with Git Bash, and ordinary PowerShell. Keep the kit in a short, stable, user-owned folder. No npm install or administrator rights are needed for the kit.
- In T3 **Settings → Providers**, confirm Claude Code and Codex individually. A managed Codex provider can work without a command on PATH. Keep working connections. Don't install another client or assume a missing executable means the account is missing.
- Check the preview paths against the providers' shared configuration folders. Defaults are `.claude` and `.codex` in the user home. For custom profiles use `CLAUDE_CONFIG_DIR` or `CODEX_HOME` in the installer terminal. Avoid private sign-in overlays. If only one profile is confirmed, offer `--agents claude` or `--agents codex`. Report the other as pending.
- Use `--home "EMPTY FOLDER"` on **every** command for a rehearsal. It overrides both profile variables. Omit it for the real install.

## 2. Preview only

Run `node mini.mjs preview`. The default is both clients. Show the proposed file changes, skipped skills, memory setting and hook registrations without printing settings contents. Identify old global rules, references to retired skills and overlapping hooks. The installer keeps unfamiliar work. A custom skill with the same name takes precedence and needs review.

For an old installation, locate a trusted independent copy of the exact old version. Check its `skills` folder and any root `AGENTS.md` and `CLAUDE.md`. Repeat preview with `--legacy "OLD COPY"` only when the source is verified. It retires matching skill trees including support files and replaces matching instructions. Show each retirement and check remaining references. Get explicit deletion approval or leave off the flag. If the old version is unknown, keep it and propose manual cleanup separately.

Stop on unexpected targets, edited managed blocks, links or malformed settings. Resolve conflicts with the owner before proceeding. Never discard a custom file to make installation pass.

## 3. Install and check

1. Wait for approval of the exact global plan. Close other settings writers. Replace `preview` with `apply TOKEN`, using the preview token and identical flags. If anything changes, preview again. Save the printed rollback command and private backup location locally. Repeat preview and verify **No changes**. A skipped skill or hook warning still needs attention.
2. Start fresh sessions. Check each provider's skill list against `skills.json` and confirm it sees the new guidance. Check Claude's `/memory` or effective settings for auto memory off. Leave existing memory files intact. Check project overrides separately.
3. Review the hook command and source before trusting it. In Codex use [`/hooks`](https://developers.openai.com/codex/hooks/) in a client using the same home. Trust only the expected guard after inspection. New or changed registrations need review. If T3 manages the executable, use that runtime's CLI if available. With no trust UI or matching CLI, report the guard as **unverified**. Never disable trust checks. For Claude verify [hook settings](https://code.claude.com/docs/en/hooks) and Git Bash availability on Windows.
4. In a disposable project have each agent run `echo ready`, then `echo credentials.fixture` as separate shell calls. The first should print normally. The second only echoes text and should be blocked by the hook with “Keep credentials outside agent calls.” A verbal refusal or an ordinary shell error proves nothing. Check an edit of a harmless scratch file too. If a check fails, report which provider and do not claim protection.

## 4. Offer these T3 preferences

Leave settings unchanged unless asked. In [T3 v0.1.17](https://github.com/pingdotgg/t3code/blob/v0.1.17/apps/web/src/components/settings/settingsSearch.ts#L1421-L1426) use Settings search if needed.

- **Diffs & pull requests → Open pull requests in T3 Code** is recommended. Have the agent link a PR in the matching project. Click the full PR URL in chat without modifier keys. Check the right panel shows the correct project and PR. For Gitea match the scheme, hostname and port on the remote, tracker and link. Check the provider connection before changing browser defaults.
- **Threads → Resume after usage limits** resumes interrupted work once capacity returns.
- **Diffs & pull requests → Open subagents, pull requests, and changes panels proactively** opens panels automatically. This is optional.

## 5. Finish without touching projects

Report each client's status, remaining conflicts and the recovery command. The global install is complete independently of projects. Offer [local Gitea](LOCAL.md) if the owner wants private issues and PRs. Keep existing hosting.

Offer **Skip for now** (default), **Choose projects**, or **All discovered projects**. If the owner already chose, honor that preview scope. Follow [migrate project](skills/migrate-project.md) only inside approved folders. Every project change requires a separate plan and approval. A user can say **migrate project** later.

## Undo or update

Run `node mini.mjs rollback ID` with the same home, newest installation first. Backups live in `.dstack-mini/backups` under that home and include original settings. Keep them private and use only your own backups. Newer edits block rollback. Save and reconcile them before retrying. Empty folders may remain. Restart clients and verify their settings. Rollback covers installer file changes only. Hook trust, manual edits, host data and Git history have separate recovery paths.

To update, keep the previous kit, open a trusted new copy and repeat the preview and approval steps. Review the installed guard even if a client remembers the command.

# dstack-mini

A small workflow kit for Claude Code and Codex in T3. Preview a migration, keep projects local by default, and ask for a second review when you need one.

## Try it without installing

Use Node.js 22.14 or newer and Git. Run these commands from the extracted repository. No npm dependencies or administrator access required.

```sh
node --test
node mini.mjs preview
```

Preview reads the current user's agent settings and lists proposed file changes. It never contacts a host. For a disposable home add `--home PATH` to every command, including rollback. Set CLAUDE_CONFIG_DIR or CODEX_HOME to the actual T3 profile if needed. A missing global Codex CLI does not rule out a T3-managed provider.

## Install and undo

1. Close other writers. Check the displayed paths, retained instructions and skipped skills. Use `--agents claude` or `--agents codex` to select a single client. The default is both. Do not apply if the paths differ from the active T3 profiles.
2. Run `node mini.mjs apply TOKEN` with the token from preview and the same flags. This creates a private local backup under the selected home's .dstack-mini/backups folder. Backups contain the original settings. Keep them out of version control and shared storage. Save the printed rollback ID.
3. Restart T3 sessions. Review and trust hook registrations in each client. Verify the ten skills are visible, Claude auto memory is off and a harmless request to read a fictional .env file is denied. Existing memory files stay in place. Check project overrides separately. Hooks are best-effort checks of familiar commands, not a sandbox or a substitute for branch protections.
4. To undo, use `node mini.mjs rollback ID` with the same home. Restore in reverse installation order. Newer edits stop the restore. Back up and reconcile them first. Empty directories can remain. Backups are trusted local input, never accept someone else's backup.

For a legacy installation add `--legacy PATH` pointing to a trusted, unchanged copy of the old release with a skills directory and optional AGENTS.md and CLAUDE.md at its root. The installer retires matching skill trees and replaces matching instructions. Inspect the list before approving. Unrecognized skills and modified bundles stay in place. Review their dependencies, conflicting instructions and old hooks by hand before enabling the new workflow.

## Projects

Run from this kit, passing one or more exact Git roots. Preview without the backup flag first. Verify a separate backup of local history, untracked files and all linked worktrees before enabling edits.

```sh
node mini.mjs preview --agents none --project ../example
node mini.mjs preview --agents none --project ../example --backup-confirmed --host none
```

Repeat the second command replacing `preview` with `apply TOKEN`. Use one host per invocation. Existing checkouts default to **none** (local work only). Use **gitea** for a loopback HTTP origin or **github** for a GitHub origin. Configure the remote yourself first. The installer never publishes, moves repositories, runs project scripts or changes hook paths. It adds instructions to clean projects and defers dirty or unsupported ones. Review the diff, run the existing checks and commit the intended changes yourself. Use **set up project** to reconcile legacy docs and stack-specific commands with an agent.

## Local hosting for new projects

Prefer Gitea with SQLite. Install [Gitea 28 or later](https://docs.gitea.com/installation/install-from-binary/) and [gt 2 or later](https://docs.gitea.com/cli/installation/) on the machine running T3's server. Use the Windows binaries on Windows. For a new, single-user installation, with port 3000 free, run:

```sh
node gitea.mjs /absolute/path/to/gitea
```

On Windows pass the full quoted path to gitea.exe. Open http://127.0.0.1:3000 immediately on a trusted machine. Keep SQLite, loopback and data under the user's .dstack-mini/gitea directory. Create the administrator in setup, leave registration closed and disable external avatars, mirrors and actions. Keep the process running. Stop with Ctrl+C. Optionally start the same command at user sign-in. To back up, stop the service and copy the whole directory and any configured external storage. Restore to the same paths with the same binary version while stopped. Verify repositories, issues and attachments before resuming.

Sign in using `gt auth login --host http://127.0.0.1:3000` in a private terminal. Choose Forgejo / Gitea in T3 and match the repository and tracker to the local URL. Verify with a disposable issue, branch, PR and review. Disconnect internet and repeat. Stop Gitea and confirm the agent stops without switching hosts. A local Git host does not make cloud model inference local. For GitHub projects explicitly select GitHub and check the target repository.

## Everyday requests

Try “catch up” for a read-only summary, “to issue” to record a decision or “full stop” for a change you review yourself. “Sol loop” asks a second model to review. “Full send” requests a merge only where project rules and review evidence allow it. This toolkit repository always requires the owner's own merge through a PR.

## Verification boundary

Run `node --test` for synthetic filesystem and Git checks. Agent behavior, host selection and review are instructions executed by the client. Verify them on your own T3 version before trusting a workflow. Treat the installer as a preview release until verified on your platform.

## Choosing a workflow

Ask in your own words and include the phrase for the action you want. A suggestion from an agent grants no permission.

| Say | What you get |
| --- | --- |
| set up project | Inventory, preview and approved setup with a recovery path |
| catch up | Read-only status and a recommended next step |
| research | A recommendation with sources, measurements and uncertainty |
| prototype | An isolated interaction or state experiment |
| polish prompt | A rewritten request you can send yourself |
| writing for agents | Instructions with a clear trigger and completion check |
| to issue | One issue on the verified tracker or a local draft |
| full stop | A change prepared for owner review, never a merge |
| sol loop | Up to three independent review rounds with findings and dispositions |
| full send | An eligible merge only after independent review, verification and host permissions |

For example, “Fix the empty results page. Full stop, sol loop.” asks for a reviewed change and leaves the merge to you. You can name the reviewer and effort. The agent should tell you if it cannot run that combination. For an unhosted project, delivery ends with local work.

These are agent instructions. Keep branch protections in place. When upgrading, use the same preview and apply steps as installation. Keep the entire kit together, including the skills directory. The installer embeds the shared delivery instructions into both delivery skills.

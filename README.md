# dstack-mini

Give Claude Code and Codex in T3 the same eleven workflows. Get a recommendation when a skill would help, keep private work local and decide when to involve a second reviewer.

## Start here

Download the kit with **Code → Download ZIP** or use a trusted local copy. Extract it into a permanent folder and open that folder in T3 Code. Paste this into a new thread.

> Walk me through SETUP.md. Check my T3 providers and preview dstack-mini. Explain what changes, what stays and how I can undo it. Wait for my approval before installing. Offer project migration separately at the end. Keep my projects local unless I choose otherwise.

The kit needs Node.js 22.14+ and Git. It works from a local copy on Windows or Linux with no npm dependencies. The [setup guide](SETUP.md) covers existing installations, T3 settings, hook trust, updates and rollback. You can inspect it first with these commands in the kit folder.

```sh
node --test
node mini.mjs preview
```

The global install adds instructions, skills and a guard for each chosen client. It turns off Claude auto memory and keeps existing memory files. It preserves unfamiliar skills and backs up changed files. Review old instructions and hooks that still apply. Guards catch common mistakes only. Use provider permissions and branch protections too.

## Choose per project

| Mode | Where the work goes |
| --- | --- |
| Local only (default) | Files and Git on this machine. No issue or PR service. |
| [Local Gitea](LOCAL.md) | Private issues, branches and PRs on this machine, even without internet. |
| GitHub | Issues and PRs on the GitHub repository you explicitly select. |

Hosting locally keeps repositories off public servers. Cloud agents still receive the context you share. Setup never creates remotes or publishes projects.

Say **migrate project** to preview existing repositories. [The skill](skills/migrate-project.md) offers a selection or all discovered projects and defers dirty checkouts. The installer can add project rules. Rewriting old docs or reorganizing files is separate work.

```sh
node mini.mjs discover --root "../projects"
node mini.mjs preview --agents none --host none --project "../projects/example"
```

## Choosing a workflow

Ask in your own words and include the phrase for the action you want. A suggestion from an agent grants no permission.

| Say | What you get |
| --- | --- |
| set up project | A minimal new project using the tools you choose |
| migrate project | Preview changes to selected existing projects, with separate approval and rollback |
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

These are agent instructions. Keep branch protections in place. This toolkit repository always requires the owner’s own merge through a PR.

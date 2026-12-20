# Private issues and pull requests

Run Gitea on the same computer as T3's server and Git. This keeps hosting on that machine. Claude and Codex subscriptions still send prompts and selected context to cloud providers. Keep any material that must stay entirely offline out of cloud sessions.

## First start

1. Reuse an existing verified loopback host if available. For a new single-user host, get the native [Gitea 28+ binary](https://docs.gitea.com/installation/install-from-binary/) and [gt 2+](https://docs.gitea.com/cli/installation/) for your operating system. Check the published checksums. Name the CLI `gt.exe` on Windows or `gt` on Linux. Make it available on the T3 server's PATH and restart T3 after a PATH change. Check `gt --version` and `git --version`.
2. With port 3000 free, run `node gitea.mjs "FULL PATH TO GITEA"` from the kit. On Windows use the full path to `gitea.exe`. Leave the terminal open. Immediately open [the setup page](http://127.0.0.1:3000/) on this trusted machine. If anything else answers at that address, stop.
3. Keep SQLite, the URL `http://127.0.0.1:3000/`, and all data under `.dstack-mini/gitea` in your home. Create the administrator yourself now. Require sign-in and disable public registration, update checks and external services. Leave SSH, mirrors, actions and external avatars off. Use private repositories. Never paste credentials into an agent chat.
4. In your own terminal run `gt auth login --host http://127.0.0.1:3000`. Use the system credential store. Allow Git integration for that instance if needed. For an existing checkout, `gt auth setup-git --local --host http://127.0.0.1:3000` scopes that change to the current repository. Review any existing helpers first.
5. Create a private **sample** repository with a README. Clone it using its loopback HTTP URL. Open that checkout in T3 and select **Forgejo / Gitea** for source control and issues. Match the server, repository and tracker. Never point an existing project at a new destination during installation.

## Prove the connection

Use a disposable issue and record a decision in a comment. On a task branch change one file, open a PR referencing the issue and inspect its diff. Click the linked URL in T3. Try a summary review from a second local test account if available. Check the issue state explicitly. T3's [Gitea driver](https://github.com/pingdotgg/t3code/blob/v0.1.17/packages/source-control-forgejo/src/server/ForgejoPullRequestProvider.ts) lacks inline thread replies and resolution. Record findings in a summary.

Repeat the local Git and tracker checks disconnected from the internet. Keep cloud agents out of that check. Stop Gitea with Ctrl+C and verify the connection fails. Never redirect, queue uploads or fall back to GitHub. Start it again with the same launcher. For optional startup at Windows sign-in, create a shortcut in `shell:startup` targeting the full path to `node.exe` with the full paths to `gitea.mjs` and `gitea.exe` as quoted arguments. Use a stable kit location and the same Windows user.

## Backup and restore

Stop Gitea and confirm it has exited. Copy the entire private `.dstack-mini/gitea` directory, including configuration, SQLite database, repositories and attachments, plus any external storage. Protect the copy as sensitive data. Keep the binary version and original paths. Back up the Git checkouts separately.

To restore, stop Gitea, keep the current data intact in a separate location and restore the copy to its original paths with the same version and user permissions. Restart and check a private clone, issue, comment, attachment and PR. See [Gitea recovery](https://docs.gitea.com/administration/backup-and-restore/). Do not resume work if the copy is incomplete.

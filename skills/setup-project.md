# Set up a new project

For an existing project offer “migrate project” for a read-only preview. A global install never authorizes project edits.

1. Confirm the new folder and what the owner wants to build. Recommend local Git with no host for files alone, loopback Gitea for private issues and PRs, or GitHub by explicit choice. Follow the trusted kit's local hosting guide if needed. Creating a hosted repository, adding a remote and publishing each require permission.
2. Preview the minimal layout. Reuse tools already present. Propose real run and check commands for the chosen stack. Leave unknowns explicit. Skip extra tooling and CI by default. Initialize Git only in the approved new folder.
3. On a clean Git root, follow the kit's project preview and backup steps in “migrate project” for just that root. Verify that host rules, T3 configuration and actual destinations agree. If checks or hosting are unavailable, keep the project local and say what remains.
4. Add the approved files. Run the agreed checks, show the diff and recovery steps, and suggest one useful next action.

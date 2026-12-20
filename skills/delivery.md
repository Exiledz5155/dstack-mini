## Prepare the change

1. Restate the outcome and the evidence that would prove it. Read the project rules and inspect the branch, status, existing PR and relevant issue. Separate unrelated edits. Stop on overlap rather than overwriting work. Use a task branch off the intended base.
2. Check the project host rule before network operations. Match the T3 project, tracker, repository and every fetch and push destination. Never print credentials. For Gitea use only the configured loopback server. If unhosted, mismatched, unreachable or uncertain, work locally only. Do not switch hosts.
3. Reproduce the problem or establish a baseline. Make the smallest complete change. Exercise the affected path and run the project's checks. Inspect the entire diff, including new files. Distinguish failures you introduced from existing failures. Report checks you could not run and the resulting uncertainty.
4. Review the exact candidate as required by this workflow and repository. If review is required but unavailable or incomplete, keep the work local and explain the blocker. Keep review evidence with the change. Never upload private details or local paths.
5. For local-only work, stop with the diff, proof, limitations and next step. Otherwise refresh the target branch and reconcile new upstream work safely. If the candidate or base changes, repeat verification and required review. Push only the task branch. Use T3 to open or update one PR against the verified base. Link the PR and any relevant issue. Include the problem, approach, tests, review outcome and remaining risks.

## Follow the PR

Read current checks and review threads. Use the host's event watcher if available. On a failure, read the failing log before deciding whether to fix or retry. Reproduce real bugs and resolve feedback with evidence. Do not dismiss human objections. After edits, repeat proof and required review before pushing. Recheck the new head. If a watcher is unavailable, report what is pending without promising a future update.

If the owner changes scope or disputes the result, pause delivery and prevent an unattended merge. Mark the PR as work in progress if supported and authorized. Reconcile the objection before marking it ready again. If blocked, stop watching at handoff and give the specific blocker with a recommended next step.

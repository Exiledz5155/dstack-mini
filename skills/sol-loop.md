# Independent review

A review request alone authorizes no publication or merge. Keep a local review local. When paired with a delivery workflow, return the verdict to that workflow.

1. Establish the review range. Record the target base, merge base, candidate head, changed paths and any uncommitted or new files. Run relevant checks. A dirty candidate needs the actual diff and new files covered. Separate unrelated work.
2. In T3 check available models. Honor the requested model and effort exactly. Otherwise choose an independent reviewer from the other configured model family. Use one reviewer at a time. If unavailable, report the missing option and ask before substituting. Never send private material outside the project's allowed environment.
3. Give the reviewer a read-only brief with repository, revision range, goal, exclusions, checks and known failures. Require project rules and surrounding callers to be read. No edits, posts, pushes or subagents. Request a verdict and stable finding IDs, each with severity, location, realistic impact and smallest fix. Skip speculative features and style preferences.
4. Verify completion, executed provider, model and requested effort against T3 run metadata. A queued, failed, cancelled, mismatched or unverifiable run is not approval. Confirm the candidate did not change during review.
5. Reproduce findings. Fix material defects within scope, explain disagreements with evidence and separate optional suggestions. Stop if fixes materially expand scope or the same defect recurs. Rerun checks after changes. For any changed candidate or open material finding, request a fresh review with the prior IDs, responses and exact delta. Have the reviewer mark each resolved or still open.
6. Allow up to three rounds total. Stop early on approval with no unresolved material findings. At the limit, report unresolved or unreviewed work explicitly. Never assume a timeout or silence is approval.

Return the reviewed revisions, actual reviewer and effort, rounds, proof, diff size before and after, disposition by ID and final verdict. For a hosted delivery include a sanitized summary in the PR. For Gitea use a summary when inline replies or resolution are unavailable. Never claim an unresolved host thread was resolved.

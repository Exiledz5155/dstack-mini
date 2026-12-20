// PreToolUse warning rail. Host branch protection remains authoritative.
const deny = reason => { console.error(reason); process.exit(2) }
try {
  const {tool_name:name, tool_input:input} = JSON.parse(require('node:fs').readFileSync(0,'utf8'))
  if (!name || !input) deny('Missing tool data')
  // Ignore only a standalone literal commit message, never a chained command.
  const command = name === 'apply_patch' ? '' : (input.command ?? '').toLowerCase()
  if (/^\s*git\s+commit\s+(?:-m\s+|--message=)(?:'[^']*'|"[^"$\\\x60]*")\s*$/.test(command)) process.exit(0)
  const paths = [input.file_path,input.path,input.notebook_path,input.pattern,command]
  if (name === 'apply_patch') {
    const patch = typeof input === 'string' ? input : input.command ?? input.input ?? input.patch
    if (typeof patch !== 'string') deny('Missing patch')
    for (const match of patch.matchAll(/^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+)$/gm))
      paths.push(match[1])
  }
  const text = paths.join('\n').replaceAll('\\','/').toLowerCase()
  if (/(?:^|[\s/"'=])(?:\.env\b|\.ssh\/|credentials?\b|id_rsa\b|auth\.json\b)/.test(text))
    deny('Keep credentials outside agent calls.')
  if (/\bgit\s+(?:reset\s+--hard|clean\s+-\w*f|push\b.*(?:--force\b|\s-f\b))|\brm\s+-\w*(?:rf|fr)|\bremove-item\b.*-recurse/.test(command))
    deny('Preserve local work. Ask the owner to perform destructive operations.')
  if (/\b(?:gh|gt|fj|tea)\s+(?:pr|pulls?)\s+merge\b|\bgit\s+push\b.*[ :](main|master)\b/.test(command))
    deny('Use the reviewed T3 pull request workflow.')
} catch { deny('Could not validate tool input') }

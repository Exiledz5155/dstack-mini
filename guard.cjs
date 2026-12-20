// PreToolUse warning rail. Host branch protection remains authoritative.
const deny = reason => { console.error(reason); process.exit(2) }
try {
  const {tool_name:name, tool_input:input} = JSON.parse(require('node:fs').readFileSync(0,'utf8'))
  if (!name || !input) deny('Missing tool data')
  const text = JSON.stringify(input).replaceAll('\\\\','/').toLowerCase()
  if (/(?:^|[\s/"'=])(?:\.env\b|\.ssh\/|credentials?\b|id_rsa\b|auth\.json\b)/.test(text))
    deny('Keep credentials outside agent calls.')
  if (/\bgit\s+(?:reset\s+--hard|clean\s+-\w*f|push\b.*(?:--force\b|\s-f\b))|\brm\s+-\w*(?:rf|fr)|\bremove-item\b.*-recurse/.test(text))
    deny('Preserve local work. Ask the owner to perform destructive operations.')
  if (/\b(?:gh|gt|fj)\s+pr\s+merge\b|\bgit\s+push\b.*[ :](main|master)\b/.test(text))
    deny('Use the reviewed T3 pull request workflow.')
} catch { deny('Could not validate tool input') }

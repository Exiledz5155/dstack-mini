import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { existsSync, realpathSync } from 'node:fs'
import { read, decode } from './transaction.mjs'

function git(root,...args) {
  return execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-C',root,...args],
    {encoding:'utf8',stdio:['ignore','pipe','pipe']}).trimEnd()
}
export function inspect(root) {
  if (realpathSync.native(git(root,'rev-parse','--show-toplevel')) !== realpathSync.native(root))
    throw Error('Choose the repository root')
  const trees = git(root,'worktree','list','--porcelain','-z').split('\0')
    .filter(line=>line.startsWith('worktree ')).map(s=>s.slice(9))
  if (!trees.length || trees.some(t=>git(t,'status','--porcelain','-z','--untracked-files=all','--ignore-submodules=none')))
    throw Error('Uncommitted work in this repository or a linked checkout')
  const names = git(root,'remote')
  const hooks = git(root,'rev-parse','--git-path','hooks')
  const stack = ['package.json','pyproject.toml','requirements.txt'].filter(p=>existsSync(join(root,p)))
  const override = ['settings.json','settings.local.json'].some(file=>{
    const data = read(join(root,'.claude',file))
    return data && JSON.parse(decode(data)).autoMemoryEnabled === true
  })
  return {root,worktrees:trees.length,remotes:names || 'none',hooks,stack,override}
}
export function scaffold(root,host,put) {
  if (!['github','gitea','none'].includes(host)) throw Error('Select github, gitea or none')
  if (host === 'gitea') {
    const url = git(root,'remote','get-url','--push','--all','origin')
    if (!/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\/[^\s]+$/i.test(url))
      throw Error('Require a single loopback HTTP(S) origin for local hosting')
  }
  if (host === 'github' && !/^(https:\/\/github\.com\/|git@github\.com:)[^\s]+$/.test(git(root,'remote','get-url','--push','--all','origin')))
    throw Error('Require a single GitHub origin')
  const path = resolve(root,'AGENTS.md')
  const block = '<!-- dstack-mini -->\n' +
    'Project host = ' + host + '. ' + ({
      none:'Keep all work local. No network, issue posting, pushes or PRs.',
      gitea:'Use only the verified loopback Gitea origin and matching local tracker. Never use GitHub or external CI.',
      github:'Use the verified GitHub origin and matching issue tracker.'
    })[host] + '\nPreserve project rules, existing hooks and check commands. Run relevant lint, build and tests. Report skipped checks.\n<!-- /dstack-mini -->'
  for (const file of [path,join(root,'CLAUDE.md')]) {
    const data = read(file)
    const text = data === null ? '' : decode(data)
    if (file !== path && /(^|\s)@(?:\.\/)?AGENTS\.md\b/m.test(text)) continue
    if (text.includes('<!-- dstack-mini -->') && !text.replaceAll('\r\n','\n').includes(block))
      throw Error('Review existing host rules before changing ' + file)
    if (!text.includes('<!-- dstack-mini -->')) {
      const eol = text.includes('\r\n') ? '\r\n' : '\n'
      put(file,text + (text ? eol+eol : '') + block.replaceAll('\n',eol) + eol)
    }
  }
}

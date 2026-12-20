import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { existsSync, readdirSync, realpathSync } from 'node:fs'
import { check, read, decode } from './transaction.mjs'

function git(root,...args) {
  try {
    return execFileSync('git',['--no-optional-locks','-c','core.fsmonitor=false','-C',root,...args],
      {encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}).trimEnd()
  } catch { throw Error('Check Git, the checkout and its local configuration') }
}

function repository(root) {
  check(root)
  if (realpathSync.native(git(root,'rev-parse','--show-toplevel')) !== realpathSync.native(root))
    throw Error('Choose the repository root')
  return realpathSync.native(git(root,'rev-parse','--path-format=absolute','--git-common-dir'))
}

// Inventory only. Stop at checkouts and never select a worktree outside the requested roots.
export function discover(roots) {
  const groups = new Map()
  function visit(root) {
    try {
      check(root)
      if (existsSync(join(root,'.git'))) {
        const key = repository(root)
        if (!groups.has(key)) groups.set(key,new Set())
        groups.get(key).add(realpathSync.native(root))
        return
      }
      for (const entry of readdirSync(root,{withFileTypes:true})) {
        if (entry.isDirectory() && !entry.name.startsWith('.') &&
          !['node_modules','vendor','venv'].includes(entry.name)) visit(join(root,entry.name))
      }
    } catch { console.log('Skipped unreadable or unsupported folder:',root) }
  }
  for (const dir of roots) visit(resolve(dir))
  for (const group of groups.values()) console.log('Repository:',JSON.stringify([...group]))
  console.log('Repositories found:',groups.size)
}

function destination(root,host) {
  if (host === 'none') return
  const patterns = {
    gitea:/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\/[^\s?#\\]+$/i,
    github:/^(https:\/\/github\.com\/|git@github\.com:)[^\s?#\\]+$/i
  }
  if (!Object.hasOwn(patterns,host)) throw Error('Select github, gitea or none')
  const fetch = git(root,'remote','get-url','--all','origin')
  const push = git(root,'remote','get-url','--push','--all','origin')
  if (fetch !== push || !patterns[host].test(fetch))
    throw Error('Require one matching '+host+' fetch and push URL on origin')
  return fetch
}

export function inspect(root,host) {
  const key = repository(root)
  const worktrees = git(root,'worktree','list','--porcelain','-z')
  const trees = worktrees.split('\0').filter(line=>line.startsWith('worktree ')).map(s=>s.slice(9))
  if (!trees.length || trees.some(t=>git(t,'status','--porcelain','-z','--untracked-files=all','--ignore-submodules=none')))
    throw Error('Uncommitted work in this repository or a linked checkout')
  for (const tree of trees) {
    for (const file of ['settings.json','settings.local.json']) {
      const settings = join(tree,'.claude',file)
      const data = read(settings)
      if (data && JSON.parse(decode(data,settings).replace(/^\uFEFF/,'')).autoMemoryEnabled === true)
        throw Error('Resolve Claude memory override first')
    }
  }
  const hooks = git(root,'rev-parse','--git-path','hooks')
  const stack = ['package.json','pyproject.toml','requirements.txt'].filter(p=>existsSync(join(root,p)))
  const info = {root,host,worktrees:trees.length,remotes:git(root,'remote') || 'none',hooks,stack}
  return {key,worktrees,origin:destination(root,host),info}
}

export function scaffold(root,host,put) {
  const path = resolve(root,'AGENTS.md')
  const block = '<!-- dstack-mini -->\n' +
    'Project host = ' + host + '. ' + ({
      none:'Keep all work local. No network, issue posting, pushes or PRs.',
      gitea:'Use only the verified loopback Gitea origin and matching local tracker. Never use GitHub or external CI.',
      github:'Use the verified GitHub origin and matching issue tracker.'
    })[host] + '\nPreserve project rules, existing hooks and check commands. Run relevant lint, build and tests. Report skipped checks.\n<!-- /dstack-mini -->'
  for (const file of [path,join(root,'CLAUDE.md')]) {
    const data = read(file)
    const text = data === null ? '' : decode(data,file)
    if (text.includes('<!-- dstack-mini -->') && !text.replaceAll('\r\n','\n').includes(block))
      throw Error('Review existing host rules before changing ' + file)
    if (file !== path && /^\s*@(?:\.\/)?AGENTS\.md\s*$/m.test(text)) continue
    if (!text.includes('<!-- dstack-mini -->')) {
      const eol = text.includes('\r\n') ? '\r\n' : '\n'
      put(file,text + (text ? eol+eol : '') + block.replaceAll('\n',eol) + eol)
    }
  }
}

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync,execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {apply,change,encode} from '../transaction.mjs'

function fixture() {
  const home = mkdtempSync(join(tmpdir(),'mini-'))
  const path = name=>join(home,name)
  function put(name,data) {
    mkdirSync(dirname(path(name)),{recursive:true})
    writeFileSync(path(name),data)
  }
  function run(...args) {
    const p = spawnSync(process.execPath,['mini.mjs','--home',home,...args],{encoding:'utf8'})
    if (p.status !== 0) throw Error(p.stderr)
    return p.stdout
  }
  function preview(...args) {
    return run('preview',...args).match(/Approval token: (\w+)/)?.[1]
  }
  return {home,path,put,run,preview,get:name=>readFileSync(path(name),'utf8')}
}

test('managed install, stale preview, preservation and reversible settings',()=>{
  const {home,path,put,run,preview,get}=fixture()
  const settings='.claude/settings.json'
  put(settings,'{"custom":1,"autoMemoryEnabled":true}')
  put('.claude/skills/extra/SKILL.md','custom')
  const legacy=['--legacy',path('old')]
  for (const name of ['old','.claude','.codex']) put(name+'/skills/old/SKILL.md','legacy')
  put('.claude/skills/old/custom.md','changed')
  const first=preview(...legacy)
  assert.deepEqual(readdirSync(home).sort(),['.claude','.codex','old'])
  put(settings,'{"custom":2}')
  assert.throws(()=>run('apply',first,...legacy),/preview/)
  const approved=preview(...legacy)
  const id=run('apply',approved,...legacy).match(/rollback ([\w-]+)/)[1]
  assert.equal(JSON.parse(get(settings)).autoMemoryEnabled,false)
  assert.equal(JSON.parse(get(settings)).custom,2)
  assert.equal(get('.claude/skills/old/custom.md'),'changed')
  assert.equal(existsSync(path('.codex/skills/old/SKILL.md')),false)
  assert.equal(preview(...legacy),undefined)
  // A missing delivery section leaves the merge decision without its prerequisite checks.
  const delivery=readFileSync('skills/delivery.md','utf8').trim()
  for (const skill of ['full-stop','full-send']) {
    const relative='skills/'+skill+'/SKILL.md'
    const installed=get('.codex/'+relative)
    assert.ok(installed.includes(delivery))
    assert.equal(installed,get('.claude/'+relative))
  }
  // A quoted Windows command without the PowerShell call operator exits 1.
  // Codex reports a failed hook but allows the tool to run. Only exit 2 blocks it.
  if (process.platform === 'win32') {
    const hook=JSON.parse(get('.codex/hooks.json')).hooks.PreToolUse[0].hooks[0]
    const command=(hook.commandWindows ?? hook.command)+'\nexit $LASTEXITCODE'
    const proc=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{
      input:JSON.stringify({tool_name:'Bash',tool_input:{command:'echo credentials.fixture'}})
    })
    assert.equal(proc.status,2)
    assert.match(proc.stderr.toString(),/Keep credentials/)
  }
  const guide=get('.codex/AGENTS.md')
  put('.codex/AGENTS.md','new owner edits')
  assert.throws(()=>run('rollback',id),/newer edits/)
  put('.codex/AGENTS.md',guide)
  run('rollback',id)
  assert.equal(preview(...legacy),approved) // Empty folders after undo must not hide skills on retry.
  assert.equal(get(settings),'{"custom":2}')
  assert.equal(get('.codex/skills/old/SKILL.md'),'legacy')
  assert.equal(get('.claude/skills/extra/SKILL.md'),'custom')
})

test('a custom review skill cannot replace the review steps in full send',()=>{
  const {put,run,preview,get}=fixture()
  const custom='.claude/skills/sol-loop/SKILL.md'
  put(custom,'custom workflow')
  run('apply',preview())
  assert.equal(get(custom),'custom workflow')
  assert.ok(get('.claude/skills/full-send/SKILL.md').includes(readFileSync('skills/sol-loop.md','utf8').trim()))
})

test('partial failure restores earlier writes and preserves competing edits',()=>{
  const {home,path,put,get}=fixture()
  put('edited','owner')
  assert.throws(()=>apply(['first','edited'].map(n=>change(path(n),null,encode('new'))),home,()=>{}))
  assert.equal(existsSync(path('first')),false)
  assert.equal(get('edited'),'owner')
})

test('dirty projects and nonlocal origins are deferred without modifying hooks',()=>{
  const {home,path,put,run,preview,get}=fixture()
  const git=(...args)=>execFileSync('git',args,{cwd:home})
  git('init','-q')
  git('config','core.hooksPath','custom')
  git('remote','add','origin','https://example.org/example.git')
  const opts=['--agents','none','--backup-confirmed','--project',home]
  assert.equal(preview(...opts,'--host','gitea'),undefined)
  const local='http://127.0.0.1:3000/test/example.git'
  git('remote','set-url','--push','origin',local)
  assert.equal(preview(...opts,'--host','gitea'),undefined)
  git('remote','set-url','origin',local)
  const approved=preview(...opts,'--host','gitea')
  assert.ok(approved)
  git('remote','set-url','origin',local+'-new')
  git('remote','set-url','--push','origin',local+'-new')
  assert.throws(()=>run('apply',approved,...opts,'--host','gitea'),/preview/)
  const output=run('preview',...opts)
  assert.match(output,/Approval token:/)
  if (process.platform === 'win32') {
    const alternate = home.replace(/mini-([^\\]+)$/, 'MINI-$1')
    assert.ok(preview(...opts.slice(0,-1),alternate))
  }
  mkdirSync(path('subdir'))
  assert.equal(preview(...opts.slice(0,-1),path('subdir')),undefined)
  put('notes','unfinished')
  assert.equal(preview(...opts),undefined)
  assert.equal(get('notes'),'unfinished')
  assert.equal(git('config','core.hooksPath').toString().trim(),'custom')
  assert.match(run('preview',...opts),/Deferred/)
})

test('project migration applies only to the chosen clean checkout and rolls back independently',()=>{
  const {home,path,run,put,get,preview}=fixture()
  for (const dir of ['chosen','unfinished','other']) execFileSync('git',['init','-q',path(dir)])
  put('unfinished/work.txt','in progress')
  const list=run('discover','--root',home,'--root',path('chosen'))
  assert.equal(list.match(/^Repository:/gm)?.length,3)
  const selection=['--project',path('chosen'),'--project',path('unfinished')]
  assert.throws(()=>preview(...selection),/agents none/)
  const args=['--agents','none',...selection]
  assert.equal(preview(...args),undefined)
  const flags=[...args,'--backup-confirmed']
  const id=run('apply',preview(...flags),...flags).match(/rollback ([\w-]+)/)[1]
  assert.match(get('chosen/AGENTS.md'),/Project host = none/)
  assert.equal(get('chosen/CLAUDE.md'),get('chosen/AGENTS.md'))
  assert.equal(get('unfinished/work.txt'),'in progress')
  for (const dir of ['.claude','.codex','unfinished/AGENTS.md','other/AGENTS.md'])
    assert.equal(existsSync(path(dir)),false)
  run('rollback',id)
  assert.equal(existsSync(path('chosen/AGENTS.md')),false)
})

test('guard distinguishes file targets and commands from prose',()=>{
  const cases = [
    ['Read',{file_path:'C:\\Users\\x\\.env'},2],
    ['Edit',{file_path:'doc.md',new_string:'// load credentials from vault'},0],
    ['apply_patch',{command:'*** Begin Patch\n*** Add File: doc.md\n+rm -rf x\n+credentials\n*** End Patch'},0],
    ['apply_patch',{command:'*** Begin Patch\n*** Update File: doc.md\n*** Move to: .env\n@@\n-old\n+new\n*** End Patch'},2],
    ['Bash',{command:'git commit -m "docs: explain git push origin main"'},0],
    ...['git push -f','rm -rf x','gh pr merge 1','Remove-Item -Recurse',
      'git commit -m "ok" && git push origin main','gt pr merge 1','tea pulls merge 1']
      .map(command=>['Bash',{command},2])
  ]
  for (const [tool_name,tool_input,expected] of cases) {
    const result=spawnSync(process.execPath,['guard.cjs'],{input:JSON.stringify({tool_name,tool_input})})
    assert.equal(result.status,expected,JSON.stringify(tool_input))
  }
})

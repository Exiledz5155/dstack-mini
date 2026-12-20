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
  const id=run('apply',preview(...legacy),...legacy).match(/rollback ([\w-]+)/)[1]
  assert.equal(JSON.parse(get(settings)).autoMemoryEnabled,false)
  assert.equal(JSON.parse(get(settings)).custom,2)
  assert.equal(get('.claude/skills/old/custom.md'),'changed')
  assert.equal(existsSync(path('.codex/skills/old/SKILL.md')),false)
  assert.equal(preview(...legacy),undefined)
  const guide=get('.codex/AGENTS.md')
  put('.codex/AGENTS.md','new owner edits')
  assert.throws(()=>run('rollback',id),/newer edits/)
  put('.codex/AGENTS.md',guide)
  run('rollback',id)
  assert.equal(get(settings),'{"custom":2}')
  assert.equal(get('.codex/skills/old/SKILL.md'),'legacy')
  assert.equal(get('.claude/skills/extra/SKILL.md'),'custom')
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
  const token=preview(...opts)
  assert.ok(token)
  put('notes','unfinished')
  assert.equal(preview(...opts),undefined)
  assert.equal(get('notes'),'unfinished')
  assert.equal(git('config','core.hooksPath').toString().trim(),'custom')
  assert.match(run('preview',...opts),/Deferred/)
})

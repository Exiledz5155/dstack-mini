import * as fs from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { parseArgs } from 'node:util'
import { apply, restore, change, read, decode, encode, json, hash, check } from './transaction.mjs'
import { inspect, scaffold } from './projects.mjs'

const {positionals:[command,token],values:opts} = parseArgs({allowPositionals:true,options:{
  project:{type:'string',multiple:true}, legacy:{type:'string'}, host:{type:'string'},
  home:{type:'string'}, agents:{type:'string'}, 'backup-confirmed':{type:'boolean'}
}})
const home = resolve(opts.home || homedir())
const state = join(home,'.dstack-mini')
const src = import.meta.dirname
const plain = path => decode(read(path))
const source = name => plain(join(src,name))
const files = new Map()
const notes = []
function put(path,text) {
  const before = read(path)
  const after = text === null ? null : encode(text)
  if (before !== after) files.set(path,change(path,before,after))
}
function document(path) {
  const raw = read(path)
  const obj = raw === null ? {} : JSON.parse(decode(raw).replace(/^\uFEFF/,''))
  if (obj === null || Array.isArray(obj) || typeof obj !== 'object') throw Error('Invalid object: '+path)
  return obj
}
function tree(root) {
  check(root)
  return fs.readdirSync(root,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(entry=>{
    const path = join(root,entry.name)
    if (entry.isSymbolicLink() || /^(\.env\b|credentials?\b|auth\.json$)/i.test(entry.name)) throw Error('Review manually')
    return entry.isDirectory() ? tree(path).map(name=>join(entry.name,name)) : [entry.name]
  })
}
function legacyMatch(path,reference) {
  try {
    const names = tree(path)
    return names.includes('SKILL.md') && json(names) === json(tree(reference)) &&
      names.every(name=>read(join(path,name)) === read(join(reference,name)))
  } catch { return false }
}
function agents() {
  const manifest = join(state,'managed.json')
  const owned = document(manifest)
  const guard = join(state,'guard.cjs')
  if (/["$%`!]/.test(guard+process.execPath)) throw Error('Unsupported hook command path')
  function install(path,text) {
    const before = read(path)
    if (before !== null && before !== encode(text) && owned[path] !== hash(before))
      throw Error('Review modified managed file: ' + path)
    put(path,text)
    owned[path] = hash(encode(text))
  }
  install(guard,source('guard.cjs'))
  const skills = JSON.parse(source('skills.json'))
  for (const agent of new Set((opts.agents || 'claude,codex').split(','))) {
    if (!['claude','codex'].includes(agent)) throw Error('Unknown agent')
    const claude = agent === 'claude'
    const dir = resolve((!opts.home && (claude ? process.env.CLAUDE_CONFIG_DIR : process.env.CODEX_HOME)) || join(home,'.'+agent))
    const root = join(dir,'skills')
    check(root)
    const legacy = opts.legacy && resolve(opts.legacy)
    const skipped = new Set()
    for (const name of fs.existsSync(root) ? fs.readdirSync(root) : []) {
      const path = join(root,name)
      const skill = join(path,'SKILL.md')
      if (Object.hasOwn(owned,skill) && Object.hasOwn(skills,name)) continue
      if (legacy && legacyMatch(path,join(legacy,'skills',name))) {
        for (const file of tree(path)) put(join(path,file),null)
      } else {
        notes.push('Preserve and review: '+path)
        skipped.add(name.toLowerCase())
      }
    }
    if (skipped.has('sol-loop')) notes.push(agent + ': full stop with sol loop uses your custom skill. Full send requires its built-in review.')
    for (const [name,phrase] of Object.entries(skills)) {
      if (skipped.has(name)) continue
      const path = join(root,name,'SKILL.md')
      const steps = source('skills/'+name+'.md').trim()
        .replace('<!-- delivery -->', () => source('skills/delivery.md').trim())
        .replace('<!-- review -->', () => source('skills/sol-loop.md').trim())
      const body = '---\nname: '+name+'\ndescription: '+JSON.stringify('Use when the user requests "' + phrase + '".')+'\n---\n\n'+steps+'\n'
      if (files.has(path)) {
        put(path,body)
        owned[path] = hash(encode(body))
      } else install(path,body)
    }
    const filename = claude ? 'CLAUDE.md' : 'AGENTS.md'
    const path = join(dir,filename)
    const original = read(path)
    let text = original === null ? '' : decode(original)
    if (legacy && fs.existsSync(join(legacy,filename)) && original === read(join(legacy,filename))) text = ''
    const guide = source('guide.md')
    if (!text.includes(guide)) {
      if (text.includes('<!-- dstack-mini -->')) throw Error('Review modified instructions: '+path)
      if (text) notes.push('Review retained instructions: '+path)
      put(path,text+(text ? '\n\n' : '')+guide)
    }
    const settings = join(dir,claude?'settings.json':'hooks.json')
    const config = document(settings)
    const before = json(config)
    if (claude) config.autoMemoryEnabled = false
    config.hooks ??= {}
    const groups = config.hooks.PreToolUse ??= []
    const cmd = '"'+process.execPath+'" "'+guard+'"'
    const group = {matcher:claude?'Bash|Read|Grep|Glob|Edit|Write|NotebookEdit':'Bash|apply_patch',
      hooks:[{type:'command',command:cmd,timeout:10}]}
    if (!groups.some(g=>json(g)===json(group))) groups.push(group)
    if (before !== json(config)) put(settings,json(config))
  }
  put(manifest,json(owned))
}
function run() {
  if (command === 'rollback' && /^[a-f0-9-]{36}$/.test(token)) {
    restore(JSON.parse(plain(join(state,'backups',token+'.json'))))
    console.log('Files restored. Review empty folders and restart clients.')
    return
  }
  if (!['preview','apply'].includes(command)) throw Error('Use preview, apply TOKEN or rollback ID. See README.md.')
  if (opts.agents !== 'none') agents()
  const roots = []
  for (const input of opts.project || []) {
    const root = resolve(input)
    const edits = []
    try {
      const info = inspect(root)
      console.log(info)
      if (info.override) throw Error('Resolve Claude memory override first')
      if (!opts['backup-confirmed']) throw Error('Verify independent backup before project edits')
      scaffold(root,opts.host || 'none',(...args)=>edits.push(args))
      for (const args of edits) put(...args)
      roots.push(root)
    } catch(err) { notes.push('Deferred '+root+' — '+err.message) }
  }
  for (const note of notes) console.log(note)
  const rows = [...files.values()]
  for (const row of rows) console.log(row.after===null?'Retire':row.before===null?'Create':'Update',row.path)
  if (!rows.length) return console.log('No changes')
  const digest = hash(json(rows))
  if (command === 'preview') return console.log('Approval token: '+digest)
  if (token !== digest) throw Error('Run preview again and approve the exact changes')
  apply(rows,state,()=>roots.forEach(inspect))
  console.log('Restart clients, approve the Codex hook in T3 and verify both agents before use.')
}
try { run() } catch(err) { console.error(err.message); process.exitCode=1 }

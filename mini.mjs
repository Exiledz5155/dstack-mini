import * as fs from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve, relative, sep, isAbsolute, basename } from 'node:path'
import { parseArgs } from 'node:util'
import { apply, restore, change, read, decode, encode, json, hash, check } from './transaction.mjs'
import { discover, inspect, scaffold } from './projects.mjs'

const {positionals:[command,token],values:opts} = parseArgs({allowPositionals:true,options:{
  root:{type:'string',multiple:true}, project:{type:'string',multiple:true}, legacy:{type:'string'}, host:{type:'string'},
  home:{type:'string'}, agents:{type:'string'}, 'backup-confirmed':{type:'boolean'}
}})
const home = resolve(opts.home || homedir())
const state = join(home,'.dstack-mini')
const src = import.meta.dirname
const plain = path => decode(read(path),path)
const source = name => plain(join(src,name))
// Exact v0.1 guide block, normalized to LF. Keep any surrounding owner text.
const priorGuide = '4a67ef39b58cae2d5260951c51f525c5f76e90c5339c3f0fffb9aa186fdc619f'
const files = new Map()
const notes = []
function put(path,text) {
  const before = read(path)
  const after = text === null ? null : encode(text)
  if (before !== after) files.set(path,change(path,before,after))
  else files.delete(path)
}
function document(path) {
  const raw = read(path)
  let obj
  try { obj = raw === null ? {} : JSON.parse(decode(raw,path).replace(/^\uFEFF/,'')) }
  catch { throw Error('Review invalid JSON: '+path) }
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
    if (legacy) {
      if (!fs.existsSync(join(legacy,'skills'))) throw Error('Missing legacy skills directory')
      const from = relative(fs.existsSync(dir) ? fs.realpathSync.native(dir) : dir,fs.realpathSync.native(legacy))
      if (!isAbsolute(from) && from !== '..' && !from.startsWith('..'+sep))
        throw Error('Use a separate trusted legacy copy outside the agent profile')
    }
    const skipped = new Set()
    console.log(agent+' profile:',dir)
    for (const name of fs.existsSync(root) ? fs.readdirSync(root) : []) {
      const path = join(root,name)
      const skill = join(path,'SKILL.md')
      if (Object.hasOwn(owned,skill) && Object.hasOwn(skills,name)) continue
      // Rollback leaves empty skill folders. An empty directory owns no skill.
      if (Object.hasOwn(skills,name) && fs.lstatSync(path).isDirectory() && !fs.readdirSync(path).length) continue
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
    let text = original === null ? '' : decode(original,path)
    if (legacy && fs.existsSync(join(legacy,filename)) && original === read(join(legacy,filename))) text = ''
    const eol = text.includes('\r\n') ? '\r\n' : '\n'
    const guide = source('guide.md').trim().replace(/\r?\n/g,eol)
    const blocks = text.match(/<!-- dstack-mini -->[\s\S]*?<!-- \/dstack-mini -->/g) || []
    if (!text.includes('<!-- dstack-mini -->')) {
      if (text) notes.push('Review retained instructions: '+path)
      put(path,text+(text ? eol+eol : '')+guide+eol)
    } else {
      const block = blocks[0]
      if (blocks.length !== 1 || (block !== guide &&
        hash(block.replaceAll('\r\n','\n')) !== priorGuide))
        throw Error('Review modified instructions: '+path)
      put(path,text.replace(block,()=>guide))
    }
    const settings = join(dir,claude?'settings.json':'hooks.json')
    const config = document(settings)
    const before = json(config)
    if (claude) config.autoMemoryEnabled = false
    config.hooks ??= {}
    const groups = config.hooks.PreToolUse ??= []
    function registration(exe,prior=false) {
      const cmd = '"'+exe+'" "'+guard+'"'
      const hook = {type:'command',command:cmd,timeout:10}
      if (!prior && !claude && process.platform === 'win32') hook.commandWindows = '& '+cmd
      const match = 'Bash|Read|Grep|Glob|Edit|Write|NotebookEdit'
      const matcher = claude ? match+(prior ? '' : '|PowerShell') : 'Bash|apply_patch'
      return {matcher,hooks:[hook]}
    }
    // A version manager can move Node. Replace only the kit's exact registration.
    const old = groups.findIndex(g=>{
      const exe = g.hooks?.[0]?.command?.match?.(/^"([^"]+)"/)?.[1]
      return exe && isAbsolute(exe) && /^(node|nodejs)(\.exe)?$/i.test(basename(exe)) &&
        [false,true].some(prior=>json(g)===json(registration(exe,prior)))
    })
    const group = registration(process.execPath)
    if (old >= 0) groups[old] = group
    else if (!groups.some(g=>json(g)===json(group))) groups.push(group)
    if (before !== json(config)) {
      const raw = read(settings)
      const text = raw === null ? '' : decode(raw,settings)
      put(settings,(text.startsWith('\uFEFF') ? '\uFEFF' : '') +
        json(config).replaceAll('\n',text.includes('\r\n') ? '\r\n' : '\n'))
    }
    if (groups.length > 1) notes.push('Review existing PreToolUse hooks: '+settings)
    if (config.disableAllHooks === true) notes.push('Hooks disabled: '+settings)
  }
  put(manifest,json(owned))
}
function run() {
  if (command === 'rollback' && /^[a-f0-9-]{36}$/.test(token)) {
    restore(JSON.parse(plain(join(state,'backups',token+'.json'))))
    console.log('Files restored. Review empty folders and restart clients.')
    return
  }
  if (command === 'discover' && opts.root?.length) return discover(opts.root)
  if (!['preview','apply'].includes(command) || opts.root)
    throw Error('Use discover --root PATH, preview, apply TOKEN or rollback ID. See README.md.')
  const projects = opts.project || []
  const host = opts.host || 'none'
  if (projects.length) {
    if (opts.agents !== 'none' || opts.legacy) throw Error('Migrate separately with --agents none and no --legacy')
  } else {
    if (opts.agents === 'none' || opts.host || opts['backup-confirmed']) throw Error('Select a project with --project PATH')
    agents()
  }
  const selected = new Map()
  for (const input of projects) {
    const root = resolve(input)
    const edits = []
    try {
      const repo = inspect(root,host)
      console.log(repo.info)
      if (selected.has(repo.key)) throw Error('Already selected another checkout of this repository')
      scaffold(root,host,(...args)=>edits.push(args))
      if (!edits.length) {
        notes.push('Already configured: '+root)
        continue
      }
      if (!opts['backup-confirmed']) {
        for (const [path] of edits) notes.push('Would add project instructions: '+path)
        throw Error('Verify independent backup before project edits')
      }
      for (const args of edits) put(...args)
      selected.set(repo.key,repo)
    } catch(err) { notes.push('Deferred '+root+' — '+(err instanceof SyntaxError ? 'Review project settings JSON' : err.message)) }
  }
  for (const note of notes) console.log(note)
  const rows = [...files.values()]
  for (const row of rows) console.log(row.after===null?'Retire':row.before===null?'Create':'Update',row.path)
  if (!rows.length && command === 'preview')
    return console.log(notes.some(n=>n.startsWith('Deferred ')) ? 'No project edits ready. Review deferrals above.' : 'No changes')
  const repos = [...selected.values()]
  const digest = hash(json({rows,repos}))
  if (command === 'preview') return console.log('Approval token: '+digest)
  if (!rows.length || token !== digest) throw Error('Run preview again and approve the exact changes')
  apply(rows,state,()=>{
    for (const repo of repos)
      if (json(inspect(repo.info.root,host)) !== json(repo)) throw Error('Project changed. Preview again.')
  })
  if (projects.length) {
    for (const repo of repos) console.log('Applied project instructions:',repo.info.root)
    return
  }
  console.log('Restart clients, review hook trust and verify the selected agents. See SETUP.md.')
}
try { run() } catch(err) { console.error(err.message); process.exitCode=1 }

import * as fs from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'

export const hash = value => createHash('sha256').update(value).digest('hex')
export const json = value => JSON.stringify(value, null, 2) + '\n'
export function check(path) {
  for (let p = resolve(path); ; p = dirname(p)) {
    if (fs.lstatSync(p, {throwIfNoEntry:false})?.isSymbolicLink()) throw Error('Linked path requires review: ' + p)
    if (dirname(p) === p) break
  }
  if (process.platform === 'win32' && path.length >= 248) throw Error('Shorten path: ' + path)
}
export function read(path) {
  check(path)
  const stat = fs.statSync(path, {throwIfNoEntry:false})
  if (!stat) return null
  if (!stat.isFile() || stat.nlink !== 1) throw Error('Expected regular file: ' + path)
  return fs.readFileSync(path).toString('base64')
}
export const encode = text => Buffer.from(text).toString('base64')
// Never rewrite older text files with replacement characters.
const utf8 = new TextDecoder('utf-8', {fatal:true,ignoreBOM:true})
export function decode(data,path) {
  try { return utf8.decode(Buffer.from(data, 'base64')) }
  catch { throw Error('Review non-UTF-8 file: '+path) }
}
export function change(path, before, after) {
  return {path, before, after, mode:before === null ? 0o600 : fs.statSync(path).mode & 0o777}
}
function write(row, reverse) {
  const {path,mode} = row
  const [from,to] = reverse ? [row.after,row.before] : [row.before,row.after]
  if (read(path) !== from) throw Error('Changed since preview: ' + path)
  if (to === null) return fs.unlinkSync(path)
  fs.mkdirSync(dirname(path), {recursive:true,mode:0o700})
  const tmp = join(dirname(path), '.mini-' + randomUUID())
  fs.writeFileSync(tmp, Buffer.from(to,'base64'), {flag:'wx',mode,flush:true})
  if (read(path) !== from) throw Error('Concurrent edit: ' + path)
  fs.renameSync(tmp,path)
}
export function restore(rows) {
  const pending = rows.filter(row => {
    const current = read(row.path)
    if (current === row.before) return false
    if (current !== row.after) throw Error('Preserve newer edits before restoring: ' + row.path)
    return true
  })
  for (const row of pending.reverse()) write(row,true)
}
export function apply(rows, state, validate) {
  const id = randomUUID()
  const path = join(state, 'backups', id + '.json')
  check(path)
  fs.mkdirSync(dirname(path),{recursive:true,mode:0o700})
  const contents = json(rows)
  fs.writeFileSync(path,contents,{mode:0o600,flag:'wx',flush:true})
  if (decode(read(path),path) !== contents) throw Error('Backup verification failed')
  console.log('Rollback: node mini.mjs rollback ' + id)
  validate()
  const done = []
  try {
    for (const row of rows) {
      write(row,false)
      done.push(row)
    }
  } catch (err) {
    restore(done)
    throw err
  }
}

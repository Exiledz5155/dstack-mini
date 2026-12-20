// Run in the foreground so the owner controls the service lifetime.
import { spawnSync } from 'node:child_process'
import { mkdirSync, existsSync, writeFileSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { check } from './transaction.mjs'

const exe = resolve(process.argv[2] || 'missing')
if (!process.argv[2] || !existsSync(exe)) throw Error('Pass an absolute path to the installed Gitea executable')
const root = join(homedir(),'.dstack-mini','gitea')
const file = join(root,'custom','conf','app.ini')
check(file)
mkdirSync(join(root,'custom','conf'),{recursive:true,mode:0o700})
const config = `[server]
HTTP_ADDR = 127.0.0.1
HTTP_PORT = 3000
DOMAIN = 127.0.0.1
ROOT_URL = http://127.0.0.1:3000/
DISABLE_SSH = true
OFFLINE_MODE = true
[database]
DB_TYPE = sqlite3
PATH = data/gitea.db
[service]
DISABLE_REGISTRATION = true
REQUIRE_SIGNIN_VIEW = true
[mirror]
ENABLED = false
[actions]
ENABLED = false
`
if (!existsSync(file)) writeFileSync(file,config,{flag:'wx',mode:0o600})
else {
  const addresses = readFileSync(file,'utf8').split(/\r?\n/).filter(l=>/^\s*HTTP_ADDR\s*=/i.test(l))
  if (addresses.length !== 1 || addresses[0].split('=')[1].trim()!=='127.0.0.1')
    throw Error('Check loopback binding before starting')
}
console.log('Open http://127.0.0.1:3000/ and create the administrator during initial setup.')
const result = spawnSync(exe,['web','--work-path',root,'--config',file],{cwd:root,stdio:'inherit'})
if (result.error) throw result.error
process.exitCode = result.status ?? 1

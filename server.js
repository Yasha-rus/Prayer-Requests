import {timingSafeEqual, createHash} from 'node:crypto'

const hash = value => createHash('sha256').update(value).digest()
function handler(db) {
  return async (req,res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    const reply = (status,data) => { res.statusCode=status; res.end(JSON.stringify(data)) }
    const fail = (status,error) => reply(status,{error})
    try {
      if (req.method==='GET') return reply(200,db.list())
      if (req.method!=='POST') return fail(405,'Unsupported method.')
      if (req.headers['content-type']?.split(';')[0]!=='application/json' ||
          req.headers['sec-fetch-site']==='cross-site') return fail(403,'Invalid request.')
      const {action,text,password,id} = req.body || {}
      const ip = req.socket.remoteAddress || 'local'
      const adding = action==='add'
      if (db.limit(hash(String(ip)+adding).toString('hex')) > (adding?5:12))
        return fail(429,'Please wait a minute before trying again.')
      if (adding) {
        if (typeof text!=='string' || !text.trim() || text.length>500)
          return fail(400,'Enter a prayer request of up to 500 characters.')
        db.add(text.trim().replace(/[\r\n\u2028\u2029]+/g,' '))
      } else {
        const secret = process.env.ADMIN_PASSWORD
        if (!secret) return fail(503,'Moderation needs an ADMIN_PASSWORD.')
        if (typeof password!=='string' || !timingSafeEqual(hash(password),hash(secret)))
          return fail(403,'Incorrect password.')
        if (action==='clear') db.clear()
        else if (action==='delete') {
          const item = (db.list()).find(row=>row.id===id)
          if (!item || !db.remove(item)) return fail(404,'That request was already removed.')
        } else return fail(400,'Unknown action.')
      }
      reply(200,{ok:true})
    } catch { fail(503,'Could not access the prayer list. Please try again later.') }
  }
}
import {createServer} from 'node:http'
import {readFileSync, writeFileSync, renameSync, mkdirSync, existsSync} from 'node:fs'
import {join} from 'node:path'
const folder = process.env.DATA_DIR || './data'
mkdirSync(folder,{recursive:true})
const file = join(folder,'requests.txt')
if (!existsSync(file)) writeFileSync(file,'',{flag:'wx',mode:0o600})
function lines() {
  return readFileSync(file,'utf8').split(/\r?\n/).filter(line=>line.trim())
}
function save(rows) {
  writeFileSync(file+'.tmp',rows.length ? rows.join('\n')+'\n' : '',{mode:0o600})
  renameSync(file+'.tmp',file)
}
const limits = new Map()
const api = handler({
  list:()=>lines().map((text,index)=>({id:hash(index+'|'+text).toString('hex'),text})).reverse(),
  add:text=>save([...lines(),text]),
  remove(item) {
    const rows = this.list().reverse()
    const remaining = rows.filter(row=>row.id!==item.id)
    if (remaining.length===rows.length) return false
    save(remaining.map(row=>row.text))
    return true
  },
  clear:()=>save([]),
  limit(key) {
    if (!limits.has(key)) setTimeout(()=>limits.delete(key),60000).unref()
    limits.set(key,(limits.get(key)||0)+1)
    return limits.get(key)
  }
})
createServer(async(req,res)=>{
  if (req.url==='/') {
    res.setHeader('Content-Type','text/html; charset=utf-8')
    return res.end(readFileSync('public/index.html'))
  }
  if (req.url!=='/api/requests') {res.writeHead(404);return res.end()}
  if (req.method==='POST') {
    try {
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req) {raw+=chunk;if(raw.length>8192) throw Error()}
      req.body=JSON.parse(raw)
    } catch {res.writeHead(400);return res.end()}
  }
  await api(req,res)
}).listen(Number(process.env.PORT || 3000),process.env.HOST || '127.0.0.1',function(){console.log('Listening on port',this.address().port)})

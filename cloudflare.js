const file = 'requests.txt'
const recent = new Map()
const reply = (data, status = 200) => Response.json(data, {
  status, headers: {'Cache-Control': 'no-store'}
})
const fail = (message, status) => reply({error: message}, status)

// Best effort per isolate. Use a Cloudflare rate limiting rule for site-wide limits.
function limited(request, adding) {
  const key = request.headers.get('CF-Connecting-IP') + ':' + adding
  const minute = Math.floor(Date.now() / 60000)
  const previous = recent.get(key)
  const count = previous?.minute === minute ? previous.count + 1 : 1
  if (recent.size >= 4096) recent.delete(recent.keys().next().value)
  recent.set(key, {minute, count})
  return count > (adding ? 5 : 12)
}

async function validPassword(value, secret) {
  if (typeof value !== 'string') return false
  const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
  const [a, b] = await Promise.all([digest(value), digest(secret)])
  let mismatch = 0
  for (let i = 0; i < a.length; i++) mismatch |= a[i] ^ b[i]
  return mismatch === 0
}

async function update(bucket, action, text, id) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const object = await bucket.get(file)
    const lines = object ? (await object.text()).split(/\r?\n/).filter(line => line.trim()) : []
    // Tie deletion to the exact list the moderator saw.
    const rowId = index => object.etag + '-' + index
    if (action === 'list') {
      return reply(lines.map((text, i) => ({text, id: rowId(i)})).reverse())
    }
    if (action === 'add') lines.push(text)
    if (action === 'clear') lines.length = 0
    if (action === 'delete') {
      const index = lines.findIndex((_, i) => rowId(i) === id)
      if (index < 0) return fail('The list changed. Click Done and reopen Moderate.', 409)
      lines.splice(index, 1)
    }
    const saved = await bucket.put(file, lines.length ? lines.join('\n') + '\n' : '', {
      onlyIf: object ? {etagMatches: object.etag} : new Headers({'If-None-Match': '*'}),
      httpMetadata: {contentType: 'text/plain; charset=utf-8'}
    })
    if (saved) return reply({ok: true})
  }
  return fail('The list is busy. Please try again.', 409)
}

export async function handle(request, env) {
  try {
    if (!env.PRAYERS) return fail('Prayer storage has not been connected yet.', 503)
    if (request.method === 'GET') return await update(env.PRAYERS, 'list')
    if (request.method !== 'POST') return fail('Unsupported method.', 405)
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json' ||
        request.headers.get('Sec-Fetch-Site') === 'cross-site') return fail('Invalid request.', 403)
    if (Number(request.headers.get('Content-Length')) > 8192) return fail('Request too large.', 413)
    let body
    try { body = await request.json() } catch { return fail('Invalid request.', 400) }
    const {action, text, password, id} = body || {}
    if (limited(request, action === 'add')) return fail('Please wait a minute and try again.', 429)
    if (action === 'add') {
      if (typeof text !== 'string' || !text.trim() || text.length > 500)
        return fail('Enter a prayer request of up to 500 characters.', 400)
      return await update(env.PRAYERS, action, text.trim().replace(/[\r\n\u2028\u2029]+/g, ' '))
    }
    if (!['clear', 'delete'].includes(action)) return fail('Unknown action.', 400)
    if (!env.ADMIN_PASSWORD) return fail('Moderation has not been configured.', 503)
    if (!await validPassword(password, env.ADMIN_PASSWORD)) return fail('Incorrect password.', 403)
    return await update(env.PRAYERS, action, null, id)
  } catch {
    return fail('Could not access the prayer list. Please try again later.', 503)
  }
}

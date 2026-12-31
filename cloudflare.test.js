import test from 'node:test'
import assert from 'node:assert/strict'
import {onRequest} from './functions/api/requests.js'
import worker from './worker.js'

test('Pages and Workers share one file and protect moderation', async () => {
  let file, version = 0
  const env = {
    ADMIN_PASSWORD: crypto.randomUUID(),
    PRAYERS: {
      async get(name) {
        assert.equal(name, 'requests.txt')
        const snapshot = file
        return version ? {etag: String(version), text: async () => snapshot} : null
      },
      async put(name, value, {onlyIf}) {
        assert.equal(name, 'requests.txt')
        if (onlyIf instanceof Headers) {
          assert.equal(onlyIf.get('If-None-Match'), '*')
          if (version) return null
        } else if (onlyIf.etagMatches !== String(version)) return null
        file = value
        return {etag: String(++version)}
      }
    }
  }
  const url = 'https://example.org/api/requests'
  const post = body => onRequest({env, request: new Request(url, {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
  })})
  const list = async () => (await worker.fetch(new Request(url), env)).json()
  assert.deepEqual(await list(), [])
  const results = await Promise.all(['Anna', 'John\nPaul'].map(text => post({action:'add', text})))
  assert.deepEqual(results.map(r => r.status), [200, 200])
  const rows = await list()
  assert.deepEqual(rows.map(row => row.text).sort(), ['Anna', 'John Paul'])
  const id = rows.find(row => row.text === 'Anna').id
  assert.equal((await post({action:'delete', id, password:'wrong'})).status, 403)
  assert.equal((await post({action:'clear'})).status, 403)
  const password = env.ADMIN_PASSWORD
  assert.equal((await post({action:'delete', id, password})).status, 200)
  assert.equal(file, 'John Paul\n')
  assert.equal((await post({action:'delete', id, password})).status, 409)
  assert.equal((await post({action:'clear', password})).status, 200)
  assert.equal(file, '')
})

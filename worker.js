import {handle} from './cloudflare.js'

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === '/api/requests') return handle(request, env)
    return new Response('Not found', {status: 404})
  }
}

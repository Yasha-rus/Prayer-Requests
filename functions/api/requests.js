import {handle} from '../../cloudflare.js'

export function onRequest({request, env}) {
  return handle(request, env)
}

import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'
import {initializeAuth, inMemoryPersistence, signInWithEmailAndPassword, signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js'
import {getDatabase, ref, onValue, push, remove, child} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js'

const $ = id => document.getElementById(id)

export function start(config) {
  const app = initializeApp(config)
  const auth = initializeAuth(app, {persistence: inMemoryPersistence})
  const db = getDatabase(app)
  const requests = ref(db, 'requests')
  const submit = $('post').querySelector('button')
  const dialog = $('confirm')
  let rows = [], editing = false, target = null
  let ready = false, online = false, busy = false

  function controls() {
    const disabled = !ready || !online || busy
    submit.disabled = disabled
    $('manage').disabled = disabled
    $('approve').disabled = disabled
    $('cancel').disabled = busy
    $('wipe').disabled = disabled
    $('list').inert = disabled
  }

  function render() {
    $('list').replaceChildren()
    $('empty').textContent = rows.length ? '' : 'No requests yet.'
    $('wipe').hidden = !editing || !rows.length
    for (const row of rows) {
      const li = document.createElement('li')
      li.textContent = row.text
      if (editing) {
        const button = document.createElement('button')
        button.textContent = 'Delete'
        button.onclick = () => ask(row)
        li.append(button)
      }
      $('list').append(li)
    }
  }

  onValue(ref(db, '.info/connected'), snapshot => {
    online = snapshot.val() === true
    if (!online && ready) $('status').textContent = 'Connection lost. Reconnecting…'
    if (online && $('status').textContent === 'Connection lost. Reconnecting…') $('status').textContent = ''
    controls()
  })
  onValue(requests, snapshot => {
    rows = []
    snapshot.forEach(item => {
      if (typeof item.val() === 'string') rows.push({id: item.key, text: item.val()})
    })
    rows.reverse()
    ready = true
    render()
    controls()
  }, () => {
    ready = false
    $('empty').textContent = 'Cannot read the prayer list. Check the Firebase database rules.'
    controls()
  })

  $('post').onsubmit = async event => {
    event.preventDefault()
    const input = $('request')
    const text = input.value.trim().replace(/[\n\r\u2028\u2029]+/g, ' ')
    if (!text) {
      $('status').textContent = 'Please enter a prayer request.'
      return
    }
    busy = true
    input.readOnly = true
    controls()
    $('status').textContent = 'Saving…'
    try {
      await push(requests, text)
      input.value = ''
      $('status').textContent = 'Request added.'
    } catch {
      $('status').textContent = 'Could not save your request. Please try again.'
    } finally {
      busy = false
      input.readOnly = false
      controls()
    }
  }
  $('manage').onclick = () => {
    editing = !editing
    $('manage').textContent = editing ? 'Done' : 'Moderate'
    $('manage').setAttribute('aria-expanded', editing)
    render()
  }

  function ask(row) {
    target = row
    $('question').textContent = row ? 'Delete this request?' : 'Delete every request?'
    $('preview').textContent = row ? row.text : 'This includes requests added while this window is open. You cannot undo this.'
    $('approve').textContent = row ? 'Delete' : 'Clear all'
    $('error').textContent = ''
    dialog.showModal()
  }
  $('wipe').onclick = () => ask(null)
  $('cancel').onclick = () => dialog.close()
  dialog.oncancel = event => { if (busy) event.preventDefault() }
  dialog.onclose = () => { $('password').value = '' }
  $('moderation').onsubmit = async event => {
    event.preventDefault()
    busy = true
    controls()
    $('error').textContent = 'Checking account…'
    try {
      await signInWithEmailAndPassword(auth, $('email').value.trim(), $('password').value)
      $('error').textContent = 'Deleting…'
      await remove(target ? child(requests, target.id) : requests)
      dialog.close()
      $('status').textContent = target ? 'Request removed.' : 'List cleared.'
    } catch {
      $('error').textContent = 'Could not delete. Check your admin login and permissions.'
    } finally {
      $('password').value = ''
      await signOut(auth).catch(() => {})
      busy = false
      controls()
    }
  }
}

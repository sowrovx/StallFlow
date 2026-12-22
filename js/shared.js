// Loaded before session.js on every page. No framework or bundler required.
const $ = selector => document.querySelector(selector)

// Keep the demo's existing session keys and JSON format.
// Let callers handle quota failures before confirming changes to the user.
const store = {
  read(key, fallback = null) {
    const raw = sessionStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  },
  write(key, value) {
    sessionStorage.setItem(key, JSON.stringify(value))
  },
  remove(key) {
    sessionStorage.removeItem(key)
  },
  has(key) {
    return sessionStorage.getItem(key) !== null
  }
}

const accounts = () => store.read('accounts', [])

// Labels and values come from the payments and platform summary builders.
const metrics=items=>'<div class="stats">'+items.map(([label,n])=>`<div>${label}<strong>${n}</strong></div>`).join('')+'</div>'

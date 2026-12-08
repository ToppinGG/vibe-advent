// soft admin gate. NOT real security: the whole calendar ships in the js bundle, so anyone who
// reads the code can see every day. this only keeps the team from stumbling into spoilers by accident.
// open /?admin=<ADMIN_KEY> once, the browser remembers it. /?exit forgets it.
const STORE = 'vibe-advent-2026:admin'
export const ADMIN_KEY = 'elf-on-duty-2026'

export function readAdmin(search: string): boolean {
  try {
    const p = new URLSearchParams(search)
    if (p.has('exit')) {
      localStorage.removeItem(STORE)
      history.replaceState(null, '', location.pathname)
      return false
    }
    if (p.get('admin') === ADMIN_KEY) {
      localStorage.setItem(STORE, '1')
      // keep the key out of the address bar after the first visit
      p.delete('admin')
      const rest = p.toString()
      history.replaceState(null, '', location.pathname + (rest ? `?${rest}` : ''))
    }
    return localStorage.getItem(STORE) === '1'
  } catch {
    return false
  }
}

/** true when this browser already passed the admin gate (used by the gallery to show the Hide button) */
export function isAdmin(): boolean {
  try {
    return localStorage.getItem(STORE) === '1'
  } catch {
    return false
  }
}

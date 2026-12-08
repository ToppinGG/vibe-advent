// everything the /admin panel needs. the admin is a real Supabase Auth user that also sits in the
// advent.admins table, so the database itself decides what the panel may do (see supabase/advent.sql).
// the login form asks for a username; supabase auth wants an email, so a username like "vibe" is
// turned into vibe@advent.local.
import { BUCKET, KEY, SB_URL, failure, type Member, type Post, type Score } from './gallery.ts'

const SESSION = 'vibe-advent-2026:session'
const DOMAIN = 'advent.local'

interface Session {
  access_token: string
  refresh_token: string
  /** unix seconds */
  expires_at: number
}

const read = (): Session | null => {
  try {
    return JSON.parse(localStorage.getItem(SESSION) ?? 'null')
  } catch {
    return null
  }
}
const write = (s: Session | null) => {
  try {
    if (s) localStorage.setItem(SESSION, JSON.stringify(s))
    else localStorage.removeItem(SESSION)
  } catch { /* storage blocked */ }
}
export const hasSession = (): boolean => read() !== null

async function grant(body: Record<string, string>, type: 'password' | 'refresh_token'): Promise<Session> {
  const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=${type}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(type === 'password' ? 'Wrong username or password.' : 'Your session expired. Sign in again.')
  const j = await r.json()
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Math.floor(Date.now() / 1000) + Number(j.expires_in ?? 3600) }
}

/** a valid access token, refreshed when it is about to expire */
async function token(): Promise<string> {
  let s = read()
  if (!s) throw new Error('Sign in first.')
  if (s.expires_at - 60 < Date.now() / 1000) {
    try {
      s = await grant({ refresh_token: s.refresh_token }, 'refresh_token')
      write(s)
    } catch (e) {
      write(null)
      throw e
    }
  }
  return s.access_token
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const t = await token()
  const headers = { apikey: KEY, Authorization: `Bearer ${t}`, 'Accept-Profile': 'advent', 'Content-Profile': 'advent', ...(init.headers as Record<string, string> | undefined) }
  return fetch(`${SB_URL}${path}`, { ...init, headers })
}

export async function signIn(username: string, password: string): Promise<void> {
  const u = username.trim().toLowerCase()
  const email = u.includes('@') ? u : `${u}@${DOMAIN}`
  const s = await grant({ email, password }, 'password')
  write(s)
  // a valid login is not enough: the account has to be listed as an admin
  const r = await call('/rest/v1/admins?select=user_id')
  const rows = r.ok ? await r.json() : []
  if (!Array.isArray(rows) || rows.length === 0) {
    write(null)
    throw new Error('This account is not an admin.')
  }
}
export const signOut = (): void => write(null)

export interface AdminPost extends Post {
  hidden: boolean
}
export async function adminListPosts(): Promise<AdminPost[]> {
  const r = await call('/rest/v1/posts?select=*&order=created_at.desc&limit=500')
  if (!r.ok) throw await failure(r)
  return r.json()
}
export async function adminSetHidden(id: string, hidden: boolean): Promise<void> {
  const r = await call(`/rest/v1/posts?id=eq.${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ hidden }) })
  if (!r.ok) throw await failure(r)
}
/** deletes the picture files first, then the row. returns how many files the storage really removed */
export async function adminDeletePost(p: Post): Promise<number> {
  const s = await call(`/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [p.storage_path, p.thumb_path] }) })
  if (!s.ok) throw await failure(s)
  const removed = await s.json().catch(() => [])
  const r = await call(`/rest/v1/posts?id=eq.${p.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
  if (!r.ok) throw await failure(r)
  return Array.isArray(removed) ? removed.length : 0
}

export interface MemberRow extends Member {
  created_at: string
}
export async function adminListMembers(): Promise<MemberRow[]> {
  const r = await call('/rest/v1/members?select=*&order=username.asc&limit=2000')
  if (!r.ok) throw await failure(r)
  return r.json()
}
/** adds or updates usernames in one request */
export async function adminAddMembers(rows: Member[]): Promise<void> {
  if (rows.length === 0) return
  const r = await call('/rest/v1/members?on_conflict=username', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) })
  if (!r.ok) throw await failure(r)
}
export async function adminDeleteMember(username: string): Promise<void> {
  const r = await call(`/rest/v1/members?username=eq.${encodeURIComponent(username)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
  if (!r.ok) throw await failure(r)
}

/** "varseana", "varseana Sean Vargas", "varseana, Sean Vargas" (one per line) or "a, b, c" -> rows + the ones that were rejected */
export function parseMembers(text: string): { rows: Member[]; bad: string[] } {
  const rows = new Map<string, Member>()
  const bad: string[] = []
  const add = (raw: string, name: string | null) => {
    const username = raw.trim().toLowerCase().replace(/@amazon\.com$/, '')
    if (!/^[a-z][a-z0-9._-]{1,29}$/.test(username)) return void bad.push(raw.trim())
    const n = name?.trim().slice(0, 60) || null
    rows.set(username, { username, name: n ?? rows.get(username)?.name ?? null })
  }
  for (const line of text.split(/\n|;/)) {
    const l = line.trim()
    if (!l) continue
    if (l.includes(',')) {
      const parts = l.split(',').map((x) => x.trim()).filter(Boolean)
      if (parts.every((x) => !/\s/.test(x))) parts.forEach((x) => add(x, null))
      else add(parts[0], parts.slice(1).join(', '))
    } else {
      const [first, ...rest] = l.split(/\s+/)
      add(first, rest.join(' ') || null)
    }
  }
  return { rows: [...rows.values()], bad }
}

export interface ScoreRow extends Score {
  id: string
}
/** every saved time (not only the best of each person), newest first */
export async function adminListScores(): Promise<ScoreRow[]> {
  const r = await call('/rest/v1/scores?select=*&order=created_at.desc&limit=1000')
  if (!r.ok) throw await failure(r)
  return r.json()
}
export async function adminDeleteScore(id: string): Promise<void> {
  const r = await call(`/rest/v1/scores?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
  if (!r.ok) throw await failure(r)
}

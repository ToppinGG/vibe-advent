// the shared gallery. it lives in its own Supabase project (ToppinGG account), schema
// `advent` (see supabase/advent.sql). we talk to it with plain fetch so the page does not
// need the supabase client library.
//
// the publishable key is PUBLIC by design (it ships in the bundle). what protects the data is
// row level security + the storage policies, not the key.
const DEFAULT_URL = 'https://ccaoeoyshqznbjxhcmom.supabase.co'
const DEFAULT_KEY = 'sb_publishable_UTpdLqL51RQhm00mLNcmNA_hQgMWeAu'
export const SB_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL
export const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_KEY
export const BUCKET = 'advent-photos'

export type Kind = 'tree' | 'meme' | 'gingerbread'
export interface Post {
  id: string
  kind: Kind
  author: string
  caption: string | null
  storage_path: string
  thumb_path: string
  created_at: string
}

export const auth = { apikey: KEY, Authorization: `Bearer ${KEY}` }

export const photoUrl = (path: string): string => `${SB_URL}/storage/v1/object/public/${BUCKET}/${path}`

/** pulls the readable part out of a PostgREST / storage error body */
export async function failure(r: Response): Promise<Error> {
  let msg = `${r.status}`
  try {
    const j = await r.json()
    msg = String(j.message ?? j.error ?? j.hint ?? msg)
  } catch { /* not json */ }
  return new Error(msg)
}

export async function listPosts(kind: Kind, limit = 60): Promise<Post[]> {
  const q = `kind=eq.${kind}&hidden=eq.false&select=id,kind,author,caption,storage_path,thumb_path,created_at&order=created_at.desc&limit=${limit}`
  const r = await fetch(`${SB_URL}/rest/v1/posts?${q}`, { headers: { ...auth, 'Accept-Profile': 'advent' } })
  if (!r.ok) throw await failure(r)
  return r.json()
}

async function put(path: string, blob: Blob) {
  const r = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=31536000' },
    body: blob,
  })
  if (!r.ok) throw await failure(r)
}

/** uploads the full picture + thumbnail, then writes the row */
export async function sharePost(p: { kind: Kind; author: string; caption: string; full: Blob; thumb: Blob }): Promise<void> {
  const id = crypto.randomUUID()
  const storage_path = `${p.kind}/${id}.jpg`
  const thumb_path = `${p.kind}/${id}-t.jpg`
  await put(storage_path, p.full)
  await put(thumb_path, p.thumb)
  const r = await fetch(`${SB_URL}/rest/v1/posts`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json', 'Content-Profile': 'advent', Prefer: 'return=minimal' },
    body: JSON.stringify({ id, kind: p.kind, author: p.author.trim(), caption: p.caption.trim() || null, storage_path, thumb_path }),
  })
  if (!r.ok) throw await failure(r)
}

/** every shared picture of every activity, newest first (the collage) */
export async function listAllPosts(limit = 300): Promise<Post[]> {
  const q = `hidden=eq.false&select=id,kind,author,caption,storage_path,thumb_path,created_at&order=created_at.desc&limit=${limit}`
  const r = await fetch(`${SB_URL}/rest/v1/posts?${q}`, { headers: { ...auth, 'Accept-Profile': 'advent' } })
  if (!r.ok) throw await failure(r)
  return r.json()
}

export interface Member {
  username: string
  name: string | null
}
/** name autocomplete: the server only answers with a few matches, never the whole list */
export async function searchMembers(q: string): Promise<Member[]> {
  if (q.trim().length < 2) return []
  const r = await fetch(`${SB_URL}/rest/v1/rpc/search_members`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json', 'Content-Profile': 'advent' },
    body: JSON.stringify({ p_q: q.trim() }),
  })
  if (!r.ok) return []
  return r.json()
}

export type Game = 'spot' | 'puzzle' | 'wordsearch'
export interface Score {
  game: Game
  author: string
  seconds: number
  created_at: string
}
/** best time of each person in one game, fastest first */
export async function topScores(game: Game, limit = 50): Promise<Score[]> {
  const q = `game=eq.${game}&select=game,author,seconds,created_at&order=seconds.asc,created_at.asc&limit=${limit}`
  const r = await fetch(`${SB_URL}/rest/v1/best_scores?${q}`, { headers: { ...auth, 'Accept-Profile': 'advent' } })
  if (!r.ok) throw await failure(r)
  return r.json()
}
export async function submitScore(game: Game, author: string, seconds: number): Promise<void> {
  const r = await fetch(`${SB_URL}/rest/v1/scores`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json', 'Content-Profile': 'advent', Prefer: 'return=minimal' },
    body: JSON.stringify({ game, author: author.trim(), seconds }),
  })
  if (!r.ok) throw await failure(r)
}

/** turns a raw error into something a person can act on */
export function friendly(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e)
  if (m.includes('too_many_posts')) return 'You already shared 5 pictures here. That is the limit.'
  if (m.includes('too_fast')) return 'That time looks too fast to be real, so it was not saved.'
  if (m.includes('too_many_scores')) return 'You already saved a lot of times for this game.'
  if (m.includes('slow_down')) return 'Lots of pictures right now. Try again in a few minutes.'
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'No connection. Check your internet and try again.'
  return 'The gallery is not available right now. You can still save your picture and post it in #vibe-sepo.'
}

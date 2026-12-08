// the activity formats the team voted for in #vibe-squad (2026-11-25 to 27).
// kind decides how the door will behave once its activity is built:
//   play  = interactive thing that lives inside the page
//   share = people post something (photo, meme...) and we show/collect it
//   watch = external link or media
//   letter = a message from VIBE
export type Kind = 'play' | 'share' | 'watch' | 'letter'

export interface Format {
  key: string
  title: string
  blurb: string
  kind: Kind
}

export const FORMATS: Record<string, Format> = {
  trivia: { key: 'trivia', title: 'Christmas Trivia', blurb: 'Answer questions about Christmas.', kind: 'play' },
  spot: { key: 'spot', title: 'Spot the Difference', blurb: 'Find the differences between two Christmas images.', kind: 'play' },
  riddle: { key: 'riddle', title: 'Christmas Riddle', blurb: 'Solve a Christmas riddle.', kind: 'play' },
  sphere: { key: 'sphere', title: 'Christmas Sphere', blurb: 'Decorate your own tree ornament.', kind: 'play' },
  playlist: { key: 'playlist', title: 'Christmas Playlist', blurb: 'Discover a Christmas playlist.', kind: 'watch' },
  snowman: { key: 'snowman', title: 'Build Your Snowman', blurb: 'Customize your own digital snowman.', kind: 'play' },
  puzzle: { key: 'puzzle', title: 'Christmas Puzzle', blurb: 'Complete a digital jigsaw puzzle.', kind: 'play' },
  wordsearch: { key: 'wordsearch', title: 'Christmas Word Search', blurb: 'Find the Christmas movie characters.', kind: 'play' },
  tree: { key: 'tree', title: 'Show Us Your Christmas Tree', blurb: 'Share a photo of your Christmas tree.', kind: 'share' },
  gingerbread: { key: 'gingerbread', title: 'AI Gingerbread House', blurb: 'Design a gingerbread house using AI.', kind: 'share' },
  meme: { key: 'meme', title: 'Christmas Meme Challenge', blurb: 'Share or create a Christmas meme.', kind: 'share' },
  santa: { key: 'santa', title: "Santa's Special Delivery", blurb: 'A surprise letter from VIBE.', kind: 'letter' },
}

import Trivia from './activities/Trivia.tsx'
import Riddle from './activities/Riddle.tsx'
import WordSearch from './activities/WordSearch.tsx'
import Puzzle from './activities/Puzzle.tsx'
import Playlist from './activities/Playlist.tsx'
import Letter from './activities/Letter.tsx'
import Sphere from './activities/Sphere.tsx'
import Snowman from './activities/Snowman.tsx'
import Spot from './activities/Spot.tsx'
import Meme from './activities/Meme.tsx'
import PhotoCard from './activities/PhotoCard.tsx'

// picks the activity for a format key. slot picks the content table, day is the calendar day shown on cards.
export default function Activity({ format, day, slot }: { format: string; day: number; slot: number }) {
  switch (format) {
    case 'trivia': return <Trivia day={slot} />
    case 'riddle': return <Riddle day={slot} />
    case 'wordsearch': return <WordSearch />
    case 'puzzle': return <Puzzle day={slot} />
    case 'playlist': return <Playlist />
    case 'santa': return <Letter />
    case 'sphere': return <Sphere />
    case 'snowman': return <Snowman />
    case 'spot': return <Spot day={slot} />
    case 'meme': return <Meme />
    case 'tree': return <PhotoCard day={day} mode="tree" />
    case 'gingerbread': return <PhotoCard day={day} mode="gingerbread" />
    default: return <p>Coming soon.</p>
  }
}

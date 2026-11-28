import Trivia from './activities/Trivia.tsx'
import Riddle from './activities/Riddle.tsx'
import Bingo from './activities/Bingo.tsx'
import Puzzle from './activities/Puzzle.tsx'
import Playlist from './activities/Playlist.tsx'
import Letter from './activities/Letter.tsx'
import Sphere from './activities/Sphere.tsx'
import Snowman from './activities/Snowman.tsx'
import Spot from './activities/Spot.tsx'
import Meme from './activities/Meme.tsx'
import PhotoCard from './activities/PhotoCard.tsx'

// picks the activity for a format key. day is passed so repeated formats can load different content.
export default function Activity({ format, day }: { format: string; day: number }) {
  switch (format) {
    case 'trivia': return <Trivia day={day} />
    case 'riddle': return <Riddle day={day} />
    case 'bingo': return <Bingo day={day} />
    case 'puzzle': return <Puzzle day={day} />
    case 'playlist': return <Playlist />
    case 'santa': return <Letter />
    case 'sphere': return <Sphere />
    case 'snowman': return <Snowman />
    case 'spot': return <Spot day={day} />
    case 'meme': return <Meme />
    case 'tree': return <PhotoCard day={day} mode="tree" />
    case 'gingerbread': return <PhotoCard day={day} mode="gingerbread" />
    default: return <p>Coming soon.</p>
  }
}

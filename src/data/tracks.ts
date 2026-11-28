// the 8 carols in /public/audio. all public domain (US air force bands, 1920s recordings),
// so no attribution is legally required, we credit them anyway in the footer.
export interface Track {
  file: string
  title: string
  by: string
}

export const TRACKS: Track[] = [
  { file: 'jingle-bells', title: 'Jingle Bells', by: 'Starlifter and Roots in Blue, USAF Band' },
  { file: 'we-wish-you-a-merry-christmas', title: 'We Wish You a Merry Christmas', by: 'Starlifter and Roots in Blue, USAF Band' },
  { file: 'deck-the-halls', title: 'Deck the Halls', by: 'USAF Concert Band' },
  { file: 'joy-to-the-world', title: 'Joy to the World', by: 'Starlifter and Roots in Blue, USAF Band' },
  { file: 'carol-of-the-bells', title: 'Carol of the Bells', by: 'USAF Band of the Rockies' },
  { file: 'the-first-noel', title: 'The First Noel', by: 'Starlifter and Roots in Blue, USAF Band' },
  { file: 'o-holy-night', title: 'O Holy Night', by: 'Starlifter and Roots in Blue, USAF Band' },
  { file: 'silent-night', title: 'Silent Night', by: 'Starlifter and Roots in Blue, USAF Band' },
]

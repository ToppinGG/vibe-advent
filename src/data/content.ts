// all the playable content in one place so the team can edit text without touching components.
// english on purpose (same as the ui). costa rica flavor where it fits.

export interface Question {
  q: string
  options: string[]
  answer: number // index in options
  fact: string
}

export const TRIVIA: Record<number, Question[]> = {
  1: [
    { q: 'Which country gave us the decorated Christmas tree tradition as we know it?', options: ['Germany', 'Italy', 'United States', 'Sweden'], answer: 0, fact: 'German families were decorating fir trees in the 1500s.' },
    { q: 'How many reindeer pull Santa’s sleigh, not counting Rudolph?', options: ['6', '8', '9', '12'], answer: 1, fact: 'Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner and Blitzen.' },
    { q: 'In which country is it a tradition to eat fried chicken from a fast food chain on Christmas?', options: ['Japan', 'Brazil', 'Norway', 'Spain'], answer: 0, fact: 'It started with a 1974 ad campaign and people book their buckets weeks ahead.' },
    { q: 'What is the name of the Grinch’s dog?', options: ['Cindy', 'Max', 'Buddy', 'Rex'], answer: 1, fact: 'Max pulls the sleigh with a single antler tied to his head.' },
    { q: 'Which plant do people traditionally kiss under at Christmas?', options: ['Holly', 'Ivy', 'Mistletoe', 'Poinsettia'], answer: 2, fact: 'The custom is said to bring luck and friendship.' },
  ],
  10: [
    { q: 'The poinsettia, the red Christmas flower, is native to which country?', options: ['Mexico', 'Finland', 'Italy', 'Canada'], answer: 0, fact: 'Aztecs used it long before it became a Christmas symbol.' },
    { q: 'In which language was “Silent Night” first sung?', options: ['English', 'Latin', 'German', 'French'], answer: 2, fact: '“Stille Nacht” was first performed in Austria in 1818.' },
    { q: 'In Costa Rica, tamales are traditionally wrapped in…', options: ['Corn husks', 'Banana leaves', 'Foil', 'Palm bark'], answer: 1, fact: 'Banana leaves give tamales their smell and keep them moist.' },
    { q: 'Which story features a miser named Ebenezer Scrooge?', options: ['The Nutcracker', 'A Christmas Carol', 'Elf', 'The Polar Express'], answer: 1, fact: 'Charles Dickens wrote it in 1843, in only six weeks.' },
    { q: 'How many days are there in “The Twelve Days of Christmas”?', options: ['7', '10', '12', '25'], answer: 2, fact: 'They run from December 25 to January 5.' },
  ],
  17: [
    { q: 'What shape is a candy cane said to resemble?', options: ['A shepherd’s crook', 'A bell', 'A star', 'A sleigh'], answer: 0, fact: 'The red and white stripes came later.' },
    { q: 'Which composer wrote the ballet “The Nutcracker”?', options: ['Mozart', 'Tchaikovsky', 'Vivaldi', 'Bach'], answer: 1, fact: 'It premiered in Saint Petersburg in 1892.' },
    { q: 'What is the nativity scene commonly called in Costa Rica?', options: ['El Portal', 'La Posada', 'El Nacimiento Sur', 'La Vela'], answer: 0, fact: 'Many families keep their portal up until early January.' },
    { q: 'What is the name of the boy left “Home Alone”?', options: ['Max', 'Buzz', 'Kevin', 'Peter'], answer: 2, fact: 'Kevin McCallister, played by Macaulay Culkin in 1990.' },
    { q: 'What do people in the UK call December 26?', options: ['Boxing Day', 'Gift Day', 'Second Christmas', 'Twelfth Day'], answer: 0, fact: 'The name comes from boxes of gifts given to service workers.' },
  ],
}

export interface Riddle {
  q: string
  hint: string
  accept: string[] // lowercase, matched as substrings of the normalized answer
  reveal: string
}

export const RIDDLES: Record<number, Riddle[]> = {
  3: [
    { q: 'I fall but never get hurt. I cover the ground but I am not a blanket. What am I?', hint: 'It is white and cold.', accept: ['snow', 'snowfall'], reveal: 'Snow' },
    { q: 'I am tall in December and wear lights and a star, but I have no feet. What am I?', hint: 'You put gifts under me.', accept: ['tree'], reveal: 'A Christmas tree' },
    { q: 'I am wrapped with care and torn open with joy. What am I?', hint: 'Look under the tree.', accept: ['gift', 'present'], reveal: 'A gift' },
  ],
  11: [
    { q: 'I hang by the fireplace and get stuffed with treats. What am I?', hint: 'It is made of fabric and shaped like a foot.', accept: ['stocking', 'sock'], reveal: 'A Christmas stocking' },
    { q: 'I am red and white, I look like a shepherd’s crook, and you can lick me. What am I?', hint: 'It tastes like peppermint.', accept: ['candy cane', 'cane'], reveal: 'A candy cane' },
    { q: 'I fly all night with no wings of my own, pulled by a team of animals. What am I?', hint: 'It leaves tracks in the snow.', accept: ['sleigh', 'sled'], reveal: 'Santa’s sleigh' },
  ],
  18: [
    { q: 'I melt when the sun smiles at me and I wear a carrot for a nose. What am I?', hint: 'He is made of three balls of snow.', accept: ['snowman', 'snow man'], reveal: 'A snowman' },
    { q: 'I am round and shiny and I hang from the tree. What am I?', hint: 'It breaks if it falls.', accept: ['ornament', 'bauble', 'ball', 'sphere'], reveal: 'An ornament' },
    { q: 'I ring but I am not a phone. I jingle all the way. What am I?', hint: 'Think of the song.', accept: ['bell'], reveal: 'Bells' },
  ],
}

// word search: Christmas movie characters. movie is shown next to each name as a clue.
export const WORDSEARCH: { word: string; movie: string }[] = [
  { word: 'MCCLANE', movie: 'Die Hard' },
  { word: 'GRUBER', movie: 'Die Hard' },
  { word: 'ARGYLE', movie: 'Die Hard' },
  { word: 'KEVIN', movie: 'Home Alone' },
  { word: 'BUDDY', movie: 'Elf' },
  { word: 'GRINCH', movie: 'How the Grinch Stole Christmas' },
  { word: 'SCROOGE', movie: 'A Christmas Carol' },
  { word: 'GRISWOLD', movie: 'Christmas Vacation' },
  { word: 'RALPHIE', movie: 'A Christmas Story' },
  { word: 'RUDOLPH', movie: 'Rudolph the Red-Nosed Reindeer' },
  { word: 'CLARENCE', movie: 'It’s a Wonderful Life' },
  { word: 'FROSTY', movie: 'Frosty the Snowman' },
]

// puzzle photos: file + label
export const PUZZLES: Record<number, { img: string; title: string }> = {
  7: { img: '/img/sky.jpg', title: 'Snow-covered firs' },
  15: { img: '/img/lights.jpg', title: 'Christmas lights at night' },
}

// the letter is written BY VIBE and addressed TO the whole TSE team at Amazon.
// the body stays generic on purpose, so it works for everybody who reads it.
export const SANTA_LETTER = {
  to: 'Dear TSE team,',
  body: [
    'Another year is almost over. Behind every single day of it there were people who showed up, learned something new, lent a hand to a teammate and kept going when things got busy. That is what makes this team special.',
    'This calendar is our way of saying thank you. Every door hid a small surprise because we wanted you to stop for a minute, smile and play a little, even in the middle of a busy season.',
    'We hope the holidays bring you rest, good food, time with the people you love and plenty of well-deserved quiet. See you in the new year, ready for whatever comes next.',
  ],
  sign: 'Merry Christmas from all of us at VIBE',
}

// spot the difference: differences are defined in image space (0-1) so they scale with any size.
// op: tint = recolor a spot, shift = move the pixels, mirror = flip a patch, blur = soften it
export interface Diff {
  x: number
  y: number
  r: number
  op: 'tint' | 'shift' | 'mirror' | 'cover'
  color?: string
  dx?: number
  dy?: number
  from?: [number, number]
}
export const SPOT: Record<number, { img: string; title: string; diffs: Diff[] }> = {
  2: {
    img: '/img/cookies.jpg',
    title: 'Cookie decorating',
    diffs: [
      { x: 0.1, y: 0.55, r: 0.06, op: 'tint', color: '#d9548c' },
      { x: 0.7, y: 0.62, r: 0.06, op: 'cover', from: [0.1, 0.58] },
      { x: 0.42, y: 0.65, r: 0.06, op: 'mirror' },
      { x: 0.55, y: 0.45, r: 0.055, op: 'shift', dx: 0.05, dy: 0.03 },
      { x: 0.2, y: 0.32, r: 0.05, op: 'tint', color: '#4aa3d9' },
    ],
  },
  14: {
    img: '/img/tree.jpg',
    title: 'The family tree',
    diffs: [
      { x: 0.545, y: 0.33, r: 0.04, op: 'tint', color: '#3b82f6' },
      { x: 0.41, y: 0.57, r: 0.045, op: 'tint', color: '#22c55e' },
      { x: 0.685, y: 0.41, r: 0.035, op: 'cover', from: [0.6, 0.46] },
      { x: 0.3, y: 0.86, r: 0.045, op: 'tint', color: '#e5b53a' },
      { x: 0.56, y: 0.17, r: 0.05, op: 'cover', from: [0.3, 0.2] },
    ],
  },
}

export const MEME_PHOTOS: { img: string; label: string }[] = [
  { img: '/img/cookies.jpg', label: 'Cookies' },
  { img: '/img/ginger.jpg', label: 'Gingerbread' },
  { img: '/img/santa.jpg', label: 'Santa' },
  { img: '/img/tree.jpg', label: 'Tree' },
  { img: '/img/lights.jpg', label: 'Night lights' },
  { img: '/img/baubles.jpg', label: 'Baubles' },
  { img: '/img/sky.jpg', label: 'Snowy firs' },
  { img: '/img/cane.jpg', label: 'Candy cane' },
]

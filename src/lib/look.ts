/* Avatars: fourteen food characters, seven moods. The food and its face are separate drawings on top of each other, so a mood only swaps the face. */
export const AVATARS = {
  croissant: 'Croissant',
  bao: 'Dumpling',
  pizza: 'Pizza',
  avocado: 'Avocado',
  broccoli: 'Broccoli',
  sushi: 'Sushi',
  coffee: 'Coffee',
  boba: 'Boba',
  burger: 'Burger',
  chilli: 'Chilli',
  egg: 'Fried egg',
  grapes: 'Grapes',
  fries: 'Fries',
  donut: 'Donut',
} as const
export const MOODS = {
  default: 'Default',
  happy: 'Happy',
  wink: 'Wink',
  surprised: 'Surprised',
  cool: 'Cool',
  sleepy: 'Sleepy',
  excited: 'Excited',
} as const
export type AvatarId = keyof typeof AVATARS
export type Mood = keyof typeof MOODS
export type Look = { id: AvatarId; mood: Mood }
export const EVERYONE = Object.keys(AVATARS) as AvatarId[],
  EVERY_MOOD = Object.keys(MOODS) as Mood[]
/** For screen readers: "Croissant, sleepy". */
export const nameOf = (l: Look) => AVATARS[l.id] + (l.mood === 'default' ? '' : `, ${MOODS[l.mood].toLowerCase()}`)

/** Where the face sits in each drawing, from the left and from the top, so small round crops keep it in view. */
export const FACE: Record<AvatarId, [number, number]> = {
  croissant: [0.56, 0.52],
  bao: [0.51, 0.59],
  pizza: [0.42, 0.55],
  avocado: [0.47, 0.62],
  broccoli: [0.47, 0.73],
  sushi: [0.59, 0.57],
  coffee: [0.54, 0.54],
  boba: [0.48, 0.6],
  burger: [0.51, 0.45],
  chilli: [0.52, 0.52],
  egg: [0.54, 0.53],
  grapes: [0.49, 0.55],
  fries: [0.5, 0.66],
  donut: [0.5, 0.36],
}
/** The empty space under the flatter ones, as a share of the drawing. Taking it away stands them on the ground. */
export const GAP: Partial<Record<AvatarId, number>> = {
  croissant: 0.133,
  bao: 0.07,
  broccoli: 0.04,
  sushi: 0.168,
  burger: 0.109,
  egg: 0.08,
  grapes: 0.021,
  donut: 0.064,
}

export const PLAIN: Look = { id: 'croissant', mood: 'default' }
/** Any one of these but this one. */
export const another = <T>(all: T[], not: T): T => {
  const rest = all.filter((x) => x !== not)
  return rest[Math.floor(Math.random() * rest.length)]
}

/** The sample members. */
export const LOOKS: Record<string, Look> = {
  ananya: { id: 'egg', mood: 'happy' },
  karthik: { id: 'coffee', mood: 'wink' },
  farah: { id: 'boba', mood: 'default' },
  nikhil: { id: 'chilli', mood: 'cool' },
  sneha: { id: 'bao', mood: 'happy' },
  arjun: { id: 'pizza', mood: 'wink' },
  rohan: { id: 'donut', mood: 'surprised' },
  divya: { id: 'fries', mood: 'excited' },
}

/** Characters saved before these drawings had a shape and a colour. Each old shape becomes the closest new one, and starts with the default face. */
const BEFORE: Record<string, AvatarId> = { idli: 'bao', bonda: 'burger', modak: 'broccoli', drip: 'boba' }
export function readLook(x: unknown): Look | undefined {
  if (!x || typeof x !== 'object') return
  const { id, shape, mood } = x as { id?: string; shape?: string; mood?: string }
  return id && Object.hasOwn(AVATARS, id)
    ? { id: id as AvatarId, mood: mood && Object.hasOwn(MOODS, mood) ? (mood as Mood) : 'default' }
    : shape && Object.hasOwn(BEFORE, shape)
      ? { id: BEFORE[shape], mood: 'default' }
      : undefined
}

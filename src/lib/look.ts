/* Avatars: twelve food characters. Each is two drawings that sit on top of each other, the food and its face, so a face can change without redrawing the food. */
export const AVATARS = { croissant: 'Croissant', bao: 'Bao', pizza: 'Pizza', avocado: 'Avocado', broccoli: 'Broccoli', sushi: 'Sushi', coffee: 'Coffee', boba: 'Boba', burger: 'Burger', chilli: 'Chilli', egg: 'Fried egg', grapes: 'Grapes' } as const
export type AvatarId = keyof typeof AVATARS
export type Look = { id: AvatarId }
export const EVERYONE = Object.keys(AVATARS) as AvatarId[]

/** Where the face sits in each drawing, from the left and from the top, so small round crops keep it in view. */
export const FACE: Record<AvatarId, [number, number]> = { croissant: [0.56, 0.52], bao: [0.51, 0.59], pizza: [0.42, 0.55], avocado: [0.47, 0.62], broccoli: [0.47, 0.73], sushi: [0.59, 0.57], coffee: [0.54, 0.54], boba: [0.48, 0.6], burger: [0.51, 0.45], chilli: [0.52, 0.52], egg: [0.54, 0.53], grapes: [0.49, 0.55] }
/** The empty space under the flatter ones, as a share of the drawing. Taking it away stands them on the ground. */
export const GAP: Partial<Record<AvatarId, number>> = { croissant: 0.133, bao: 0.07, broccoli: 0.04, sushi: 0.168, burger: 0.109, egg: 0.08, grapes: 0.021 }

export const PLAIN: Look = { id: 'croissant' }
export const another = (not: AvatarId): Look => { const rest = EVERYONE.filter((x) => x !== not); return { id: rest[Math.floor(Math.random() * rest.length)] } }

/** The sample members. */
export const LOOKS: Record<string, Look> = { ananya: { id: 'egg' }, karthik: { id: 'coffee' }, farah: { id: 'boba' }, nikhil: { id: 'chilli' }, sneha: { id: 'bao' }, arjun: { id: 'pizza' }, rohan: { id: 'grapes' }, divya: { id: 'avocado' } }

/** Characters saved before these drawings had a shape and a colour. Each old shape becomes the closest new one. */
const BEFORE: Record<string, AvatarId> = { idli: 'bao', bonda: 'burger', modak: 'broccoli', drip: 'boba' }
export function readLook(x: unknown): Look | undefined {
  if (!x || typeof x !== 'object') return
  const { id, shape } = x as { id?: string; shape?: string }
  return id && Object.hasOwn(AVATARS, id) ? { id: id as AvatarId } : shape && Object.hasOwn(BEFORE, shape) ? { id: BEFORE[shape] } : undefined
}

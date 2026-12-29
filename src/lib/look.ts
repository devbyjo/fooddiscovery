/* Avatars. A look is a handful of choices; each one is a picture layer that fits every body. */
export const SHAPES = { idli: 'Idli', bonda: 'Bonda', modak: 'Modak', drip: 'Chutney' } as const
export const COLORS = { lime: 'Lime', coral: 'Coral', sky: 'Sky', grape: 'Grape', rose: 'Rose', cream: 'Cream' } as const
export const MOODS = { happy: 'Well fed', hungry: 'Hungry', spicy: 'Too spicy', sweet: 'Sweet tooth', coma: 'Food coma', picky: 'Picky' } as const
export const GLASSES = { goggles: 'Goggles', shades: 'Shades', round: 'Round', hearts: 'Hearts', stars: 'Stars' } as const
export const HATS = { leaf: 'Curry leaf', chef: 'Chef', cap: 'Cap', beanie: 'Beanie', party: 'Party', crown: 'Crown' } as const
export const SNACKS = { kaapi: 'Kaapi', dosa: 'Dosa', vada: 'Vada', chilli: 'Chilli', cone: 'Ice cream', pizza: 'Pizza' } as const
export type Look = { shape: keyof typeof SHAPES; color: keyof typeof COLORS; mood: keyof typeof MOODS; eyes?: keyof typeof GLASSES; hat?: keyof typeof HATS; snack?: keyof typeof SNACKS }

export const PLAIN: Look = { shape: 'idli', color: 'lime', mood: 'happy', hat: 'leaf' }
const any = <T extends object>(o: T) => { const k = Object.keys(o) as (keyof T)[]; return k[Math.floor(Math.random() * k.length)] }
export const shuffled = (shape: Look['shape']): Look => ({ shape, color: any(COLORS), mood: any(MOODS), eyes: Math.random() < 0.6 ? any(GLASSES) : undefined, hat: Math.random() < 0.75 ? any(HATS) : undefined, snack: Math.random() < 0.75 ? any(SNACKS) : undefined })
/** Picture names, back to front. */
export const layers = (l: Look) => [`body-${l.color}`, `mood-${l.mood}`, l.eyes && `eyes-${l.eyes}`, l.hat && `hat-${l.hat}`, l.snack && `snack-${l.snack}`].filter(Boolean).map((x) => `${l.shape}-${x}`)
/** How far down the picture the eyes sit, so faces can be cropped the same way on every body. */
export const EYE: Record<Look['shape'], number> = { idli: 0.6, bonda: 0.5, modak: 0.64, drip: 0.48 }

/** The sample members. */
export const LOOKS: Record<string, Look> = {
  ananya: { shape: 'idli', color: 'rose', mood: 'sweet', hat: 'party' }, karthik: { shape: 'bonda', color: 'lime', mood: 'picky', snack: 'kaapi' }, farah: { shape: 'drip', color: 'coral', mood: 'happy', eyes: 'round' },
  nikhil: { shape: 'bonda', color: 'coral', mood: 'spicy', hat: 'cap', snack: 'chilli' }, sneha: { shape: 'idli', color: 'cream', mood: 'happy', hat: 'beanie', snack: 'vada' }, arjun: { shape: 'modak', color: 'sky', mood: 'happy', eyes: 'shades' },
  rohan: { shape: 'drip', color: 'grape', mood: 'happy', eyes: 'hearts', snack: 'cone' }, divya: { shape: 'modak', color: 'lime', mood: 'hungry', eyes: 'goggles' },
}

export const ART = import.meta.glob<string>('./*.webp', { eager: true, import: 'default', query: '?url' })
export const AVATARS = import.meta.glob<string>('./avatars/*.svg', { eager: true, import: 'default', query: '?url' })

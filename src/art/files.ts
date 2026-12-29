/* The prototype is one file, so its pictures travel inside it. The web version loads them as they're needed (files.live.ts). */
export const ART = import.meta.glob<string>('./*.webp', { eager: true, import: 'default', query: '?inline' })
export const AVATARS = import.meta.glob<string>('./avatars/*.svg', { eager: true, import: 'default', query: '?inline' })

export const ART = import.meta.glob<string>('./*.webp', { eager: true, import: 'default', query: '?url' })
export const CHARS = import.meta.glob<string>('./chars/*.webp', { eager: true, import: 'default', query: '?url' })

import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge({ extend: { theme: { radius: ['tile', 'ctl'] } } })
export const cn = (...c: ClassValue[]) => twMerge(clsx(c))

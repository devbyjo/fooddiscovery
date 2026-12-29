/* Every number behind XP, levels, runs, quests and badges. The app and the server both read this file. */

export type Earns = 'rec' | 'answer' | 'list' | 'visit' | 'save' | 'comment' | 'endorsed' | 'followed'

export const XP: Record<Earns, number> = { rec: 20, answer: 15, list: 35, visit: 20, save: 2, comment: 5, endorsed: 5, followed: 0 }
export const QUEST_XP = 30
/** How many of each can earn in one day. */
export const PER_DAY: Record<Earns, number> = { rec: 5, answer: 5, list: 2, visit: 3, save: 5, comment: 3, endorsed: 10, followed: 99 }
/** Most XP in one day, not counting quests. */
export const DAY_LIMIT = 150

export const LEVELS = [
  { at: 0, name: 'Curious Eater' }, { at: 150, name: 'Food Explorer' }, { at: 400, name: 'Food Enthusiast' }, { at: 800, name: 'Local Connoisseur' }, { at: 1500, name: 'Food Insider' },
] as const

/** What counts as enough. */
export const ENOUGH = { recWords: 5, listPlaces: 3, commentWords: 6, visitWords: 3, gemKnownBy: 2, sameText: 0.8, sameList: 0.7, visitAgainDays: 30 }
/** Good calls that don't count: brand-new accounts, the same person over and over, pairs trading them. */
export const TRUST = { minAccountDays: 1, fromSamePerson: 3, traded: 3, windowDays: 30 }

export const RUN = { paces: [3, 5, 7], pace: 5, spareEvery: 7, maxSpare: 2, milestones: [3, 7, 14, 30, 60, 100] }

export type QuestId = 'guru' | 'curator' | 'gem' | 'hood' | 'sharer' | 'morning' | 'helper' | 'talker' | 'saver'
/** `goal` is [everyone, from Local Connoisseur up]. One comes from each group every week. */
export const QUESTS: Record<QuestId, { group: 0 | 1 | 2; name: string; line: (n: number) => string; goal: [number, number] }> = {
  guru: { group: 0, name: 'Recommendation Guru', line: (n) => `Recommend ${n} places you like`, goal: [3, 4] },
  curator: { group: 0, name: 'Collector', line: (n) => (n > 1 ? `Publish ${n} collections` : 'Publish a collection of three places or more'), goal: [1, 2] },
  gem: { group: 0, name: 'Hidden Gem Hunter', line: (n) => (n > 1 ? `Recommend ${n} places hardly anyone has mentioned` : 'Recommend a place hardly anyone has mentioned'), goal: [1, 2] },
  hood: { group: 1, name: 'Neighbourhood Explorer', line: (n) => `Try or recommend ${n} places in an area that's new to you`, goal: [2, 3] },
  sharer: { group: 1, name: 'Experience Sharer', line: (n) => `Tell people how ${n} visits went`, goal: [2, 3] },
  morning: { group: 1, name: 'Early Riser', line: (n) => `Recommend ${n} breakfast places`, goal: [2, 3] },
  helper: { group: 2, name: 'Community Helper', line: (n) => (n > 1 ? `Answer ${n} people's questions with a place` : "Answer someone's question with a place"), goal: [1, 3] },
  talker: { group: 2, name: 'Good Company', line: (n) => `Join in on ${n} conversations`, goal: [3, 4] },
  saver: { group: 2, name: 'Next on the List', line: (n) => `Save ${n} recommendations to try`, goal: [5, 5] },
}

export type BadgeId = 'first' | 'coffee' | 'breakfast' | 'scout' | 'gem' | 'taste' | 'hero'
export const BADGES: Record<BadgeId, { name: string; line: string; goal: number }> = {
  first: { name: 'First Discovery', line: 'Recommend your first place', goal: 1 },
  coffee: { name: 'Coffee Connoisseur', line: 'Recommend 10 places for coffee', goal: 10 },
  breakfast: { name: 'Breakfast Club', line: 'Recommend 10 breakfast places', goal: 10 },
  scout: { name: 'Neighbourhood Scout', line: 'Recommend or visit places in 5 areas', goal: 5 },
  gem: { name: 'Hidden Gem Hunter', line: 'Recommend 5 lesser-known places', goal: 5 },
  taste: { name: 'Taste Maker', line: 'Get 25 good calls on your tips', goal: 25 },
  hero: { name: 'Community Hero', line: 'Help 20 different people find a place', goal: 20 },
}

/** Why something earned nothing, in words a person can act on. */
export const WHY = {
  repeat: "You've already earned XP for this place", thin: 'A little more detail earns XP', copy: 'This is close to something you already posted', short: 'Three places or more earns XP',
  source: 'Say where you heard about it to earn XP', photo: 'Add a photo to earn 20 XP', limit: "That's all the XP for today. It still counts", self: 'This one is your own', notip: 'Nobody has recommended it yet', newcomer: 'From a very new account', pair: 'Same person, several times', traded: 'Traded good calls',
} as const
export type Why = keyof typeof WHY

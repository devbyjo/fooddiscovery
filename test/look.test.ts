import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { EVERY_MOOD, EVERYONE, LOOKS, readLook } from '../src/lib/look.ts'

test('every character has its food and a face for every mood', () => {
  for (const id of EVERYONE)
    for (const x of ['body', ...EVERY_MOOD])
      assert.ok(existsSync(new URL(`../src/art/avatars/${id}.${x}.svg`, import.meta.url)), `${id}.${x}`)
})
test('looks saved by earlier versions still open', () => {
  assert.deepEqual(readLook({ shape: 'idli', color: 'lime', mood: 'happy' }), { id: 'bao', mood: 'default' })
  assert.deepEqual(readLook({ id: 'sushi' }), { id: 'sushi', mood: 'default' })
  assert.deepEqual(readLook({ id: 'donut', mood: 'cool' }), { id: 'donut', mood: 'cool' })
  assert.equal(readLook({ id: 'toString' }), undefined)
  assert.equal(readLook(null), undefined)
})
test('the sample people do not share a character', () => {
  const ids = Object.values(LOOKS).map((l) => l.id)
  assert.equal(new Set(ids).size, ids.length)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clean } from './index.js'

test('clean validates and normalizes input', () => {
  assert.equal(clean({ title: 'x', url: 'javascript:alert(1)' }), null)
  assert.equal(clean({ title: ' ', url: 'https://a.com' }), null)
  assert.equal(clean(null), null)
  assert.deepEqual(clean({ title: ' Hi ', url: 'https://a.com', category: ' Design ', tags: 'UI, ui ,, book' }), {
    title: 'Hi', url: 'https://a.com', description: '', category: 'design', tags: 'ui,book',
  })
  assert.equal(clean({ title: 'a', url: 'https://a.com' }).category, 'misc')
})

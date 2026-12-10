import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ROLE_MAX } from '../../../../DS-Bot/ds-bot/src/host/constants.js'
import { signatures } from '../signatures.js'

test('original signatures fit the exact native one-line role budget and normalize uniquely', () => {
  assert.equal(signatures.length, 50)
  assert.ok(Object.isFrozen(signatures))
  assert.equal(new Set(signatures.map(label => label.normalize('NFKC'))).size, signatures.length)
  for (const label of signatures) {
    assert.equal(label, label.trim())
    assert.ok(label.length > 0 && label.length <= ROLE_MAX)
    assert.ok(/[\p{Script=Han}]/u.test(label))
    assert.doesNotMatch(label, /[\p{C}\p{Zl}\p{Zp}:：<>`]/u)
  }
})

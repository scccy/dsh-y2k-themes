import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ZANGAI_FRAME, hostDefaultNames, isHostDefaultName, zangaiName, zangaiNameFor } from '../names.js'

test('the frame keeps its opening, closing and both spaces', () => {
  assert.equal(zangaiName(''), '★葬爱....  ヤ')
  assert.equal(zangaiName('数据规划执行者'), '★葬爱.... 数据规划执行者 ヤ')
  assert.equal(zangaiName(''), `${ZANGAI_FRAME.open}  ${ZANGAI_FRAME.close}`)
  assert.equal(zangaiName(), zangaiName(''))
})

test('only the host placeholder counts as an unnamed new Bot', () => {
  for (const name of hostDefaultNames) assert.equal(isHostDefaultName(name), true, name)
  assert.equal(isHostDefaultName('New Bot 2'), true)
  assert.equal(isHostDefaultName('新 Bot 12'), true)
  assert.equal(isHostDefaultName(' 新 Bot '), true)
  assert.equal(isHostDefaultName('数据规划执行者'), false)
  assert.equal(isHostDefaultName('New Bot Lab'), false)
  assert.equal(isHostDefaultName('★葬爱....  ヤ'), false)
  assert.equal(isHostDefaultName(''), false)
  assert.equal(isHostDefaultName(undefined), false)
})

test('a second unnamed Bot numbers the middle and never breaks the frame', () => {
  assert.equal(zangaiNameFor(), '★葬爱....  ヤ')
  assert.equal(zangaiNameFor(['★葬爱....  ヤ']), '★葬爱.... 2 ヤ')
  assert.equal(zangaiNameFor(['★葬爱....  ヤ', '★葬爱.... 2 ヤ']), '★葬爱.... 3 ヤ')
  assert.equal(zangaiNameFor(['★葬爱.... 数据规划执行者 ヤ']), '★葬爱....  ヤ')
})
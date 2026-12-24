import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze} from './analyze.mjs'
const e = (time,user='sam',result='fail',ip='192.0.2.1') => ({time,user,result,ip})
test('sorts and includes window boundary',()=>assert.equal(analyze([e(300),e(0),e(2)])[0].rule,'repeated-failure'))
test('expires old failures',()=>assert.deepEqual(analyze([e(0),e(1),e(301)]),[]))
test('separates sources',()=>assert.deepEqual(analyze([e(0),e(1),e(2,'sam','fail','::1')]),[]))
test('correlates only targeted users',()=>assert.deepEqual(analyze([
  e(0),e(1,'a'),e(2,'b'),e(3,'c','success'),e(4,'a','success')
]).map(a=>a.rule),['possible-spray','success-after-failures']))
test('suppresses duplicate burst alerts',()=>assert.equal(analyze([0,1,2,3].map(t=>e(t))).length,1))
test('rejects malformed data',()=>assert.throws(()=>analyze([{}])))

import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

function run(...args) {
  return spawnSync(process.execPath, ['cli.mjs', ...args], {
    cwd: new URL('.', import.meta.url),
    encoding: 'utf8'
  })
}

test('CLI report matches the reviewed findings', () => {
  const report = run('sample.json')
  const expected = readFileSync(new URL('expected.json', import.meta.url), 'utf8')
  assert.equal(report.status, 0)
  assert.deepEqual(JSON.parse(report.stdout), JSON.parse(expected))
})

test('gate fails on high severity and still prints the report', () => {
  const report = run('sample.json', '--gate')
  assert.equal(report.status, 1)
  assert.ok(JSON.parse(report.stdout).some(item => item.severity === 'high'))
})

test('invalid JSON is an input error, distinct from a blocked gate', () => {
  const report = run('README.md', '--gate')
  assert.equal(report.status, 2)
  assert.equal(report.stdout, '')
  assert.ok(report.stderr.length > 0)
})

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

import {readFileSync} from 'node:fs'
import {analyze} from './analyze.mjs'

try {
  const [file,flag] = process.argv.slice(2)
  if (!file || (flag && flag !== '--gate') || process.argv.length > 4)
    throw Error('Usage: node cli.mjs input.json [--gate]')
  const data = JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
  const findings = analyze(data)
  console.log(JSON.stringify(findings,null,2))
  if (flag && findings.some(f=>['high','critical'].includes(f.severity))) process.exitCode = 1
} catch (err) {
  console.error(err.message)
  process.exitCode = 2
}

# Sign-in Triage

[![Check](https://github.com/Aatukuru-Jyothirdhar/signin-triage/actions/workflows/check.yml/badge.svg)](https://github.com/Aatukuru-Jyothirdhar/signin-triage/actions/workflows/check.yml)

Correlate authentication failures and subsequent logins in an offline SOC investigation. The analyzer orders events and tracks a separate sliding window per source IP.

## Try it
Use Node.js 22+ from this directory. No package install required.

```sh
node cli.mjs sample.json
node --test test.mjs
node cli.mjs sample.json --gate
```

The sample is synthetic. The gate exits 1 for high or critical findings. Normal reports exit 0. Input errors exit 2. GitHub Actions runs the tests and verifies the sample triggers the gate.

## Investigate the demo

| Seconds from start | Signal | Evidence |
| --- | --- | --- |
| 20 | Possible spray | One source failed against ada, kai and lee |
| 30 | High priority | kai signed in from that source |
| 50 | Repeated failure | ada reached three failures |

Check whether kai recognizes the session and compare device and MFA records. Shared gateways can group unrelated people. An alert alone cannot establish compromise.

## Data contract and tradeoffs

Supply a JSON array like sample.json. Use Unix seconds, normalized IP strings, case-sensitive user IDs and fail or success. Equal timestamps retain file order. Keep real logs and reports out of Git.

The default inclusive window spans 300 seconds. Three failures against one user or three distinct failed users trigger threshold alerts on crossing. A success for a targeted user during either burst is high priority. Success does not clear evidence. Import analyze(events, seconds, threshold) to tune both parameters.

Sorting costs O(n log n). Queue cursors and account counts avoid scanning prior events on each update. The batch stays in memory. Distributed attempts across IPs are outside coverage.

## Reproduce the investigation

Compare the six events in [sample.json](sample.json) with the [expected alerts](expected.json). The first alert covers three accounts, but only one has a subsequent successful login. Its `attempts` value of 1 counts failures for that user, so account-level thresholding alone would miss the sequence.

Try a shorter window with the library API. At 15 seconds the first three failures no longer overlap, so the same data yields no alerts.

```sh
node --input-type=module -e "import { analyze } from './analyze.mjs'; import data from './sample.json' with { type: 'json' }; console.log(analyze(data, 15, 3))"
```

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const input = process.argv[2]
if (!input) throw Error('用法：npm run catalog -- <已下载的目录 HTML 路径>')
const match = readFileSync(input, 'utf8').match(/const payload = (\{.*\});/)
if (!match) throw Error('找不到目录数据，请核对页面结构')
const { generatedAt, chainSummaries, counts } = JSON.parse(match[1])
const chains = chainSummaries.map(({ chain: id, chainType: alias, status }) => ({ id, alias, status }))
if (
  !chains.length ||
  chains.length !== new Set(chains.map((c) => c.id)).size ||
  chains.some(
    ({ id, alias, status }) => !id || !alias || !['confirmed', 'suspended'].includes(status),
  ) ||
  chains.length !== counts.confirmedChains + counts.suspendedOnlyChains ||
  chains.filter((c) => c.status === 'confirmed').length !== counts.confirmedChains
)
  throw Error('链标识或状态不一致')
writeFileSync(
  fileURLToPath(new URL('../src/directory.json', import.meta.url)),
  JSON.stringify({ generatedAt, chains }, null, 2) + '\n',
)
console.log(generatedAt, chains.length, chains.filter((c) => c.status === 'confirmed').length)

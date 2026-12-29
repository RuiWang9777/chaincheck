import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chains, directoryLink, snapshot } from '../src/rules'
import { evaluate } from '../src/crypto'
import { vectors, limits } from '../tests/vectors'
import { K } from '../tests/keys'

const start = { key: '公钥', address: '地址', limited: '需链上记录' }
const count = (dir: keyof typeof start) => chains.filter((c) => c.direction === dir).length
const reference = (url: string, name: string) => '[' + name + '](' + url + ')'
const text = [
  '# ChainCheck 逐链验证记录',
  '',
  '目录取自 ' +
    reference(directoryLink, '链列表') +
    '，快照日期 ' +
    snapshot +
    '。共 ' +
    chains.length +
    ' 条，含 ' +
    chains.filter((c) => c.status === 'suspended').length +
    ' 条当时暂停充值的网络。充值状态只用于标识快照范围。',
  '',
  '默认先填公钥的网络有 ' +
    count('key') +
    ' 条，先填地址的有 ' +
    count('address') +
    ' 条，需要链上记录的有 ' +
    count('limited') +
    ' 条。地址类型有差异时，以规则页和输入后的具体提示为准。',
  '',
  '通过 npm run report 执行全量回归并重新生成此表。每项“通过”均检查了至少一种受支持的账户或地址类型，包括单项计算、双输入待核验、正确配对、有效但不对应的公钥，以及格式错误的公钥和地址。参数型规则在测试中提供所需参数。标为“仅限制提示”的网络只验证不会给出错误的匹配结论。',
  '',
  '这些是公开或合成样例。相同协议的网络可共享向量，能够验证编码和所选算法，不能据此确认 Bybit 的生产网络映射、实际钱包归属、当前签名权限或全部地址类型。KON 对应 KONET 主网的映射由业务方确认。',
  '',
  '## 按网络代码查询',
  '',
  '| 代码 | 网络 | 默认先填 | 对照或限制 | 检查结果 | 依据 |',
  '| --- | --- | --- | --- | --- | --- |',
]
assert.equal(chains.length, vectors.size + Object.keys(limits).length)
for (const c of chains) {
  const v = vectors.get(c.id)
  if (v) {
    const first = c.direction === 'address' ? { ...v, key: '' } : { ...v, address: '' }
    assert.equal(evaluate(c, first).state, 'calculated', c.id)
    assert.equal(evaluate(c, v).state, 'ready', c.id)
    assert.equal(evaluate(c, v, true).state, 'match', c.id)
    assert.equal(evaluate(c, { ...v, key: v.wrong }, true).state, 'mismatch', c.id)
    assert.equal(evaluate(c, { ...v, key: '!!!' }, true).state, 'invalid', c.id)
    assert.equal(
      evaluate(c, { ...v, address: c.id === 'KDA' ? 'k:!' : '!!' }, true).state,
      'invalid',
      c.id,
    )
  } else {
    assert.ok(limits[c.id])
    const result = evaluate(c, { address: limits[c.id], key: K }, true)
    assert.equal(result.state, 'limited')
    assert.equal(result.rows.length, 0)
  }
  const refs = [reference(c.url, '协议')]
  if (c.ref && c.ref !== c.url) refs.push(reference(c.ref, '网络'))
  text.push(
    '| ' +
      [
        c.id,
        c.name,
        start[c.direction],
        v ? v.by : c.note,
        v ? '通过' : '仅限制提示',
        refs.join(' · '),
      ].join(' | ') +
      ' |',
  )
}
writeFileSync(new URL('../VERIFICATION.md', import.meta.url), text.join('\n') + '\n')
console.log(
  '逐链结果已写入 VERIFICATION.md，核验 ' +
    vectors.size +
    ' 条，限制提示 ' +
    Object.keys(limits).length +
    ' 条。',
)

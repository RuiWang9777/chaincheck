import test from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chains, searchChains } from '../src/rules'
import directory from '../src/directory.json'
import { evaluate } from '../src/crypto'
import { vectors, limits } from './vectors'
import { K } from './keys'

test('目录、选链、计算说明与独立测试向量一致', () => {
  const ids = directory.chains.map((c) => c.id)
  assert.equal(ids.length, 143)
  assert.equal(new Set(ids).size, 143)
  assert.equal(directory.chains.filter((c) => c.status === 'suspended').length, 46)
  assert.deepEqual(
    chains.map((c) => c.id),
    ids,
  )
  assert.deepEqual([...vectors.keys(), ...Object.keys(limits)].sort(), [...ids].sort())
  assert.equal(
    searchChains('ERC20').some((c) => c.id === 'ETH'),
    true,
  )
  assert.equal(
    searchChains('MATIC.E').some((c) => c.id === 'MATIC'),
    true,
  )
})
test('核验页和规则页的每个网络都有本地图标及来源', () => {
  const folder = new URL('../src/icons/', import.meta.url)
  const sources = readFileSync(new URL('../ICON-SOURCES.md', import.meta.url), 'utf8')
  const icons = readdirSync(folder).filter((file) => file.endsWith('.webp'))
  assert.deepEqual(icons.sort(), chains.map((c) => c.id + '.webp').sort())
  for (const { id } of chains) {
    const data = readFileSync(new URL(id + '.webp', folder))
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', id)
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', id)
    assert.equal(data.readUInt32LE(4) + 8, data.length, id)
    assert.ok(sources.includes('| ' + id + ' | '), id)
  }
})
test('网络搜索支持中英文、别名、精确代码优先和无结果', () => {
  assert.equal(searchChains('  eth ')[0].id, 'ETH')
  assert.equal(searchChains('以太坊')[0].id, 'ETH')
  assert.equal(searchChains('trc20')[0].id, 'TRX')
  assert.deepEqual(
    searchChains('Arbitrum').map((c) => c.id),
    ['ARBI', 'ARBINOVA'],
  )
  assert.deepEqual(searchChains('no_such_network'), [])
})
for (const c of chains) {
  test(c.id + ' · ' + (vectors.get(c.id)?.by ?? '检查权限边界'), () => {
    assert.ok(c.method && c.format && c.address && c.url.startsWith('https://'))
    assert.doesNotMatch([c.address, c.format, c.method, c.note].join(' '), /EOA/i)
    assert.equal(searchChains(c.id)[0]?.id, c.id)
    const v = vectors.get(c.id)
    if (!v) {
      assert.ok(limits[c.id])
      assert.equal(c.direction, 'limited')
      const result = evaluate(c, { key: K, address: limits[c.id] }, true)
      assert.equal(result.state, 'limited')
      assert.equal(result.rows.length, 0)
      return
    }
    const first =
      c.direction === 'address' ? { address: v.address, key: '' } : { address: '', key: v.key }
    const partial = evaluate(c, { ...first, params: v.params })
    assert.equal(partial.state, 'calculated', partial.message)
    assert.doesNotMatch(partial.rows.map((row) => row.label).join(' '), /EOA/i)
    assert.ok(partial.rows.length > 0 && partial.rows.every((x) => !x.match))
    const ready = evaluate(c, v)
    assert.equal(ready.state, 'ready')
    assert.ok(ready.rows.every((row) => !row.match))
    const good = evaluate(c, v, true)
    assert.equal(good.state, 'match', good.message)
    assert.ok(good.rows.some((x) => x.match))
    const bad = evaluate(c, { ...v, key: v.wrong }, true)
    assert.equal(bad.state, 'mismatch', bad.message)
    assert.ok(bad.rows.every((x) => !x.match))
    assert.equal(evaluate(c, { ...v, key: '!!!' }, true).state, 'invalid')
    assert.equal(evaluate(c, { ...v, address: c.id === 'KDA' ? 'k:!' : '!!' }, true).state, 'invalid')
    assert.equal(
      evaluate(c, { ...v, key: '' }, true).rows.some((x) => x.match),
      false,
    )
  })
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { network, searchChains } from '../src/rules'
import { evaluate } from '../src/crypto'
import { K, J, E, F, raw } from './keys'
import * as BTC from 'bitcoinjs-lib'
import { getBytes, encodeBase58 } from 'ethers'
import { encodeAddress } from '@polkadot/util-crypto'
import * as ton from '@ton/ton'
import { toBech32 } from '@cosmjs/encoding'
import { createHash } from 'node:crypto'
import { bls12_381 } from '@noble/curves/bls12-381.js'
import { deriveAddress } from 'ripple-keypairs'
import * as CSL from '@emurgo/cardano-serialization-lib-nodejs'
const run = (id: string, key: string, address = '', params: Record<string, string> = {}) =>
  evaluate(network(id), { key, address, params }, true)
const eth = '0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf'
test('EOA · 校验大小写、坏点、截断和字节表示', () => {
  assert.equal(run('ETH', K, eth.replace('E', 'e')).state, 'invalid')
  assert.equal(run('ETH', '0x' + K, eth.toLowerCase()).state, 'match')
  assert.equal(run('ETH', K.slice(2), eth).state, 'invalid')
  assert.equal(run('ETH', '02' + 'ff'.repeat(32), eth).state, 'invalid')
  assert.equal(run('ETH', '', '').state, 'idle')
  assert.equal(run('ETH', '', eth).state, 'need')
  assert.equal(run('ETH', K, '0x123').state, 'invalid')
  assert.equal(run('ETH', ' ' + K + ' ', eth + ' ').state, 'match')
})
test('KON · 搜索 KONET 主网后可直接计算和核验，无需额外参数', () => {
  const c = network('KON')
  assert.equal(searchChains('konet')[0], c)
  assert.equal(c.name, 'KONET 主网')
  assert.equal(c.direction, 'key')
  const computed = evaluate(c, { key: K, address: '' })
  assert.equal(computed.state, 'calculated')
  assert.deepEqual(computed.fields, [])
  assert.deepEqual(computed.rows, run('ETH', K).rows)
  assert.equal(run('KON', '', eth).field, 'key')
  assert.equal(run('KON', K, eth).state, 'match')
  assert.equal(run('KON', J, eth).state, 'mismatch')
})
test('Bitcoin · 主网、公钥两种串行格式、隔离见证和 Taproot', () => {
  const rows = run('BTC', K).rows
  const pubkey = raw(K)
  const witness = BTC.payments.p2wpkh({ pubkey })
  const samples = [
    '1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH',
    '1EHNa6Q4Jz2uvNExL497mE43ikXhwF6kZm',
    witness.address!,
    BTC.payments.p2sh({ redeem: witness }).address!,
  ]
  assert.ok(rows.some((x) => x.label.includes('BIP-86')))
  assert.equal(rows.length, 6)
  for (const a of samples) assert.equal(run('BTC', K, a).state, 'match')
  assert.equal(run('BTC', K, witness.address!.toUpperCase()).state, 'match')
  assert.equal(run('BTC', K, witness.address!.slice(0, -2) + 'xx').state, 'invalid')
  assert.equal(
    run('BTC', K, BTC.payments.p2pkh({ pubkey, network: BTC.networks.testnet }).address!).state,
    'invalid',
  )
  const target = BTC.payments.p2sh({ redeem: BTC.payments.p2wpkh({ pubkey: raw(J) }) }).address!
  assert.equal(run('BTC', K, target).state, 'need')
  assert.equal(run('BTC', K, target, { scriptType: 'nested' }).state, 'mismatch')
})
test('Bitcoin · BIP-86 独立向量，区分内部公钥和输出公钥', () => {
  const x = 'cc8a4bc64d897bddc5fbc2f670f7a8ba0b386779106cf1223c6fc5d7cd6fc115'
  const y = 'a60869f0dbcf1dc659c9cecbaf8050135ea9e8cdc487053f1dc6880949dc684c'
  const addr = BTC.address.toBech32(raw(y), 1, 'bc')
  const a = run('BTC', x, addr),
    b = run('BTC', y, addr)
  assert.equal(a.state, 'match')
  assert.match(a.rows.find((r) => r.match)!.label, /内部/)
  assert.equal(b.state, 'match')
  assert.match(b.rows.find((r) => r.match)!.label, /输出/)
  assert.equal(run('BTC', K, addr).state, 'need')
  assert.equal(run('BTC', K, addr, { tap: 'internal' }).state, 'mismatch')
})
test('Bitcoin · 赎回脚本、见证脚本与签名成员必须分别匹配', () => {
  const redeem = BTC.payments.p2ms({ m: 2, pubkeys: [raw(K), raw(J)] })
  const third = '0379be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'
  const sh = BTC.payments.p2sh({ redeem }).address!,
    ws = BTC.payments.p2wsh({ redeem })
  for (const [a, scriptType] of [
    [sh, 'multi'],
    [ws.address!, 'multi'],
    [BTC.payments.p2sh({ redeem: ws }).address!, 'wrapped'],
  ]) {
    const script = Buffer.from(redeem.output!).toString('hex')
    assert.equal(run('BTC', K, a, { scriptType }).state, 'need')
    assert.equal(run('BTC', K, a, { scriptType, script }).state, 'match')
    assert.equal(run('BTC', third, a, { scriptType, script }).state, 'mismatch')
    assert.equal(run('BTC', K, a, { scriptType, script: '!' }).state, 'invalid')
    const flipped = Buffer.from(BTC.payments.p2ms({ m: 2, pubkeys: [raw(J), raw(K)] }).output!).toString(
      'hex',
    )
    assert.equal(run('BTC', K, a, { scriptType, script: flipped }).state, 'mismatch')
  }
})
test('SS58 · 正确的校验码不能跨网络使用', () => {
  for (const id of [2135, 1110]) {
    const addr = encodeAddress(raw(E), id)
    assert.equal(run('ENJIN', E, addr).state, 'match')
    assert.equal(run('DOTAH', E, addr).state, 'invalid')
  }
  assert.equal(run('DOTAH', E, encodeAddress(raw(E), 2)).state, 'invalid')
})
test('Solana · 拒绝程序地址和低阶公钥，保持地址优先', () => {
  assert.equal(run('SOL', E).state, 'need')
  assert.equal(run('SOL', E, '11111111111111111111111111111111').state, 'limited')
  const a = encodeBase58(raw(E))
  assert.equal(run('SOL', raw(E).toString('base64'), a).state, 'match')
  assert.equal(run('SOL', a, a).state, 'match')
})
test('链上分配和历史授权 · 不得误报错配', () => {
  for (const [id, a] of [
    ['FLOW', '0x1654653399040a61'],
    ['NEAR', 'alice.near'],
    ['KDA', 'alice'],
    ['WAXP', 'test.wam'],
    ['EOS', 'example'],
    ['HBAR', '0.0.2002'],
    ['FIL', 'f01234'],
  ])
    assert.equal(run(id, K, a).state, 'limited')
})
test('需要额外数据的场景不能给出匹配结论', () => {
  assert.equal(
    run('STARKNET', '0x1ef15c18599971b7beced415a40f0c7deacfd9b0d1819e03d723d8bc943cfca').state,
    'need',
  )
  const target = ton.WalletContractV4.create({ publicKey: raw(F), workchain: 0 }).address.toString()
  assert.equal(run('TON', E, target).state, 'need')
  assert.equal(run('TON', E, target, { ver: 'other' }).state, 'limited')
})
test('TON · SDK 中的九个版本及自定义 ID', () => {
  const options = { publicKey: raw(E), workchain: 0 }
  for (const T of [
    ton.WalletContractV1R1,
    ton.WalletContractV1R2,
    ton.WalletContractV1R3,
    ton.WalletContractV2R1,
    ton.WalletContractV2R2,
    ton.WalletContractV3R1,
    ton.WalletContractV3R2,
    ton.WalletContractV4,
    ton.WalletContractV5R1,
  ]) {
    const { address } = T.create(options)
    for (const a of [address.toString(), address.toString({ bounceable: false }), address.toRawString()])
      assert.equal(run('TON', E, a).state, 'match')
  }
  const a = ton.WalletContractV4.create({ ...options, walletId: 123 }).address.toString()
  assert.equal(run('TON', E, a, { ver: 'V4R2', wallet: 'custom', walletId: '123' }).state, 'match')
  assert.equal(run('TON', E, a, { ver: 'V4R2', wallet: 'default' }).state, 'mismatch')
})
test('Venom · 官方样例两套初始化模板（@ton/core 对照值）', () => {
  assert.equal(
    run('VENOM', E, '0:fad9e9a4a24a191e467bb86c4f50c27812c0f64487d3938a122c83155a2429b8').state,
    'match',
  )
  assert.equal(run('VENOM', E).rows.length, 2)
})
test('Cardano · 单独比较支付凭据，不误认质押凭据', () => {
  const cred = (hex: string) => CSL.Credential.from_keyhash(CSL.PublicKey.from_bytes(raw(hex)).hash())
  const a = CSL.BaseAddress.new(1, cred(E), cred(F)).to_address().to_bech32()
  assert.equal(run('ADA', E, a).state, 'match')
  assert.equal(run('ADA', F, a).state, 'mismatch')
})
test('Cosmos · 账户算法和网络前缀', () => {
  const h = createHash('ripemd160')
    .update(createHash('sha256').update(raw(K)).digest())
    .digest()
  for (const [id, hrp] of [
    ['INIT', 'init'],
    ['MANTRA', 'mantra'],
  ]) {
    assert.equal(run(id, K, toBech32(hrp, getBytes(eth))).state, 'match')
    assert.equal(run(id, K, toBech32(hrp, h)).state, 'match')
  }
  assert.equal(run('ATOM', K, toBech32('kava', h)).state, 'invalid')
  const nil = toBech32('nillion', createHash('sha256').update(raw(E)).digest().subarray(0, 20))
  assert.equal(run('NILLION', E, nil).state, 'match')
  assert.equal(run('NILLION', encodeBase58(raw(E)), nil).state, 'match')
})
test('Ed25519 对照 · XRP 扩展公钥、Casper 标记和 Filecoin BLS', () => {
  const key = 'ED' + E.toUpperCase()
  assert.equal(run('XRP', key, deriveAddress(key)).state, 'match')
  assert.equal(run('CSPR', '01' + E, '01' + E).state, 'match')
  assert.equal(run('CSPR', '', '01' + E).rows[0].value, E)
  const pk = bls12_381.G1.Point.BASE.toHex()
  const addr = run('FIL', pk).rows[0].value
  assert.equal(run('FIL', '', addr).rows[0].value, pk)
  assert.equal(run('FIL', pk, addr).state, 'match')
})
test('未点击验证前不显示脚本匹配结论，错误脚本隐藏候选行', () => {
  const redeem = BTC.payments.p2ms({ m: 2, pubkeys: [raw(K), raw(J)] })
  const sh = BTC.payments.p2sh({ redeem }).address!
  const params = { scriptType: 'multi', script: Buffer.from(redeem.output!).toString('hex') }
  const ready = evaluate(network('BTC'), { address: sh, key: K, params })
  assert.equal(ready.state, 'ready')
  assert.equal(ready.note, '')
  assert.ok(ready.rows.every((r) => !r.match))
  const verified = run('BTC', K, sh, params)
  assert.equal(verified.state, 'match')
  assert.match(verified.note!, /签名公钥列表/)
  const invalid = run('BTC', K, sh, { scriptType: 'multi', script: 'ab'.repeat(521) })
  assert.equal(invalid.state, 'invalid')
  assert.equal(invalid.rows.length, 0)
})
test('EVM 网络不从地址猜公钥，规则缺失时显式报错', () => {
  const ethChain = network('ETH')
  assert.equal(evaluate(ethChain, { address: eth, key: '' }).rows.length, 0)
  assert.throws(() => network('MISSING'), /请选择网络/)
})

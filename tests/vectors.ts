// Reference implementations below deliberately do not import the application or its registry.
import { createHash, ECDH } from 'node:crypto'
import { initWasm } from '@trustwallet/wallet-core'
import { computeAddress, encodeBase58, keccak256, getBytes } from 'ethers'
import { toBech32 } from '@cosmjs/encoding'
import { encodeAddress } from '@polkadot/util-crypto'
import { getAddressFromPublicKey } from '@stacks/transactions'
import { StrKey } from '@stellar/stellar-base'
import { deriveAddress } from 'ripple-keypairs'
import { encodeAddress as algoAddress } from 'algosdk'
import { address as wavesAddress } from '@waves/ts-lib-crypto'
import * as cardano from '@emurgo/cardano-serialization-lib-nodejs'
import { WalletContractV4 } from '@ton/ton'
import { hash } from 'starknet'
import { base32nopad } from '@scure/base'
import Client from 'mina-signer'
import { K, J, R, E, F, raw } from './keys'
export type Vector = {
  address: string
  key: string
  wrong: string
  by: string
  params?: Record<string, string>
}
const vectors = new Map<string, Vector>()
const add = (
  ids: string,
  key: string,
  wrong: string,
  address: string,
  by: string,
  params?: Record<string, string>,
) => {
  for (const id of ids.split(' ')) {
    if (vectors.has(id)) throw Error('重复向量 ' + id)
    vectors.set(id, { key, wrong, address, by, params })
  }
}
const dig = (name: string, ...data: Uint8Array[]) =>
  createHash(name).update(Buffer.concat(data)).digest()
const sha = (...d: Uint8Array[]) => dig('sha256', ...d)
const concat = Buffer.concat
const uncompressed =
  '04' + K.slice(2) + '483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8'
const eth = computeAddress('0x' + K)
const ethBytes = raw(eth.slice(2))
const cosmos = dig('ripemd160', sha(raw(K)))
const bech = (prefix: string, eth = false) => toBech32(prefix, new Uint8Array(eth ? ethBytes : cosmos))
add(
  'ARBI ARBINOVA ARC BASE BERA BLAST BOUNCEBIT BSC CAMP CAVAX CELO CHILIZ CMP CODEX CORE CORN DYMEVM ETC ETH ETHF ETHW FITFI FLR FRAXTAL HUMANITY HYPEREVM IMMUTABLE KAVAEVM KLAY KON KROMA LINEA LUK MANTA MANTLE MATIC MEGAETH MERLIN MODE MONAD OAS OMEGA OP PLASMA PLUME ROBINHOOD SCROLL SEIEVM SOMNIA SONIC STABLE STORY TAIKO TENET THETA VALUECHAIN VANA VECHAIN VIC WEMIX XAI ZEROGRAVITY ZETAEVM ZILEVM ZIRCUIT ZKFAIR ZKSYNC ZKV2',
  K,
  J,
  eth,
  'ethers · EOA',
)
add('HBAR', K, J, eth, 'ethers · EVM 别名')
add('XDC', K, J, 'xdc' + eth.slice(2), 'ethers · xdc 格式')
add('ONE', K, J, bech('one', true), 'ethers + CosmJS')
for (const [id, p] of Object.entries({
  ATOM: 'cosmos',
  AXL: 'axelar',
  BBN: 'bbn',
  CELESTIA: 'celestia',
  DYDX: 'dydx',
  KAVA: 'kava',
  LUNA: 'terra',
  LUNANEW: 'terra',
  NIBI: 'nibi',
  RUNE: 'thor',
  SCRT: 'secret',
  XION: 'xion',
  ZIG: 'zig',
  POKT: 'pokt',
  MILK: 'milk',
  NILLION: 'nillion',
})) {
  add(id, K, J, bech(p), 'Node HASH160 + CosmJS · ' + p)
}
for (const [id, p] of Object.entries({
  INJ: 'inj',
  DYM: 'dym',
  ZETA: 'zeta',
  INIT: 'init',
  MANTRA: 'mantra',
})) {
  add(id, K, J, bech(p, true), 'ethers + CosmJS · ' + p)
}
add('XAVAX', K, J, 'X-' + bech('avax'), 'Node HASH160 + CosmJS · X-avax')
for (const [id, p] of Object.entries({ KSMAH: 2, DOTAH: 0, ENJIN: 2135, AVAIL: 42 })) {
  add(id, E, F, encodeAddress(raw(E), p), 'Polkadot.js · SS58 ' + p)
}
add('SOL FOGO ECLIPSE', E, F, encodeBase58(raw(E)), 'ethers · Base58 原始公钥')
add('EGLD', E, F, toBech32('erd', raw(E)), 'CosmJS · erd')
add('XLM', E, F, StrKey.encodeEd25519PublicKey(raw(E)), 'Stellar SDK · StrKey')
add('ALGO', E, F, algoAddress(new Uint8Array(raw(E))), 'Algorand SDK')
add('NEAR', E, F, E, '原生隐式账户 · RFC 8032')
add('KDA', E, F, 'k:' + E, 'k: 账户 · RFC 8032')
add('XRP', K, J, deriveAddress(K.toUpperCase()), 'ripple-keypairs')
add('STX', K, J, getAddressFromPublicKey(K), 'Stacks SDK')
add('WAVES', E, F, wavesAddress({ publicKey: encodeBase58(raw(E)) }, 'W'), 'Waves SDK')
add(
  'TON',
  E,
  F,
  WalletContractV4.create({ publicKey: raw(E), workchain: 0 }).address.toString(),
  'TON SDK · V4R2',
  { ver: 'V4R2', wallet: 'default' },
)
const addressADA = cardano.EnterpriseAddress.new(
  1,
  cardano.Credential.from_keyhash(cardano.PublicKey.from_bytes(raw(E)).hash()),
)
  .to_address()
  .to_bech32()
add('ADA', E, F, addressADA, 'Cardano Serialization Lib · Enterprise')
add(
  'ICX HVH',
  K,
  J,
  'hx' +
    dig('sha3-256', raw(uncompressed.slice(2)))
      .subarray(-20)
      .toString('hex'),
  'Node SHA3-256 · hx',
)
add(
  'MOVE APTOS SUPRA',
  E,
  F,
  '0x' + dig('sha3-256', raw(E + '00')).toString('hex'),
  'Node SHA3-256 · Ed25519',
)
add('CSPR', E, F, '01' + E, 'Casper 01 · RFC 8032')
add(
  'KAS',
  '5fff3c4da18f45adcdd499e44611e9fff148ba69db3c4ea2ddd955fc46a59522',
  K,
  'kaspa:qp0l70zd5x85ttwd6jv7g3s3a8llzj96d8dncn4zmhv4tlzx5k2jyqh70xmfj',
  'rusty-kaspa · PubKey',
)
add(
  'SC',
  '0d49fba38e80a888f847cb9661fd91f97cfba1e355ddeb15de2b8dd9a4b58614',
  F,
  '3dbc6e05dfe9db593dd4796a9522b5df435e9fc45ec9b90b6f2ae5d2d18550b6bd8db06bc824',
  'Sia 官方换代指南 · V1',
)
const m = 'B62qiVGZQdBJJrxnzhvqp7LKe6jDiFcpU3cF5xHoZof5Pz9qiERjXsa'
const mx = new Client({ network: 'mainnet' }).publicKeyToRaw(m)
add('MINA', mx + '00', mx + '01', m, 'mina-signer · 压缩点')
const ark = 'c7' + 'ab'.repeat(510) + 'eb'
add(
  'AR AO',
  ark,
  ark.slice(0, -2) + 'ed',
  sha(raw(ark)).toString('base64url'),
  'Node SHA-256 · 合成 RSA 模数字节',
)
const p256 = ECDH.convertKey(R, 'prime256v1', 'hex', 'hex', 'uncompressed') as string
const root = sha(raw('0000000c3059301306072a8648ce3d020106082a8648ce3d030107034200' + p256))
add('CANTON', R, '02' + R.slice(2), 'demo::1220' + root.toString('hex'), 'Node OpenSSL · P-256 根指纹')
for (const id of ['NEM', 'XYM']) {
  const hash = (s: Uint8Array) =>
    id === 'NEM' ? Buffer.from(getBytes(keccak256(s))) : dig('sha3-256', s)
  const body = concat([raw('68'), dig('ripemd160', hash(raw(E)))])
  add(
    id,
    E,
    F,
    base32nopad.encode(concat([body, hash(body).subarray(0, id === 'NEM' ? 4 : 3)])),
    'Node RIPEMD-160 + ' + (id === 'NEM' ? 'ethers' : 'Node SHA3'),
  )
}
const x = '0x1ef15c18599971b7beced415a40f0c7deacfd9b0d1819e03d723d8bc943cfca'
add(
  'STARKNET',
  x,
  '0x759ca09377679ecd535a81e83039658bf40959283187c654c5416f439403cf5',
  hash.calculateContractAddressFromHash('0x1', '0x1234', [x], '0x0'),
  'starknet.js · 单公钥构造函数',
  { schema: 'key', classHash: '0x1234', salt: '0x1', deployer: '0x0' },
)
// @ton/core serialization of the public templates, without executing the contracts.
add(
  'VENOM',
  E,
  F,
  '0:ddcd9cc7f5d9d9cd56bedb03830e4b4f71e22b99328a44f869c94916f1c950e8',
  'Ever Wallet · StateInit（另测）',
  { wallet: '0' },
)
const wasm = await initWasm()
for (const [id, name] of Object.entries({
  BTC: 'bitcoin',
  LTC: 'litecoin',
  BCH: 'bitcoinCash',
  XEC: 'ecash',
  DGB: 'digiByte',
  DOGE: 'dogecoin',
  QTUM: 'qtum',
  RVN: 'ravencoin',
  FIL: 'filecoin',
  ICP: 'internetComputer',
  ROSE: 'oasis',
  SUI: 'sui',
  TRX: 'tron',
  XTZ: 'tezos',
} as const)) {
  const c = wasm.CoinType[name]
  const t = wasm.CoinTypeExt.publicKeyType(c)
  const sec = t === wasm.PublicKeyType.secp256k1 || t === wasm.PublicKeyType.secp256k1Extended
  const d = t === wasm.PublicKeyType.secp256k1Extended ? uncompressed : sec ? K : E
  const p = wasm.PublicKey.createWithData(new Uint8Array(raw(d)), t)
  if (!p) throw Error('Wallet Core 拒绝测试公钥 ' + id)
  const a = wasm.AnyAddress.createWithPublicKey(p, c)
  if (!a) throw Error('Wallet Core 未返回地址 ' + id)
  add(
    id,
    sec ? K : E,
    sec ? J : F,
    a.description(),
    'Trust Wallet Core · ' + name,
    id === 'ICP' ? { sub: 'default' } : undefined,
  )
  a.delete()
  p.delete()
}
export { vectors }
export const limits: Record<string, string> = {
  FLOW: '0x1654653399040a61',
  EOS: 'sampleuser11',
  WAXP: 'sample.wam',
}

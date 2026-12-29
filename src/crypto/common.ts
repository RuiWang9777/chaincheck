import { secp256k1 } from '@noble/curves/secp256k1.js'
import { p256 } from '@noble/curves/nist.js'
import { ed25519 } from '@noble/curves/ed25519.js'
import { keccak_256 } from '@noble/hashes/sha3.js'
import { blake2b } from '@noble/hashes/blake2.js'
import { ripemd160 } from '@noble/hashes/legacy.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { concatBytes, bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js'
import { base58, base64nopad, base64urlnopad, bech32, createBase58check } from '@scure/base'
import type { Chain } from '../rules'

export {
  concatBytes as cat,
  bytesToHex as hex,
  hexToBytes as unhex,
  utf8ToBytes as ascii,
  keccak_256 as keccak,
  sha256,
  ripemd160,
}
export type Bytes = Uint8Array
export const u = (...n: number[]) => Uint8Array.from(n)
export const blake = (d: Bytes, l = 32) => blake2b(d, { dkLen: l })
export const h160 = (d: Bytes) => ripemd160(sha256(d))
export const b58check = createBase58check(sha256)
export const twice = (d: Bytes) => sha256(sha256(d))
export const eq = (x: Bytes, y: Bytes) => x.length === y.length && x.every((v, i) => y[i] === v)
export const strip = (s: string) => s.replace(/^0x/i, '')
export const prefix = (p: Bytes, d: Bytes) => eq(p, d.slice(0, p.length))
export const bech = (p: string, b: Bytes) => bech32.encode(p, bech32.toWords(b), false)
export const int = (val: number) => u(val >>> 24, val >>> 16, val >>> 8, val)
export type Field = {
  id: string
  label: string
  hint: string
  options?: [string, string][]
  optional?: boolean
}
export type Row = { value: string; label: string; match: boolean }
export type State =
  'idle' | 'calculated' | 'ready' | 'need' | 'invalid' | 'error' | 'limited' | 'match' | 'mismatch'
export type Form = { address: string; key: string; params?: Record<string, string> }
export type Report = {
  state: State
  message: string
  rows: Row[]
  fields: Field[]
  field?: string
  note?: string
}
export class Issue extends Error {
  constructor(
    public state: 'invalid' | 'limited' | 'need',
    message: string,
    public field?: string,
  ) {
    super(message)
  }
}
export function invalid(message: string, field = 'key'): never {
  throw new Issue('invalid', message, field)
}
export function limit(message: string): never {
  throw new Issue('limited', message)
}
export function check(
  test: unknown,
  message = '地址格式或校验码有误，请核对所选网络。',
  field = 'address',
): asserts test {
  if (!test) invalid(message, field)
}
// Narrow boundary for codecs that throw on malformed input. Never try another network.
export function decode<T>(
  fn: () => T,
  message = '地址无法解码，请检查格式与校验码。',
  field = 'address',
): T {
  try {
    return fn()
  } catch (err) {
    if (err instanceof Issue) throw err
    return invalid(message, field)
  }
}
export function fromBech(s: string, hrp: string, len?: number) {
  const { prefix, words } = decode(() => bech32.decode(s as never, false))
  const data = decode(() => bech32.fromWords(words))
  check(prefix === hrp && (!len || data.length === len), '需要 ' + hrp + ' 前缀的有效主网地址。')
  return data
}
export function raw(s: string, field = 'key') {
  const v = strip(s)
  check(/^[0-9a-f]+$/i.test(v) && v.length % 2 === 0, '请输入完整的十六进制字节。', field)
  return hexToBytes(v)
}
export function fixed(s: string, n = 32, field = 'key') {
  check(
    new RegExp('^[0-9a-f]{' + 2 * n + '}$', 'i').test(strip(s)),
    '需要 ' + n + ' 字节的十六进制值。',
    field,
  )
  return hexToBytes(strip(s))
}
export function bytes32(s: string, field = 'key') {
  const a = s.replace(/^ed25519:/i, '')
  if (/^(0x)?[0-9a-f]{64}$/i.test(a)) return fixed(a, 32, field)
  const list: Bytes[] = []
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) {
    const v = base58.decode(a)
    if (v.length === 32) list.push(v)
  }
  if (/^[a-zA-Z0-9+/_-]{42}[AEIMQUYcgkosw048]=?$/.test(a)) {
    const v = base64urlnopad.decode(a.replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'))
    if (v && v.length === 32) list.push(v)
  }
  if (list.length > 1) invalid('公钥编码有歧义，请使用 32 字节 Hex 格式。', field)
  if (!list.length) invalid('公钥需要 32 字节，支持 Hex、Base58 或 Base64。', field)
  return list[0]
}
export function validEd(d: Bytes) {
  if (d.length !== 32 || !ed25519.utils.isValidPublicKey(d, false)) return false
  const p = ed25519.Point.fromBytes(d, false)
  return !p.isSmallOrder() && p.isTorsionFree()
}
export function ed(s: string) {
  const d = bytes32(s)
  if (!validEd(d)) invalid('不是有效的 Ed25519 公钥，请核对数据库字段。')
  return d
}
export function curve(s: string, r1 = false, field = 'key') {
  const v = strip(s)
  if (!/^(?:0[23][a-f0-9]{64}|(?:04)?[a-f0-9]{128})$/i.test(v))
    invalid('需要 33 字节压缩公钥或 64 / 65 字节未压缩公钥（Hex）。', field)
  const d = hexToBytes(v.length === 128 ? '04' + v : v)
  const p = decode(
    () => (r1 ? p256 : secp256k1).Point.fromBytes(d),
    '公钥不在所选曲线上，请核对格式。',
    field,
  )
  return { short: p.toBytes(true), long: p.toBytes(false), xy: p.toBytes(false).slice(1), input: d }
}
export function checksumEth(data: Bytes) {
  const low = bytesToHex(data)
  const h = bytesToHex(keccak_256(utf8ToBytes(low)))
  return (
    '0x' +
    low
      .split('')
      .map((ch, i) => (parseInt(h[i], 16) > 7 ? ch.toUpperCase() : ch))
      .join('')
  )
}
export function evmBytes(s: string) {
  check(/^0x[0-9a-fA-F]{40}$/.test(s), '地址应为 0x 开头的 40 位十六进制字符串。')
  const d = hexToBytes(s.slice(2))
  if (/[A-F]/.test(s) && /[a-f]/.test(s))
    check(checksumEth(d) === s, '地址大小写校验未通过，请核对原始地址。')
  return d
}
export function crc16(data: Bytes) {
  let crc = 0
  for (const x of data) {
    crc ^= x << 8
    for (let i = 0; i < 8; i++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 65535
  }
  return u(crc >> 8, crc)
}
export function crc32(d: Bytes) {
  let c = -1
  for (const x of d) {
    c ^= x
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  }
  return int(~c)
}
export function b64(s: string, field = 'key') {
  return decode(
    () => (/[-_]/.test(s) ? base64urlnopad : base64nopad).decode(s.replace(/=+$/, '')),
    'Base64 编码无效。',
    field,
  )
}
export class Run {
  a: string
  k: string
  params: Record<string, string>
  rows: Row[] = []
  fields: Field[] = []
  note = ''
  verifiedNote = ''
  constructor(
    public c: Chain,
    v: Form,
  ) {
    this.a = v.address.trim()
    this.k = v.key.trim()
    this.params = v.params ?? {}
  }
  add(label: string, value: string, same = this.a === value) {
    this.rows.push({ label, value, match: !!this.a && !!this.k && same })
  }
  get matched() {
    return this.rows.some((x) => x.match)
  }
  param(f: Field) {
    this.fields.push(f)
    const value = this.params[f.id]?.trim() ?? ''
    if (!value && !f.optional) throw new Issue('need', f.hint, f.id)
    if (value && f.options && !f.options.some((x) => x[0] === value)) invalid('请选择有效的参数。', f.id)
    return value
  }
  choose(id: string, label: string, options: [string, string][], hint: string) {
    return this.param({ id, label, options, hint })
  }
  output(state: State, message: string, field?: string): Report {
    const verified = state === 'match' || state === 'mismatch'
    const rows = state === 'limited' || state === 'invalid' ? [] : this.rows
    return {
      state,
      message,
      rows: verified ? rows : rows.map((row) => ({ ...row, match: false })),
      fields: this.fields,
      field,
      note: verified && this.verifiedNote ? this.verifiedNote : this.note,
    }
  }
}

import { base32nopad, base58 } from '@scure/base'
import { sha512_256 } from '@noble/hashes/sha2.js'
import { blake2b } from '@noble/hashes/blake2.js'
import { Field } from '@noble/curves/abstract/modular.js'
import {
  ascii,
  b58check,
  bytes32,
  cat,
  check,
  crc16,
  curve,
  decode,
  eq,
  fixed,
  fromBech,
  hex,
  limit,
  Run,
  strip,
  validEd,
  type Bytes,
} from './common'
import { cashDecode } from './bitcoin'

function ss58(addr: string, prefixes: string) {
  const buf = decode(() => base58.decode(addr))
  const size = buf[0] < 64 ? 1 : 2
  check(buf[0] < 128 && buf.length === size + 34, '需要包含 32 字节账户标识的 SS58 主网地址。')
  const code = size === 1 ? buf[0] : ((buf[0] & 63) << 2) | (buf[1] >> 6) | ((buf[1] & 63) << 8)
  check(
    (size === 1 || code >= 64) && prefixes.split(',').includes(String(code)),
    'SS58 网络标识不符，需要 ' + prefixes + '。',
  )
  const hash = blake2b(cat(ascii('SS58PRE'), buf.slice(0, -2)), { dkLen: 64 })
  check(eq(hash.slice(0, 2), buf.slice(-2)))
  return { code, data: buf.slice(size, -2) }
}
// Mina's compressed public key stores x in little-endian order and a parity bit.
const pallas = Field(0x40000000000000000000000000000000224698fc094cf91b992d30ed00000001n)
function minaKey(b: Bytes, field: string) {
  check(b.length === 33 && b[32] < 2, 'Mina 压缩公钥格式无效。', field)
  const x = BigInt('0x' + hex(b.slice(0, 32).reverse()))
  check(x < pallas.ORDER, 'Mina 公钥横坐标超出有效范围。', field)
  decode(() => pallas.sqrt(pallas.add(pallas.mul(pallas.sqr(x), x), 5n)), 'Mina 公钥点无效。', field)
  return b
}
function mina(s: string, field: string) {
  const b = decode(() => b58check.decode(s), 'Mina 公钥校验和错误。', field)
  check(
    b.length === 36 && b[0] === 203 && b[1] === 1 && b[2] === 1 && b[35] < 2,
    '需要标准 B62 公钥。',
    field,
  )
  return minaKey(b.slice(3), field)
}
function keyBytes(c: string, a: string) {
  switch (c) {
    case 'sol':
      return decode(() => base58.decode(a))
    case 'stellar': {
      if (a.startsWith('M')) limit('这是复用地址，请提供对应的 G 主账户地址。')
      const d = decode(() => base32nopad.decode(a))
      check(
        d.length === 35 && d[0] === 48 && eq(crc16(d.slice(0, -2)).reverse(), d.slice(-2)),
        'Stellar G 地址版本或校验码有误。',
      )
      return d.slice(1, 33)
    }
    case 'algo': {
      const d = decode(() => base32nopad.decode(a))
      check(
        d.length === 36 && eq(sha512_256(d.slice(0, 32)).slice(-4), d.slice(-4)),
        'Algorand 地址校验码有误。',
      )
      return d.slice(0, 32)
    }
    case 'egld':
      return fromBech(a, 'erd', 32)
    case 'near':
      if (/^[a-z0-9._-]{2,64}$/.test(a) && !/^[a-f0-9]{64}$/.test(a))
        limit('命名账户的访问密钥由链上维护，需要原生隐式地址。')
      return fixed(a, 32, 'address')
    case 'kda':
      if (!a.startsWith('k:')) limit('命名账户或其他 guard 无法直接解出签名公钥。')
      return fixed(a.slice(2), 32, 'address')
    default:
      throw Error('没有定义该公钥编码')
  }
}
export function direct(r: Run) {
  const { a, k, c } = r
  if (!a) return
  if (c.kind === 'mina') {
    const p = mina(a, 'address')
    const db = k ? (k.startsWith('B62') ? mina(k, 'key') : minaKey(fixed(k, 33), 'key')) : null
    r.add('Mina 压缩公钥 · Hex', hex(p), !!db && eq(db, p))
    return
  }
  if (c.kind === 'kas') {
    const d = cashDecode(a, 'kaspa')
    if (d[0] === 8) limit('这是 Kaspa 脚本哈希地址，不能提取单个公钥。')
    check((d[0] === 0 && d.length === 33) || (d[0] === 1 && d.length === 34))
    const x = d[0] === 0
    curve((x ? '02' : '') + hex(d.slice(1)), false, 'address')
    let match = false
    if (k) {
      const q = curve(x && strip(k).length === 64 ? '02' + strip(k) : k)
      match = eq(d.slice(1), x ? q.short.slice(1) : q.short)
    }
    r.add(x ? 'Schnorr · x-only' : 'ECDSA · 压缩公钥', hex(d.slice(1)), match)
    return
  }
  if (c.kind === 'ss58') {
    const { code, data } = ss58(a, c.prefix)
    r.note = '此值是 AccountId32。仅对直接使用公钥的普通账户有意义。'
    r.add('SS58 · ' + code + ' · AccountId32', '0x' + hex(data), !!k && eq(fixed(k), data))
    return
  }
  const p = keyBytes(c.kind, a)
  check(p.length === 32, '地址解码后长度不符，应为 32 字节。')
  if (!validEd(p))
    limit(
      c.kind === 'sol'
        ? '该地址不是有效的普通 Ed25519 公钥，可能是程序派生地址（PDA）。'
        : '该地址无法作为普通 Ed25519 密钥对公钥核验。',
    )
  const db = k
    ? c.kind === 'stellar' && k.startsWith('G') && k.length === 56
      ? keyBytes('stellar', k)
      : bytes32(k)
    : null
  if (db) check(validEd(db), '请输入有效的 Ed25519 公钥。', 'key')
  r.add('Ed25519 公钥 · Hex', hex(p), !!db && eq(p, db))
}

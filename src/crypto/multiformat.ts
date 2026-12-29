import { secp256k1 } from '@noble/curves/secp256k1.js'
import { p256 } from '@noble/curves/nist.js'
import { base32nopad } from '@scure/base'
import { sha224 } from '@noble/hashes/sha2.js'
import { bls12_381 } from '@noble/curves/bls12-381.js'
import {
  ascii,
  b58check,
  bech,
  blake,
  cat,
  check,
  crc32,
  curve,
  decode,
  ed,
  eq,
  fixed,
  fromBech,
  hex,
  invalid,
  keccak,
  limit,
  prefix,
  raw,
  Run,
  sha256,
  strip,
  u,
  unhex,
  type Bytes,
} from './common'
const isEc = (k: string) => /^(?:0[23][a-f0-9]{64}|(?:04)?[a-f0-9]{128})$/i.test(strip(k))

export function cardano(r: Run) {
  const { a, k } = r
  const input = a ? fromBech(a, 'addr') : null
  if (input) {
    const type = input[0] >> 4
    check((input[0] & 15) === 1, '请使用 Cardano 主网地址。')
    if (![0, 2, 4, 6].includes(type)) limit('此地址没有单一支付公钥凭据，不能按单签规则核验。')
    check(type === 6 ? input.length === 29 : type === 4 ? input.length >= 32 : input.length === 57)
    if (type === 4) {
      let pos = 29
      for (let i = 0; i < 3; i++) {
        check(pos < input.length && input[pos] !== 128)
        while (input[pos++] & 128) check(pos < input.length)
      }
      check(pos === input.length)
    }
  }
  if (!k) return
  const h = blake(ed(k), 28)
  const add = (l: string, b: Bytes) => r.add(l, bech('addr', b), !!input && eq(input, b))
  add('Enterprise · 支付公钥', cat(u(0x61), h))
  if (input && input.length > 29) {
    add('支付凭据 · 保留原质押信息', cat(input.slice(0, 1), h, input.slice(29)))
    r.note = '仅比较支付公钥，其他凭据从原地址读取。'
  }
}
const encode32 = (b: Bytes) => base32nopad.encode(b).toLowerCase()
export function filecoin(r: Run) {
  const { a, k } = r
  const make = (v: number, data: Bytes) => {
    const ck = blake(cat(u(v), v === 4 ? u(10) : u(), data), 4)
    return (v === 4 ? 'f410f' : 'f' + v) + encode32(cat(data, ck))
  }
  if (a) {
    if (/^f[02]/.test(a)) limit('ID 或 Actor 地址依赖链上状态，请提供 f1、f3 或 f410f 地址。')
    check(/^f(1|3|410f)[a-z2-7]+$/.test(a), '仅支持 Filecoin 主网 f1、f3 或 f410f 地址。')
    const v = Number(a[1]),
      d = decode(() => base32nopad.decode(a.slice(v === 4 ? 5 : 2).toUpperCase())).slice(0, -4)
    check(d.length === (v === 3 ? 48 : 20) && make(v, d) === a)
    if (v === 3) {
      decode(() => bls12_381.G1.Point.fromBytes(d).assertValidity(), 'BLS 公钥格式有误。')
      check(d[0] !== 192 || d.slice(1).some(Boolean))
      if (k)
        decode(
          () => bls12_381.G1.Point.fromBytes(fixed(k, 48)).assertValidity(),
          '请输入 BLS 公钥。',
          'key',
        )
      r.add('BLS · 公钥 Hex', hex(d), !!k && eq(d, fixed(k, 48)))
      return
    }
  }
  if (!k) return
  if (strip(k).length === 96) {
    const p = fixed(k, 48)
    decode(() => bls12_381.G1.Point.fromBytes(p).assertValidity(), 'BLS 公钥格式有误。', 'key')
    check(p[0] !== 192 || p.slice(1).some(Boolean), 'BLS 公钥不能为单位元。', 'key')
    r.add('BLS · f3', make(3, p))
    return
  }
  const p = curve(k)
  r.add('Secp256k1 · f1', make(1, blake(p.long, 20)))
  r.add('FEVM · f410f', make(4, keccak(p.xy).slice(-20)))
}
export function casper(r: Run) {
  const { a, k } = r
  const tagged = (s: string) => /^(01[a-f0-9]{64}|020[23][a-f0-9]{64})$/i.test(strip(s))
  function parse(s: string, tag: boolean) {
    if (tag) {
      const t = raw(s)
      return t[0] === 1 ? ed(hex(t.slice(1))) : curve(hex(t.slice(1))).short
    }
    return isEc(s) ? curve(s).short : ed(s)
  }
  if (a && tagged(a)) {
    const pk = decode(() => parse(a, true), '公钥地址格式无效。')
    r.add('地址内公钥 · Hex', hex(pk), !!k && eq(parse(k, tagged(k)), pk))
    return
  }
  if (a) check(/^(?:account-hash-)?[a-f0-9]{64}$/i.test(a), '需要 Casper 公钥地址或账户哈希。')
  if (!k) return
  const pk = parse(k, tagged(k)),
    isEd = pk.length === 32,
    scheme = isEd ? 'ed25519' : 'secp256k1'
  const h = hex(blake(cat(ascii(scheme), u(0), pk)))
  r.add('公钥地址 · ' + scheme, (isEd ? '01' : '02') + hex(pk))
  r.add('Account Hash', 'account-hash-' + h, a.toLowerCase().replace(/^account-hash-/, '') === h)
}
const tags = [u(6, 161, 159), u(6, 161, 161), u(6, 161, 164)]
const keys = [u(13, 15, 37, 217), u(3, 254, 226, 86), u(3, 178, 139, 127)]
export function curveAddresses(r: Run) {
  const { a, k, c } = r,
    tz = c.kind === 'tezos'
  let target = -1
  if (a && tz) {
    if (a.startsWith('KT')) limit('KT 合约无法使用隐式地址规则核验。')
    const v = decode(() => b58check.decode(a))
    target = tags.findIndex((x) => prefix(x, v))
    check(v.length === 23 && target >= 0, '请输入有效的 tz1、tz2 或 tz3 地址。')
  } else if (a) check(/^0x[\da-f]{64}$/i.test(a), '需要 0x 开头的 32 字节 Sui 地址。')
  if (!k) return
  const add = (type: number, d: Bytes) => {
    const addr = tz ? b58check.encode(cat(tags[type], blake(d, 20))) : '0x' + hex(blake(cat(u(type), d)))
    r.add(['Ed25519', 'secp256k1', 'P-256'][type], addr, tz ? a === addr : a.toLowerCase() === addr)
  }
  if (tz && /^(edpk|sppk|p2pk)/.test(k)) {
    const v = decode(() => b58check.decode(k), '公钥校验和无效。', 'key')
    const t = keys.findIndex((x) => prefix(x, v))
    if (t === -1) invalid('不支持该 Tezos 公钥前缀。')
    const pk = v.slice(4)
    add(t, t === 0 ? ed(hex(pk)) : curve(hex(pk), t === 2).short)
    return
  }
  if (!isEc(k)) {
    add(0, ed(k))
    return
  }
  // A compressed encoding may be valid on both curves. Calculate each candidate first.
  const d = raw(k),
    x = d.length === 64 ? cat(u(4), d) : d
  const v1 = secp256k1.utils.isValidPublicKey(x),
    v2 = p256.utils.isValidPublicKey(x)
  if (!v1 && !v2) invalid('公钥不在可用曲线上。')
  if (v1) add(1, curve(k).short)
  if (v2) add(2, curve(k, true).short)
}
const spki = {
  ed: '302a300506032b6570032100',
  k1: '3056301006072a8648ce3d020106052b8104000a034200',
  r1: '3059301306072a8648ce3d020106082a8648ce3d030107034200',
}
export function internetComputer(r: Run) {
  const { a, k } = r
  const id = /^[a-f0-9]{64}$/i.test(a)
  if (a) {
    if (id) {
      const d = fixed(a, 32, 'address')
      check(eq(crc32(d.slice(4)), d.slice(0, 4)))
    } else {
      const p = decode(() => base32nopad.decode(a.toUpperCase().replace(/-/g, '')))
      check(
        p.length === 33 && p.at(-1) === 2 && eq(p.slice(0, 4), crc32(p.slice(4))),
        '只支持自认证 Principal 或账本账户 ID。',
      )
    }
  }
  if (!k) return
  const der = isEc(k) ? cat(unhex(spki.k1), curve(k).long) : cat(unhex(spki.ed), ed(k))
  const p = cat(sha224(der), u(2))
  const principal = encode32(cat(crc32(p), p))
    .match(/.{1,5}/g)!
    .join('-')
  r.add('自认证 Principal', principal, a.replace(/-/g, '').toLowerCase() === principal.replace(/-/g, ''))
  const account = (sub: Bytes) => {
    const h = sha224(cat(u(10), ascii('account-id'), p, sub))
    return hex(cat(crc32(h), h))
  }
  const def = account(new Uint8Array(32))
  r.add('默认子账户 · Account ID', def, def === a.toLowerCase())
  if (id && !r.matched) {
    const t = r.choose(
      'sub',
      'ICP 子账户',
      [
        ['default', '默认全零'],
        ['custom', '指定子账户'],
      ],
      '请确认该账本地址的子账户类型。',
    )
    if (t === 'custom') {
      const v = account(
        fixed(
          r.param({ id: 'subaccount', label: '子账户（Hex）', hint: '请输入 32 字节子账户。' }),
          32,
          'subaccount',
        ),
      )
      r.add('指定子账户 · Account ID', v, a.toLowerCase() === v)
    }
  }
}
export function canton(r: Run) {
  const { a, k } = r
  if (a) check(/^(?:[^:]+::)?1220[a-fA-F0-9]{64}$/.test(a), '需要 Party ID 或 1220 开头的命名空间指纹。')
  if (!k) return
  const data = cat(unhex('0000000c'), unhex(spki.r1), curve(k, true).long)
  const fingerprint = '1220' + hex(sha256(data))
  r.add('P-256 · 命名空间根指纹', fingerprint, a.split('::').at(-1)?.toLowerCase() === fingerprint)
  r.note = '仅比对命名空间根公钥的指纹，不代表委托密钥或账户授权。'
}

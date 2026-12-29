import { bech32, bech32m, base58 } from '@scure/base'
import { utils, p2tr } from '@scure/btc-signer'
import {
  b58check,
  cat,
  check,
  curve,
  decode,
  eq,
  fixed,
  h160,
  hex,
  limit,
  raw,
  Run,
  sha256,
  strip,
  twice,
  u,
  type Bytes,
} from './common'

import { nets } from './networks'

const cashAlphabet = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'
const generators = [0x98f2bc8e61n, 0x79b76d99e2n, 0xf33e5fb3c4n, 0xae2eabe2a8n, 0x1e4f43e470n]
function polymod(words: number[]) {
  let c = 1n
  for (const x of words) {
    const high = Number(c >> 35n)
    c = ((c & 0x07ffffffffn) << 5n) ^ BigInt(x)
    for (let i = 0; i < 5; i++) if ((high >> i) & 1) c ^= generators[i]
  }
  return c ^ 1n
}
const prefixWords = (prefix: string) => [...Array.from(prefix, (x) => x.charCodeAt(0) & 31), 0]
export function cashEncode(prefix: string, data: Bytes) {
  const words = bech32.toWords(data)
  let sum = polymod([...prefixWords(prefix), ...words, ...Array(8).fill(0)])
  const tail: number[] = []
  for (let i = 0; i < 8; i++) {
    tail.unshift(Number(sum & 31n))
    sum >>= 5n
  }
  return (
    prefix +
    ':' +
    words
      .concat(tail)
      .map((x) => cashAlphabet[x])
      .join('')
  )
}
export function cashDecode(address: string, prefix: string) {
  check(address === address.toLowerCase() || address === address.toUpperCase())
  const parts = address.toLowerCase().split(':')
  check(
    parts.length === 2 && parts[0] === prefix && parts[1].length >= 9,
    '请检查 ' + prefix + ' 主网前缀和地址。',
  )
  const w = Array.from(parts[1], (x) => cashAlphabet.indexOf(x))
  check(!w.includes(-1) && polymod([...prefixWords(prefix), ...w]) === 0n)
  return decode(() => bech32.fromWords(w.slice(0, -8)))
}
const seg = (hrp: string, h: Bytes, v = 0) =>
  (v === 0 ? bech32 : bech32m).encode(hrp, [v, ...bech32.toWords(h)])
const legacy = (version: number, h: Bytes) => b58check.encode(cat(u(version), h))
function address(r: Run) {
  const { a, c } = r
  const [pk, sh, hrp, old] = nets[c.id]
  if (c.kind === 'cash' && (a.includes(':') || /^[qp]/i.test(a))) {
    const d = cashDecode(
      a.includes(':') ? a : (a === a.toUpperCase() ? c.prefix.toUpperCase() : c.prefix) + ':' + a,
      c.prefix,
    )
    check(d.length === 21 && (d[0] === 0 || d[0] === 8))
    return { type: d[0] ? 'sh' : 'pkh', norm: cashEncode(c.prefix, d) }
  }
  if (hrp && a.toLowerCase().startsWith(hrp + '1')) {
    const norm = a.toLowerCase(),
      v = norm[hrp.length + 1]
    const codec = v === 'q' ? bech32 : bech32m
    const { words, prefix } = decode(() => codec.decode(a as never))
    const d = decode(() => codec.fromWords(words.slice(1)))
    check(prefix === hrp && [20, 32].includes(d.length))
    if (words[0] === 0) return { type: d.length === 32 ? 'wsh' : 'wpkh', norm }
    if (words[0] === 1 && d.length === 32 && ['BTC', 'LTC'].includes(c.id)) return { type: 'tr', norm }
    return limit('该见证版本不适用本页的单签及标准多签规则。')
  }
  const raw = decode(() => b58check.decode(a))
  check(raw.length === 21 && (raw[0] === sh || raw[0] === pk || raw[0] === old))
  return { type: raw[0] === pk ? 'pkh' : 'sh', norm: a }
}
function standardMultisig(script: Bytes) {
  const m = script[0] - 80,
    n = script.at(-2)! - 80
  if (m < 1 || m > n || n > 16 || script.at(-1) !== 174)
    limit('仅支持 m-of-n CHECKMULTISIG 标准脚本，无法核验此脚本的公钥关系。')
  const keys: Bytes[] = []
  let pos = 1
  while (pos < script.length - 2) {
    const len = script[pos++]
    check(
      (len === 33 || len === 65) && pos + len <= script.length - 2,
      '脚本中的公钥长度无效。',
      'script',
    )
    keys.push(curve(hex(script.slice(pos, pos + len)), false, 'script').short)
    pos += len
  }
  check(pos === script.length - 2 && keys.length === n, '脚本内的公钥数量与声明不符。', 'script')
  return { keys, m, n }
}
export function bitcoin(r: Run) {
  const { a, k, c } = r
  const parsed = a ? address(r) : undefined
  const [pk, sh, hrp, old] = nets[c.id]
  if (!k) return
  const add = (l: string, v: string) => r.add(l, v, parsed?.norm === v)
  const tr = c.kind === 'btc' || c.id === 'LTC'
  const onlyX = tr && /^[a-f0-9]{64}$/i.test(strip(k))
  const key = curve(onlyX ? '02' + strip(k) : k)
  const comp = h160(key.short)
  if (!onlyX) {
    for (const [h, type] of [
      [comp, '压缩'],
      [h160(key.long), '未压缩'],
    ] as const) {
      if (c.kind === 'cash') add('CashAddr · ' + type, cashEncode(c.prefix, cat(u(0), h)))
      add('P2PKH · ' + type, legacy(pk, h))
    }
    if (hrp) {
      add('P2WPKH · 原生隔离见证', seg(hrp, comp))
      const wrapped = h160(cat(u(0, 20), comp))
      add('P2SH-P2WPKH · 嵌套隔离见证', legacy(sh, wrapped))
      if (old !== undefined) add('P2SH-P2WPKH · 旧前缀', legacy(old, wrapped))
    }
  }
  if (tr && hrp) {
    const x = key.short.slice(1)
    const tap = () => seg(hrp, p2tr(x, undefined, undefined).tweakedPubkey, 1)
    add('P2TR · BIP-86 内部公钥', tap())
    add('P2TR · 直接输出公钥', seg(hrp, x, 1))
    if (onlyX && parsed && parsed.type !== 'tr')
      limit('32 字节 x-only 公钥在此只用于 Taproot。其他地址请提供完整公钥。')
    if (parsed?.type === 'tr' && !r.matched) {
      const t = r.choose(
        'tap',
        'Taproot 公钥用途',
        [
          ['internal', 'BIP-86 内部公钥'],
          ['output', '输出公钥'],
          ['tree', '带脚本树的内部公钥'],
        ],
        '请确认 Taproot 公钥用途，避免混淆内部公钥和输出公钥。',
      )
      if (t === 'tree') {
        const root = fixed(
          r.param({
            id: 'merkle',
            label: '脚本树根（Hex）',
            hint: '需提供 32 字节 Taproot Merkle 根。',
          }),
          32,
          'merkle',
        )
        add('P2TR · 指定脚本树', seg(hrp, utils.taprootTweakPubkey(x, root)[0], 1))
      }
    }
  }
  if (!parsed || r.matched || !['sh', 'wsh'].includes(parsed.type)) return
  const wit = parsed.type === 'wsh'
  let kind = 'multi'
  if (!wit && hrp) {
    kind = r.choose(
      'scriptType',
      'P2SH 脚本类型',
      [
        ['nested', 'P2SH-P2WPKH 单签'],
        ['multi', 'P2SH 标准多签'],
        ['wrapped', 'P2SH-P2WSH 多签'],
      ],
      '地址无法唯一确定脚本类型，请确认核验方式。',
    )
    if (kind === 'nested') return
  }
  const scriptHex = r.param({
    id: 'script',
    label: wit || kind === 'wrapped' ? '见证脚本（Hex）' : '赎回脚本（Hex）',
    hint: '请提供完整的标准多签脚本，才能核对地址及公钥成员。',
  })
  check(
    strip(scriptHex).length <= (wit || kind === 'wrapped' ? 20000 : 1040),
    '脚本超出该地址类型的长度限制。',
    'script',
  )
  const script = raw(scriptHex, 'script')
  const { keys, m, n } = standardMultisig(script)
  const h = kind === 'wrapped' ? h160(cat(u(0, 32), sha256(script))) : h160(script)
  const result = wit
    ? seg(hrp!, sha256(script))
    : parsed.norm.includes(':')
      ? cashEncode(c.prefix, cat(u(8), h))
      : legacy(base58.decode(a)[0], h)
  const member = keys.some((s) => eq(s, key.short))
  const ok = result === parsed.norm
  r.add(m + ' / ' + n + ' 标准多签', result, ok && member)
  r.verifiedNote =
    '脚本与地址' +
    (ok ? '匹配' : '不匹配') +
    '，输入公钥' +
    (member ? '在' : '不在') +
    '签名公钥列表中。'
}

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
function c32(data: Bytes) {
  const body = cat(data, twice(cat(u(22), data)).slice(0, 4))
  let digits = BigInt('0x' + hex(body)).toString(32)
  let zeros = 0
  while (body[zeros] === 0) zeros++
  return 'SP' + '0'.repeat(zeros) + Array.from(digits, (x) => alphabet[parseInt(x, 32)]).join('')
}
export function stacks(r: Run) {
  const addr = r.a.toUpperCase()
  if (addr) {
    if (addr.startsWith('SM')) limit('这是多签地址，不能按 SP 单签规则核验。')
    check(/^SP[0-9A-HJKMNP-TV-Z]{25,40}$/.test(addr))
    let num = 0n
    for (const s of addr.slice(2)) num = (num << 5n) + BigInt(alphabet.indexOf(s))
    check(num < 1n << 192n && c32(raw(num.toString(16).padStart(48, '0')).slice(0, 20)) === addr)
  }
  if (!r.k) return
  const p = curve(r.k)
  for (const [name, d] of [
    ['压缩', p.short],
    ['未压缩', p.long],
  ] as const) {
    const v = c32(h160(d))
    r.add('C32Check · ' + name, v, addr === v)
  }
}

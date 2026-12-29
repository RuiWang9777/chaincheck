import { base32nopad, base58, base58xrp, base64urlnopad } from '@scure/base'
import { sha512_256 } from '@noble/hashes/sha2.js'
import { sha3_256 } from '@noble/hashes/sha3.js'
import {
  ascii,
  b58check,
  b64,
  bech,
  blake,
  bytes32,
  cat,
  check,
  checksumEth,
  curve,
  decode,
  ed,
  eq,
  evmBytes,
  fixed,
  fromBech,
  h160,
  hex,
  keccak,
  limit,
  raw,
  ripemd160,
  Run,
  sha256,
  strip,
  twice,
  u,
  unhex,
  type Bytes,
} from './common'
export function ether(r: Run) {
  const { a, k, c } = r
  let goal: Bytes | undefined
  if (c.kind === 'hedera' && /^\d+\.\d+\.\d+$/.test(a))
    limit('Hedera 数字账户 ID 由账本分配，不能只用公钥计算。可核验非长零 EVM 别名。')
  if (c.kind === 'hedera' && /^0x0{24}/i.test(a))
    limit('这是数字 ID 的长零表示，请提供公钥派生的 EVM 别名。')
  if (a)
    switch (c.kind) {
      case 'tron': {
        const b = /^41[0-9a-f]{40}$/i.test(strip(a))
          ? raw(a, 'address')
          : decode(() => b58check.decode(a))
        check(b.length === 21 && b[0] === 65, 'TRON 地址的前缀或长度有误。')
        goal = b.slice(1)
        break
      }
      case 'icon':
        check(/^hx[\da-f]{40}$/i.test(a), '需要 hx 开头的 20 字节普通账户地址。')
        goal = unhex(a.slice(2))
        break
      case 'cosmos':
      case 'ethermint':
      case 'dual':
        goal = fromBech(c.id === 'XAVAX' ? a.replace(/^X-/, '') : a, c.prefix, 20)
        break
      case 'one':
        goal = a.startsWith('0x') ? evmBytes(a) : fromBech(a, 'one', 20)
        break
      case 'xdc':
        goal = evmBytes(a.replace(/^xdc/i, '0x'))
        break
      default:
        goal = evmBytes(a)
    }
  if (!k) return
  const add = (name: string, data: Bytes, format: (b: Bytes) => string) =>
    r.add(name, format(data), !!goal && eq(data, goal))
  const cosmos = (name: string, bytes: Bytes) =>
    add(name, bytes, (b) => (c.id === 'XAVAX' ? 'X-' : '') + bech(c.prefix, b))
  if (c.id === 'NILLION' && ![66, 128, 130].includes(strip(k).length)) {
    cosmos('Ed25519 · SHA-256', sha256(ed(k)).slice(0, 20))
    return
  }
  const p = curve(k)
  if (c.kind === 'cosmos' || c.kind === 'dual') cosmos('SECP256K1 · HASH160', h160(p.short))
  if (c.kind === 'cosmos') return
  if (c.kind === 'icon') {
    add('ICON · SHA3-256', sha3_256(p.xy).slice(-20), (b) => 'hx' + hex(b))
    return
  }
  const hash = keccak(p.xy).slice(-20)
  switch (c.kind) {
    case 'ethermint':
    case 'dual':
      cosmos('EthSecp256k1 · Keccak-256', hash)
      break
    case 'tron':
      add('TRON · Base58Check', hash, (b) => b58check.encode(cat(u(65), b)))
      add('TRON · Hex', hash, (b) => '41' + hex(b))
      break
    case 'xdc':
      add('XDC · 热钱包地址', hash, (b) => 'xdc' + checksumEth(b).slice(2))
      break
    case 'one':
      add('Harmony · Bech32', hash, (b) => bech('one', b))
      add('Harmony · 0x 地址', hash, checksumEth)
      break
    default:
      add(c.kind === 'hedera' ? 'Hedera · EVM 别名' : '计算地址 · EIP-55', hash, checksumEth)
  }
}
export function other(r: Run) {
  const { a, k, c } = r
  switch (c.kind) {
    case 'xrp': {
      if (a) {
        if (/^[XT]/.test(a)) limit('这是带标签的 X-Address，请提供 r 开头的经典地址。')
        const b = decode(() => base58xrp.decode(a))
        check(b.length === 25 && b[0] === 0 && eq(twice(b.slice(0, -4)).slice(0, 4), b.slice(-4)))
      }
      if (!k) return
      const isEd = /^(ed)?[\da-f]{64}$/i.test(strip(k))
      const p = isEd ? cat(u(237), ed(strip(k).slice(-64))) : curve(k).short
      const body = cat(u(0), h160(p))
      r.add(
        isEd ? 'Ed25519 · 经典地址' : 'secp256k1 · 经典地址',
        base58xrp.encode(cat(body, twice(body).slice(0, 4))),
      )
      return
    }
    case 'apt': {
      if (a) check(/^0x[\da-f]{64}$/i.test(a), '需要 0x 加 64 位十六进制的初始账户地址。')
      if (k) {
        const addr = '0x' + hex(sha3_256(cat(ed(k), u(0))))
        r.add('Ed25519 · 初始地址', addr, a.toLowerCase() === addr)
      }
      return
    }
    case 'ar': {
      if (a)
        check(
          /^[A-Za-z0-9_-]{43}$/.test(a) && b64(a, 'address').length === 32,
          '需要 43 位 Base64URL 钱包地址。',
        )
      if (k) {
        const b = strip(k).length === 1024 ? fixed(k, 512) : b64(k)
        check(
          b.length === 512 && (b[0] & 128) !== 0 && (b[511] & 1) === 1,
          '请提供 RSA-4096 公钥模数 n，不要粘贴密钥文件。',
          'key',
        )
        r.add('Arweave · SHA-256', base64urlnopad.encode(sha256(b)))
      }
      return
    }
    case 'rose': {
      if (a) check(fromBech(a, 'oasis', 21)[0] === 0)
      if (k)
        r.add(
          'Oasis · Staking',
          bech(
            'oasis',
            cat(u(0), sha512_256(cat(ascii('oasis-core/address: staking'), u(0), ed(k))).slice(0, 20)),
          ),
        )
      return
    }
    case 'waves': {
      const secure = (v: Bytes) => keccak(blake(v))
      if (a) {
        const d = decode(() => base58.decode(a))
        check(
          d.length === 26 &&
            d[0] === 1 &&
            d[1] === 87 &&
            eq(d.slice(-4), secure(d.slice(0, -4)).slice(0, 4)),
        )
      }
      if (k) {
        const v = bytes32(k)
        check(
          v.some((x) => x !== 0),
          '公钥不能全为零。',
          'key',
        )
        const data = cat(u(1, 87), secure(v).slice(0, 20))
        r.add('Waves · 主网', base58.encode(cat(data, secure(data).slice(0, 4))))
      }
      return
    }
    case 'nem':
    case 'xym': {
      const symbol = c.kind === 'xym',
        hash = symbol ? sha3_256 : keccak,
        n = symbol ? 3 : 4
      const norm = a.toUpperCase().replace(/-/g, '')
      if (a) {
        const d = decode(() => base32nopad.decode(norm))
        check(d.length === 21 + n && d[0] === 104 && eq(d.slice(-n), hash(d.slice(0, -n)).slice(0, n)))
      }
      if (k) {
        const data = cat(u(104), ripemd160(hash(ed(k))))
        const address = base32nopad.encode(cat(data, hash(data).slice(0, n)))
        r.add(c.name + ' · 主网', address, norm === address)
      }
      return
    }
    case 'sc': {
      if (a) {
        const d = fixed(a, 38, 'address')
        check(eq(d.slice(-6), blake(d.slice(0, 32)).slice(0, 6)))
      }
      if (!k) return
      const key = ed(k)
      const leaf = (...d: Bytes[]) => blake(cat(u(0), ...d)),
        node = (x: Bytes, y: Bytes) => blake(cat(u(1), x, y))
      const uint64 = (n: number) => u(n, 0, 0, 0, 0, 0, 0, 0)
      const spec = new Uint8Array(16)
      spec.set(ascii('ed25519'))
      const v1 = node(node(leaf(uint64(0)), leaf(spec, uint64(32), key)), leaf(uint64(1)))
      const v2 = blake(cat(ascii('sia/address|'), u(1, 3), key))
      for (const [name, v] of [
        ['V2 · 单签', v2],
        ['V1 · 解锁条件', v1],
      ] as const) {
        const address = hex(cat(v, blake(v).slice(0, 6)))
        r.add(name, address, strip(a).toLowerCase() === address)
      }
      return
    }
    default:
      throw Error('未定义派生算法 ' + c.id)
  }
}

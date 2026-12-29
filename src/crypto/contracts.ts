import { base64urlnopad } from '@scure/base'
import { Point, computeHashOnElements } from '@scure/starknet'
import {
  Issue,
  ascii,
  b64,
  cat,
  check,
  crc16,
  decode,
  ed,
  eq,
  hex,
  int,
  limit,
  Run,
  sha256,
  strip,
  u,
  unhex,
  type Bytes,
} from './common'
import { wallets, venom } from './tvm.json'
const bits = (d: Bytes) => Array.from(d, (x) => x.toString(2).padStart(8, '0')).join('')
type Cell = { hash: string; depth: number }
// Ordinary level-zero cells only, serialized exactly as specified by TVM.
function cell(bitstr: string, refs: Cell[] = []): Cell {
  const length = bitstr.length
  const data = length % 8 ? (bitstr + '1').padEnd(Math.ceil(length / 8) * 8, '0') : bitstr
  const bytes = u(...data.match(/.{8}/g)!.map((s) => parseInt(s, 2)))
  const header = u(refs.length, Math.floor(length / 8) + Math.ceil(length / 8))
  const d = cat(
    header,
    bytes,
    ...refs.map((r) => u(r.depth >> 8, r.depth)),
    ...refs.map((r) => unhex(r.hash)),
  )
  return { hash: hex(sha256(d)), depth: refs.length ? 1 + Math.max(...refs.map((r) => r.depth)) : 0 }
}
function account(code: Cell, data: Cell) {
  return cell('00110', [code, data]).hash
}
function wallet(code: (typeof wallets)[number], pk: Bytes, wc: number, id?: number) {
  const n = code.name[1]
  const key = bits(pk),
    zero = '0'.repeat(32)
  let data = zero + key
  if (n === '5') {
    const walletId = id ?? -239 ^ (0x80000000 | ((wc & 255) << 23))
    data = '1' + zero + bits(int(walletId)) + key + '0'
  } else if (n === '3' || n === '4')
    data = zero + bits(int(id ?? 698983191 + wc)) + key + (n === '4' ? '0' : '')
  return account(code, cell(data))
}
export function tvm(r: Run) {
  const { a, k, c } = r,
    isTon = c.kind === 'ton'
  let wc = 0,
    goal = ''
  if (a) {
    const match = a.match(/^(-1|0):([a-fA-F0-9]{64})$/)
    if (match) {
      wc = Number(match[1])
      goal = match[2].toLowerCase()
    } else {
      check(isTon && a.length === 48, '需要工作链与 32 字节账户哈希，或有效的 TON 主网地址。')
      const d = b64(a, 'address')
      check(
        d.length === 36 &&
          [17, 81].includes(d[0]) &&
          [0, 255].includes(d[1]) &&
          eq(d.slice(-2), crc16(d.slice(0, -2))),
      )
      wc = d[1] === 255 ? -1 : 0
      goal = hex(d.slice(2, 34))
    }
  }
  if (!k) return
  const pk = ed(k)
  const add = (name: string, h: string) => {
    const raw = wc + ':' + h,
      body = cat(u(81, wc), unhex(h))
    r.add(name, isTon ? base64urlnopad.encode(cat(body, crc16(body))) : raw, h === goal)
  }
  if (!isTon) {
    const candidates = [
      account(venom[0], cell(bits(pk) + '0'.repeat(64))),
      account(venom[1], cell('1', [cell('1101000000' + bits(pk))])),
    ]
    candidates.forEach((v, i) => add(venom[i].name, v))
    r.note = '只核对文档示例合约的部署公钥，无法核验多签所有者集合。'
    if (a && !r.matched) {
      const variant = r.choose(
        'wallet',
        '部署模板',
        [
          ['0', 'Ever Wallet'],
          ['1', 'SetcodeMultisig'],
          ['other', '其他合约'],
        ],
        '请确认初始化模板与 Venom 文档示例相同。',
      )
      if (variant === 'other') limit('需要该合约的具体初始化规则，不能用标准模板判定。')
    }
    return
  }
  wallets.forEach((x) =>
    add(x.name + ([3, 4, 5].includes(+x.name[1]) ? ' · 标准 ID' : ''), wallet(x, pk, wc)),
  )
  r.note = '按工作链 ' + wc + ' 的标准钱包初始状态计算，UQ 与 EQ 等格式按同一账户哈希比对。'
  if (!a || r.matched) return
  const version = r.choose(
    'ver',
    '钱包版本',
    [...wallets.map((x) => [x.name, x.name] as [string, string]), ['other', '其他钱包']],
    '未命中标准钱包配置，请确认版本和钱包 ID。',
  )
  if (version === 'other') limit('此钱包需要单独的合约初始状态，不能用上述版本判定。')
  if (+version[1] >= 3) {
    const method = r.choose(
      'wallet',
      '钱包 ID',
      [
        ['default', '该版本标准 ID'],
        ['custom', '自定义钱包 ID'],
      ],
      '请选择标准或自定义的初始化参数。',
    )
    if (method === 'custom') {
      const v = r.param({
        id: 'walletId',
        label: 'Wallet ID · 32 位整数',
        hint: '请输入序列化后的 Wallet ID（十进制）。',
      })
      check(
        /^-?\d{1,10}$/.test(v) && +v >= -2147483648 && +v <= 4294967295,
        '钱包 ID 超出 32 位范围。',
        'walletId',
      )
      add(
        version + ' · 自定义 ID',
        wallet(
          wallets.find((x) => x.name === version)!,
          pk,
          wc,
          Number(v),
        ),
      )
    }
  }
}
const prime = 2n ** 251n + 17n * 2n ** 192n + 1n
function felt(s: string, field: string) {
  const x = strip(s)
  check(
    /^[0-9a-f]{1,64}$/i.test(x) && BigInt('0x' + x) < prime,
    '请输入有效的 Starknet 十六进制字段。',
    field,
  )
  return BigInt('0x' + x)
}
export function starknet(r: Run) {
  const { a, k } = r
  const bound = 2n ** 251n - 256n
  const target = a ? felt(a, 'address') : null
  check(target === null || target < bound)
  if (!k) return
  const x = felt(k, 'key')
  decode(
    () => Point.fromBytes(unhex('02' + x.toString(16).padStart(64, '0'))),
    '无效的 Stark 曲线公钥。',
    'key',
  )
  const kind = r.choose(
    'schema',
    '构造函数',
    [
      ['key', '单一公钥参数'],
      ['other', '其他结构'],
    ],
    '请确认账户构造函数是否只接收一个公钥参数。',
  )
  if (kind === 'other') limit('需确认构造参数如何绑定公钥，不能只比较部署地址。')
  const fields: [string, string][] = [
    ['classHash', '部署时的 Class Hash'],
    ['salt', '部署盐值 Salt'],
    ['deployer', '部署者地址（直接部署填 0x0）'],
  ]
  const values = fields.map(([id, label]) => r.param({ id, label, hint: '十六进制', optional: true }))
  const missing = fields.find((_, i) => !values[i])
  if (missing) throw new Issue('need', '请提供 ' + missing[1] + '。', missing[0])
  const [classHash, salt, deployer] = values.map((v, i) => felt(v, fields[i][0]))
  check(classHash > 0n, 'Class Hash 不能为零。', 'classHash')
  const tag = BigInt('0x' + hex(ascii('STARKNET_CONTRACT_ADDRESS')))
  const address =
    BigInt(computeHashOnElements([tag, deployer, salt, classHash, computeHashOnElements([x])])) % bound
  r.add('单公钥账户 · 部署地址', '0x' + address.toString(16).padStart(64, '0'), target === address)
}

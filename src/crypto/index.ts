import type { Chain } from '../rules'
import { Run, Issue, limit, check, type Form, type Report } from './common'
import { bitcoin, stacks } from './bitcoin'
import { direct } from './direct'
import { ether, other } from './addresses'
import { cardano, casper, curveAddresses, filecoin, internetComputer, canton } from './multiformat'
import { starknet, tvm } from './contracts'
export type { Form, Report, Field, State, Row } from './common'

function calculate(r: Run) {
  if (r.c.direction === 'address') return direct(r)
  switch (r.c.kind) {
    case 'btc':
    case 'utxo':
    case 'cash':
      return bitcoin(r)
    case 'stx':
      return stacks(r)
    case 'evm':
    case 'one':
    case 'tron':
    case 'icon':
    case 'xdc':
    case 'hedera':
    case 'cosmos':
    case 'dual':
    case 'ethermint':
      return ether(r)
    case 'xrp':
    case 'apt':
    case 'ar':
    case 'rose':
    case 'waves':
    case 'nem':
    case 'xym':
    case 'sc':
      return other(r)
    case 'ada':
      return cardano(r)
    case 'fil':
      return filecoin(r)
    case 'casper':
      return casper(r)
    case 'sui':
    case 'tezos':
      return curveAddresses(r)
    case 'icp':
      return internetComputer(r)
    case 'canton':
      return canton(r)
    case 'ton':
    case 'venom':
      return tvm(r)
    case 'stark':
      return starknet(r)
    case 'flow':
      if (r.a) check(/^(?:0x)?[a-f0-9]{16}$/i.test(r.a), 'Flow 原生地址应为 8 字节十六进制值。')
      return limit(r.c.note)
    case 'named':
      if (r.a)
        check(
          /^[.1-5a-z]{1,12}[.1-5a-j]?$/.test(r.a),
          '账户名只能包含小写字母、数字 1–5 和点，最多 13 位且末位受限。',
        )
      return limit(r.c.note)
    default:
      throw Error('缺少计算规则 ' + r.c.id)
  }
}
export function evaluate(c: Chain, v: Form, verify = false): Report {
  const r = new Run(c, v)
  try {
    check(r.a.length < 256, '地址过长，请核对输入。')
    check(r.k.length <= (c.kind === 'ar' ? 1100 : 180), '公钥字段过长，请只粘贴公钥。', 'key')
    if (!r.a && !r.k && c.direction !== 'limited') return r.output('idle', '')
    calculate(r)
    if (!r.a || !r.k) {
      if (r.rows.length) return r.output('calculated', '已计算，待核对')
      return r.output(
        'need',
        !r.k ? '请粘贴从数据库查询到的公钥（Pubkey）。' : '请先粘贴告警中的热钱包地址。',
        !r.k ? 'key' : 'address',
      )
    }
    if (!r.rows.length) throw Error('规则未产生可比较的结果 ' + c.id)
    if (!verify) return r.output('ready', '点击「验证」比对两项输入')
    return r.output(r.matched ? 'match' : 'mismatch', r.matched ? '匹配' : '不匹配')
  } catch (e) {
    if (e instanceof Issue) return r.output(e.state, e.message, e.field)
    throw e
  }
}

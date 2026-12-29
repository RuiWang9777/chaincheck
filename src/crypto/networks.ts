// Mainnet public-key version, script version, witness prefix, historic script version.
export const nets: Record<string, [number, number, string?, number?]> = {
  BTC: [0, 5, 'bc'],
  DOGE: [30, 22],
  DGB: [30, 63, 'dgb', 5],
  LTC: [48, 50, 'ltc', 5],
  QTUM: [58, 50, 'qc'],
  RVN: [60, 122],
  BCH: [0, 5],
  XEC: [0, 5],
}

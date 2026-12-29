// Capture the immutable code hashes from the wallet SDK and the two public Venom examples.
// No contracts are executed. This file is used only when upgrading templates.
import * as ton from '@ton/ton'
import { Cell } from '@ton/core'
import fs from 'node:fs'
const versions = {
  V5R1: 'V5R1',
  V4R2: 'V4',
  V3R2: 'V3R2',
  V3R1: 'V3R1',
  V2R2: 'V2R2',
  V2R1: 'V2R1',
  V1R3: 'V1R3',
  V1R2: 'V1R2',
  V1R1: 'V1R1',
}
const summary = (cell) => ({ depth: cell.depth(), hash: cell.hash().toString('hex') })
const wallets = Object.entries(versions).map(([name, suffix]) => {
  const wallet = ton['WalletContract' + suffix].create({ workchain: 0, publicKey: Buffer.alloc(32) })
  return { name, ...summary(wallet.init.code) }
})
const [everFile, msigFile] = process.argv.slice(2)
const venom = [
  ['Ever Wallet', everFile],
  ['SetcodeMultisig', msigFile],
].map(([name, file]) => ({ name, ...summary(Cell.fromBoc(fs.readFileSync(file))[0]) }))
fs.writeFileSync(
  new URL('../src/crypto/tvm.json', import.meta.url),
  JSON.stringify({ wallets, venom }, null, 2) + '\n',
)

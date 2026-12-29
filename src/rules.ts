import directory from './directory.json'
import { nets } from './crypto/networks'

export type Direction = 'key' | 'address' | 'limited'
const secp = 'secp256k1 · 33 字节压缩或 65 / 64 字节未压缩公钥（Hex）'
const ed = 'Ed25519 · 32 字节公钥（Hex、Base58 或 Base64）'
const eth = 'https://ethereum.org/developers/docs/accounts/'
const btc = 'https://developer.bitcoin.org/reference/transactions.html#address-conversion'
const cosmos = 'https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go'
const ss = 'https://github.com/paritytech/ss58-registry/blob/main/ss58-registry.json'
const eoa = '将公钥转成未压缩的 X、Y 坐标，计算 Keccak-256，取末 20 字节'
const hash160 = '对压缩公钥依次计算 SHA-256、RIPEMD-160'
const pub = (
  format: string,
  address: string,
  method: string,
  url: string,
  note = '',
  direction: Direction = 'key',
) => ({ format, address, method, url, note, direction })
const read = (format: string, address: string, method: string, url: string, note = '') =>
  pub(format, address, method, url, note, 'address')
const profiles = {
  evm: pub(
    secp,
    '0x + 40 位十六进制',
    eoa + '，按 EIP-55 显示地址。',
    eth,
    '仅核对由公钥直接生成的 Bybit 热钱包地址，不支持合约地址。仅凭地址无法获取公钥。',
  ),
  xdc: pub(
    secp,
    'xdc 或 0x + 40 位十六进制',
    eoa + '，加 xdc 前缀。',
    'https://docs.xdc.network/',
    '比较时接受同一地址的 0x 表示。',
  ),
  one: pub(
    secp,
    'one1… 或 0x…',
    eoa + '，使用 one 前缀的 Bech32 或 EVM 地址格式。',
    'https://docs.harmony.one/home/general/wallets/address-format',
  ),
  icon: pub(
    secp,
    'hx + 40 位十六进制',
    '对不含 04 前缀的公钥坐标计算 SHA3-256，取末 20 字节并加 hx。',
    'https://docs.icon.community/develop-on-icon-chain/accounts-and-authentication',
    '仅普通账户。',
  ),
  tron: pub(
    secp,
    'T… 或 41 开头的 21 字节 Hex',
    eoa + '，加上 41 网络字节，再做 Base58Check。',
    'https://developers.tron.network/docs/account',
  ),
  cosmos: pub(secp, 'Bech32', hash160 + '，按本链前缀进行 Bech32 编码。', cosmos),
  ethermint: pub(secp, 'Bech32', eoa + '，按本链前缀进行 Bech32 编码。', cosmos),
  dual: pub(
    secp,
    'Bech32',
    '分别用压缩公钥的 HASH160 和未压缩公钥坐标的 Keccak-256 末 20 字节，按本链前缀生成两类地址。',
    cosmos,
    '适用于同时存在两种公钥算法的网络。',
  ),
  btc: pub(
    secp + '，Taproot 也可用 32 字节 x-only',
    '1…、3…、bc1q…、bc1p…',
    'P2PKH 用 HASH160 和 Base58Check。原生及嵌套隔离见证使用压缩公钥的 HASH160。无脚本树 Taproot 对内部公钥做 BIP-341 调整，使用 Bech32m。',
    btc,
    'P2SH 或 P2WSH 多签需提供完整标准脚本。Taproot 输出公钥与内部公钥不同。',
  ),
  utxo: pub(
    secp,
    'Base58Check，部分网络支持 Bech32',
    '按序列化公钥计算 HASH160，加入主网版本字节和 Base58Check 校验码。',
    btc,
    '核对单签和标准多签。脚本地址无法单靠一个公钥判定。',
  ),
  cash: pub(
    secp,
    'CashAddr 或传统 Base58Check',
    '对序列化公钥计算 HASH160，加类型和长度，使用主网 CashAddr 前缀编码。',
    'https://bch.info/en/cashaddr-specification/',
    '脚本地址需补充完整赎回脚本。',
  ),
  stx: pub(
    secp,
    'SP…',
    '对序列化公钥计算 HASH160，以版本号 22 做 C32Check。',
    'https://docs.stacks.co/more-guides/c32check',
    '仅核验主网单签地址。',
  ),
  xrp: pub(
    'secp256k1 或 Ed25519 的 Hex 公钥（Ed25519 可带 ED 标记）',
    'r… 经典地址',
    '对压缩公钥或 ED 加公钥的字节计算 HASH160，加入版本 00，以 XRP 字母表做 Base58Check。',
    'https://xrpl.org/docs/concepts/accounts/addresses',
    '核验初始主密钥，不核验 Regular Key 或目的标签。',
  ),
  sol: read(
    ed,
    'Base58 编码的 32 字节地址',
    'Base58 解码，检查 Ed25519 公钥有效性，再与输入的公钥字节比较。',
    'https://solana.com/docs/core/accounts/account-structure',
    '仅普通密钥对，程序派生地址（PDA）不能解出签名公钥。',
  ),
  stellar: read(
    ed,
    'G 开头的 56 位地址',
    '按 StrKey Base32 解码，检查版本与 CRC16-XModem，取出 32 字节公钥。',
    'https://developers.stellar.org/docs/learn/fundamentals/stellar-data-structures/accounts',
    '仅 G 账户的主公钥，不核验授权权重及交易 Memo。',
  ),
  algo: read(
    ed,
    '58 位 Base32 地址',
    'Base32 解码，验证 SHA-512/256 末 4 字节校验码后读取 32 字节公钥。',
    'https://dev.algorand.co/concepts/accounts/overview/',
    '仅普通账户。重设授权、多签和逻辑签名的权限不在核验范围。',
  ),
  egld: read(
    ed,
    'erd1…',
    'Bech32 解码，核对 erd 前缀，提取 32 字节普通账户公钥。',
    'https://docs.multiversx.com/learn/accounts/',
  ),
  near: read(
    ed + '，可带 ed25519: 前缀',
    '64 位十六进制隐式地址',
    'NEAR 原生隐式地址直接编码 Ed25519 公钥。',
    'https://docs.near.org/protocol/account-id',
    '命名账户与访问密钥的关系由链上记录维护。',
  ),
  kda: read(
    ed,
    'k: 后跟 64 位十六进制',
    '提取 k: 后的 Ed25519 公钥，按字节比对。',
    'https://docs.kadena.io/guides/accounts/howto-create-accounts',
    '命名账户、w: 和自定义 guard 需要链上权限信息。',
  ),
  ss58: read(
    '32 字节账户公钥（Hex）',
    'SS58',
    '用 Base58 解码，检查网络标识和 BLAKE2b-512 的 SS58PRE 校验码，提取 AccountId32。',
    ss,
    '限直接以公钥作为 AccountId32 的普通 Ed25519 或 Sr25519 账户。多签、代理及 ECDSA 哈希账户不能直接读出签名公钥。',
  ),
  kas: read(
    '32 字节 x-only 或 33 字节压缩公钥（Hex）',
    'kaspa:…',
    '检查 Kaspa 前缀和校验码，按版本 0 或 1 提取 Schnorr 或 ECDSA 公钥。',
    'https://github.com/kaspanet/rusty-kaspa/blob/master/crypto/addresses/src/lib.rs',
    '脚本哈希地址不包含签名公钥。',
  ),
  mina: read(
    'Mina 压缩公钥 B62… 或 x 坐标小端序与奇偶位（33 字节 Hex）',
    'B62…',
    '校验 Base58Check、版本和压缩点编码，读取横坐标与奇偶位。',
    'https://docs.minaprotocol.com/keypair',
    '只比较账户公钥。',
  ),
  apt: pub(
    ed,
    '0x + 64 位十六进制',
    '在 Ed25519 公钥后附加方案字节 00，计算 SHA3-256 得到初始账户地址。',
    'https://aptos.dev/network/blockchain/accounts',
    '仅传统单签账户的初始地址。密钥轮换后，当前密钥可能不同。',
  ),
  sui: pub(
    'Ed25519、secp256k1 或 P-256 公钥',
    '0x + 64 位十六进制',
    '在公钥前加入方案标识 00、01 或 02，计算 BLAKE2b-256。',
    'https://docs.sui.io/develop/transactions/transaction-auth/auth-overview',
    '只核对单签地址。同一公钥编码可用于多条曲线时，分别列出候选地址。',
  ),
  ar: pub(
    'RSA-4096 公钥模数 n（Base64URL 或 512 字节 Hex）',
    '43 位 Base64URL',
    '对 RSA 公钥的模数原始字节做 SHA-256，再用无填充 Base64URL 编码。',
    'https://docs.arweave.org/developers/arweave-node-server/http-api',
    '只支持 Arweave 钱包地址，不核验 AO 进程 ID。',
  ),
  rose: pub(
    ed,
    'oasis1…',
    '对上下文 oasis-core/address: staking、版本 00 和公钥计算 SHA-512/256，取前 20 字节，加版本后做 Bech32。',
    'https://docs.oasis.io/core/consensus/services/staking/',
    '适用于共识层的普通质押账户。',
  ),
  waves: pub(
    'Curve25519 公钥（32 字节 Hex 或 Base58）',
    '主网 Base58 地址',
    '对公钥先做 BLAKE2b-256 再做 Keccak-256，取前 20 字节，加入版本、主网 W 和四字节校验码。',
    'https://docs.waves.tech/en/blockchain/binary-format/address-binary-format',
  ),
  nem: pub(
    ed,
    'N 开头的 Base32 地址',
    '用 Keccak-256 和 RIPEMD-160 哈希公钥，加主网字节 68 和 4 字节 Keccak 校验码，按 Base32 编码。',
    'https://docs.nem.io/pages/Concepts/address-components/docs.en.html',
  ),
  xym: pub(
    ed,
    'N 开头的 Base32 地址',
    '用 SHA3-256 和 RIPEMD-160 哈希公钥，加主网字节 68 和 3 字节 SHA3 校验码，按 Base32 编码。',
    'https://docs.symbol.dev/concepts/account.html',
  ),
  sc: pub(
    ed,
    '76 位十六进制',
    '分别计算 V1 单签解锁条件的 Merkle 根与 V2 公钥策略的 BLAKE2b-256 哈希，附加六字节校验码。',
    'https://github.com/SiaFoundation/core/blob/master/types/hash.go',
  ),
  tezos: pub(
    'edpk、sppk、p2pk 或原始公钥',
    'tz1、tz2、tz3',
    '对 Ed25519 或压缩曲线公钥计算 BLAKE2b-160，再加对应曲线前缀与 Base58Check。',
    'https://octez.tezos.com/docs/active/accounts.html',
    '仅隐式单签账户。',
  ),
  casper: pub(
    'Ed25519 或 secp256k1，支持 01 / 02 类型标记',
    '带标记公钥或 account-hash-…',
    '公钥地址由算法标记和公钥构成。账户哈希为算法名、零字节和公钥的 BLAKE2b-256。',
    'https://docs.casper.network/concepts/accounts-and-keys',
    '输入带类型标记的地址可以直接提取公钥。',
  ),
  ada: pub(
    'Ed25519 支付公钥（32 字节）',
    'addr1…',
    '对支付公钥计算 BLAKE2b-224。企业地址加 61 头。基础地址从输入中读取质押凭据，核对支付凭据。',
    'https://cips.cardano.org/cip/CIP-19',
    '基础地址只核验支付公钥，不能证明质押密钥归属。',
  ),
  fil: pub(
    'secp256k1 或 48 字节 BLS 公钥',
    'f1、f3 或 f410f…',
    'f1 哈希完整未压缩公钥（BLAKE2b-160），f3 直接编码 BLS 公钥，f410 对应 EVM 账户。校验码使用 BLAKE2b-4。',
    'https://spec.filecoin.io/appendix/address/',
    'f0 是链上分配的 ID，f2 为 Actor 地址。',
  ),
  icp: pub(
    'Ed25519 或 secp256k1',
    'Principal 或 64 位账户 ID',
    '对 DER 公钥计算 SHA-224，附加 02 得到自认证 Principal。账本 ID 由 account-id 域、Principal 与子账户经 SHA-224、CRC32 得出。',
    'https://docs.internetcomputer.org/concepts/ledgers/',
    '默认子账户为 32 字节零值，其他子账户需提供索引。',
  ),
  hedera: pub(
    secp,
    '0x… 或 0.0.…',
    '按以太坊地址规则核对初始公钥与 EVM 别名。数字账户 ID 由网络分配。',
    'https://docs.hedera.com/native/accounts/create',
    '数字 ID 与公钥的对应关系需要账本信息，密钥可能更新。',
  ),
  canton: pub(
    'P-256 命名空间根公钥（压缩或未压缩 Hex）',
    '名称::1220…',
    '对 0000000c 与 DER 编码的根公钥计算 SHA-256，加 1220 生成命名空间指纹。',
    'https://archived.docs.digitalasset.com/build/3.4/tutorials/app-dev/external_signing_onboarding.html#compute-the-fingerprint',
    '仅核验对应版本的命名空间根指纹。委托签名密钥无法据此核验。',
  ),
  ton: pub(
    ed,
    'UQ…、EQ… 或工作链:账户哈希',
    '按钱包版本、工作链、钱包 ID 和公钥组装初始状态，计算 StateInit 的表示哈希。',
    'https://docs.ton.org/contracts/standard/wallets/interact',
    '自动列出 V1R1–R3、V2R1–R2、V3R1–R2、V4R2 和 V5R1 的标准地址。定制 ID 需指定版本及参数。',
  ),
  venom: pub(
    ed,
    '工作链:账户哈希',
    '按 Ever Wallet 或 SetcodeMultisig 示例组装部署公钥和初始化数据，结合相应的代码单元计算 StateInit 哈希。',
    'https://docs.venom.foundation/build/development-guides/using-ever-sdk-and-devtools-to-work-with-venom/setting-up-wallet-account/',
    '需确认合约类型。其他合约可能使用不同的公钥和初始化数据。',
  ),
  stark: pub(
    'Stark 曲线公钥 x（Hex）',
    '0x 开头的合约地址',
    '由类哈希、盐值、部署者和构造参数的 Pedersen 哈希计算地址。',
    'https://docs.starknet.io/learn/protocol/accounts',
    '仅适用于以公钥为唯一构造参数的单签账户。',
  ),
  named: pub(
    '链上权限记录中的公钥',
    '账户名',
    '账户名由注册时指定。活跃权限和所有者权限可以使用不同密钥，还可能涉及多签。',
    'https://docs.vaulta.com/docs/latest/core-concepts/accounts/',
    '仅凭账户名和公钥无法在本地证明授权关系，需要链上的权限记录。',
    'limited',
  ),
  flow: pub(
    'P-256 或 secp256k1 公钥',
    '8 字节原生地址',
    '原生地址由协议分配，同一账户能关联多把公钥，不能通过公钥计算原生地址。',
    'https://developers.flow.com/build/cadence/basics/accounts',
    '仅凭这两项输入无法核验，需要对应高度的链上账户密钥列表。',
    'limited',
  ),
}
export type Kind = keyof typeof profiles
export type Chain = {
  id: string
  name: string
  alias: string
  status: string
  kind: Kind
  prefix: string
  ref?: string
} & ReturnType<typeof pub>
const entries = new Map<string, Chain>()
function define(id: string, kind: Kind, name: string, prefix = '', ref?: string, note?: string) {
  const row = directory.chains.find((c) => c.id === id)
  if (!row || entries.has(id)) throw Error('目录定义冲突 ' + id)
  const p = profiles[kind]
  entries.set(id, {
    ...row,
    kind,
    name,
    prefix,
    ref,
    ...p,
    note: note ?? p.note,
    address:
      prefix && ['cosmos', 'dual', 'ethermint'].includes(kind) ? prefix + '1… · Bech32' : p.address,
  })
}

const evm = {
  ARBI: 'Arbitrum One',
  ARBINOVA: 'Arbitrum Nova',
  ARC: 'Arc Network',
  BASE: 'Base',
  BERA: 'Berachain',
  BLAST: 'Blast',
  BOUNCEBIT: 'BounceBit',
  BSC: 'BNB Smart Chain',
  CAMP: 'Camp',
  CAVAX: 'Avalanche C-Chain',
  CELO: 'Celo',
  CHILIZ: 'Chiliz Chain',
  CMP: 'Caduceus',
  CODEX: 'Codex',
  CORE: 'Core',
  CORN: 'Corn',
  DYMEVM: 'Dymension EVM',
  ETC: 'Ethereum Classic',
  ETH: 'Ethereum',
  ETHF: 'EthereumFair',
  ETHW: 'EthereumPoW',
  FITFI: 'Step Network',
  FLR: 'Flare',
  FRAXTAL: 'Fraxtal',
  HUMANITY: 'Humanity',
  HYPEREVM: 'HyperEVM',
  IMMUTABLE: 'Immutable zkEVM',
  KAVAEVM: 'Kava EVM',
  KLAY: 'Kaia',
  KON: 'KONET 主网',
  KROMA: 'Kroma',
  LINEA: 'Linea',
  LUK: 'Luniverse',
  MANTA: 'Manta Pacific',
  MANTLE: 'Mantle',
  MATIC: 'Polygon',
  MEGAETH: 'MegaETH',
  MERLIN: 'Merlin Chain',
  MODE: 'Mode',
  MONAD: 'Monad',
  OAS: 'Oasys',
  OMEGA: 'Omega Network',
  OP: 'OP Mainnet',
  PLASMA: 'Plasma',
  PLUME: 'Plume',
  ROBINHOOD: 'Robinhood Chain',
  SCROLL: 'Scroll',
  SEIEVM: 'Sei EVM',
  SOMNIA: 'Somnia',
  SONIC: 'Sonic',
  STABLE: 'Stable',
  STORY: 'Story · Data Network',
  TAIKO: 'Taiko',
  TENET: 'Tenet',
  THETA: 'Theta',
  VALUECHAIN: 'ValueChain',
  VANA: 'Vana',
  VECHAIN: 'VeChain',
  VIC: 'Viction',
  WEMIX: 'WEMIX',
  XAI: 'Xai',
  ZEROGRAVITY: 'Zero Gravity',
  ZETAEVM: 'ZetaChain EVM',
  ZILEVM: 'Zilliqa EVM',
  ZIRCUIT: 'Zircuit',
  ZKFAIR: 'ZKFair',
  ZKSYNC: 'zkSync Lite',
  ZKV2: 'ZKsync Era',
}
const specific: Record<string, string> = {
  KON: 'https://www.konwallet.info/app/meta',
  VALUECHAIN: 'https://docs.sodex.com/for-developers/developers/valuechain-evm',
  STORY: 'https://chainid.network/chain/1514/',
  LUK: 'https://developer.luniverse.io/docs/luk',
  CODEX: 'https://www.circle.com/multi-chain-usdc/codex',
  CMP: 'https://docs.caduceus.foundation/connect-to-caduceus',
  STABLE: 'https://www.stable.xyz/whitepaper.pdf',
  CAMP: 'https://chainlist.org/chain/484',
}
for (const [id, n] of Object.entries(evm))
  define(
    id,
    'evm',
    n,
    '',
    specific[id],
    id === 'ZKSYNC'
      ? '仅核对以太坊上的 Bybit 热钱包地址，不接受合约地址或 zkSync Lite 的 L2 签名公钥。'
      : undefined,
  )
const sdk: [string, Kind, string, string, string][] = [
  ['ATOM', 'cosmos', 'Cosmos Hub', 'cosmos', 'cosmoshub'],
  ['AXL', 'cosmos', 'Axelar', 'axelar', 'axelar'],
  ['BBN', 'cosmos', 'Babylon', 'bbn', 'babylon'],
  ['CELESTIA', 'cosmos', 'Celestia', 'celestia', 'celestia'],
  ['DYDX', 'cosmos', 'dYdX', 'dydx', 'dydx'],
  ['DYM', 'ethermint', 'Dymension', 'dym', 'dymension'],
  ['INJ', 'ethermint', 'Injective', 'inj', 'injective'],
  ['KAVA', 'cosmos', 'Kava', 'kava', 'kava'],
  ['LUNA', 'cosmos', 'Terra Classic', 'terra', 'terra'],
  ['LUNANEW', 'cosmos', 'Terra', 'terra', 'terra2'],
  ['NIBI', 'cosmos', 'Nibiru', 'nibi', 'nibiru'],
  ['RUNE', 'cosmos', 'THORChain', 'thor', 'thorchain'],
  ['SCRT', 'cosmos', 'Secret Network', 'secret', 'secretnetwork'],
  ['XION', 'cosmos', 'XION · Verona', 'xion', 'xion'],
  ['ZETA', 'ethermint', 'ZetaChain', 'zeta', 'zetachain'],
  ['ZIG', 'cosmos', 'ZIGChain', 'zig', 'zigchain'],
]
for (const [id, k, n, p, r] of sdk)
  define(id, k, n, p, 'https://github.com/cosmos/chain-registry/blob/master/' + r + '/chain.json')
define(
  'INIT',
  'dual',
  'Initia',
  'init',
  'https://github.com/initia-labs/initia-registry/blob/main/mainnets/initia/chain.json',
)
define(
  'MANTRA',
  'dual',
  'MANTRA',
  'mantra',
  'https://docs.mantrachain.io/developers/architecture/address-derivation',
)
define(
  'POKT',
  'cosmos',
  'Pocket Network',
  'pokt',
  'https://docs.pocket.network/pocketd/accounts-keys/',
  '仅 Shannon 主网。',
)
define(
  'MILK',
  'cosmos',
  'MilkyWay',
  'milk',
  'https://pkg.go.dev/github.com/milkyway-labs/milkyway/v12%40v12.1.1/app/params',
)
define(
  'NILLION',
  'cosmos',
  'Nillion',
  'nillion',
  'https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/ed25519/ed25519.go',
  '历史 Nilchain。Ed25519 公钥取 SHA-256 前 20 字节，secp256k1 使用 HASH160。',
)
define(
  'XAVAX',
  'cosmos',
  'Avalanche X-Chain',
  'avax',
  'https://build.avax.network/docs/rpcs/other/standards/cryptographic-primitives',
  '地址含 X- 链标记。',
)
define('BTC', 'btc', 'Bitcoin', '', 'https://bips.dev/341/')
for (const [id, name] of Object.entries({
  LTC: 'Litecoin',
  DOGE: 'Dogecoin',
  DGB: 'DigiByte',
  QTUM: 'Qtum',
  RVN: 'Ravencoin',
}))
  define(id, 'utxo', name, '', 'https://github.com/trustwallet/wallet-core/blob/master/registry.json')
define('BCH', 'cash', 'Bitcoin Cash', 'bitcoincash')
define('XEC', 'cash', 'eCash', 'ecash', 'https://e.cash/')
define('STX', 'stx', 'Stacks')
define('XRP', 'xrp', 'XRP Ledger')
define('TRX', 'tron', 'TRON')
define('XDC', 'xdc', 'XDC Network')
define('ONE', 'one', 'Harmony')
define('ICX', 'icon', 'ICON')
define('HVH', 'icon', 'HAVAH', '', 'https://github.com/havah-project/devguide')
define('SOL', 'sol', 'Solana')
define('ECLIPSE', 'sol', 'Eclipse')
define('FOGO', 'sol', 'Fogo')
define('XLM', 'stellar', 'Stellar')
define('ALGO', 'algo', 'Algorand')
define('EGLD', 'egld', 'MultiversX')
define('NEAR', 'near', 'NEAR Protocol')
define('KDA', 'kda', 'Kadena')
define('DOTAH', 'ss58', 'Polkadot Asset Hub', '0')
define('KSMAH', 'ss58', 'Kusama Asset Hub', '2')
define(
  'AVAIL',
  'ss58',
  'Avail',
  '42',
  'https://github.com/availproject/avail/blob/main/misc/genesis/mainnet.chain.spec.json',
)
define(
  'ENJIN',
  'ss58',
  'Enjin',
  '2135,1110',
  'https://docs.enjin.io/guides/blockchain/running-enjin-indexer',
)
define('KAS', 'kas', 'Kaspa')
define('MINA', 'mina', 'Mina')
define('APTOS', 'apt', 'Aptos')
define('MOVE', 'apt', 'Movement', '', 'https://github.com/movement-network/movement-aptos-core')
define(
  'SUPRA',
  'apt',
  'Supra',
  '',
  'https://docs.supra.com/network/move/typescript-sdk/guides/sign-and-submit-transactions',
)
define('SUI', 'sui', 'Sui')
define('AR', 'ar', 'Arweave')
define('AO', 'ar', 'AO · Arweave')
define('ROSE', 'rose', 'Oasis')
define('WAVES', 'waves', 'Waves')
define('NEM', 'nem', 'NEM')
define('XYM', 'xym', 'Symbol')
define('SC', 'sc', 'Siacoin')
define('XTZ', 'tezos', 'Tezos')
define('CSPR', 'casper', 'Casper')
define('ADA', 'ada', 'Cardano')
define('FIL', 'fil', 'Filecoin')
define('ICP', 'icp', 'Internet Computer')
define('HBAR', 'hedera', 'Hedera')
define('CANTON', 'canton', 'Canton')
define('TON', 'ton', 'TON')
define('VENOM', 'venom', 'Venom')
define('STARKNET', 'stark', 'Starknet')
define('EOS', 'named', 'Vaulta · EOS')
define('WAXP', 'named', 'WAX', '', 'https://docs.wax.io/build/core-concepts/accounts')
define('FLOW', 'flow', 'Flow')
export const chains = directory.chains.map(({ id }) => {
  const c = entries.get(id)
  if (!c) throw Error('缺少链规则 ' + id)
  if (id === 'NILLION') c.format = ed + ' 或 ' + secp
  if (c.kind === 'ethermint')
    c.url = 'https://github.com/evmos/ethermint/blob/main/crypto/ethsecp256k1/ethsecp256k1.go'
  if (c.kind === 'ss58') c.address += ' · 网络 ' + c.prefix
  if (c.kind === 'utxo' || c.kind === 'btc') {
    const [pk, sh, hrp, old] = nets[id]
    const version = (v: number) => '0x' + v.toString(16).padStart(2, '0').toUpperCase()
    if (c.kind === 'utxo') {
      c.address = 'Base58Check' + (hrp ? ' 或 ' + hrp + '1…' : '')
      if (hrp) c.method += '也生成 P2WPKH 与嵌套隔离见证地址。'
    }
    c.method +=
      '主网 P2PKH 版本 ' +
      version(pk) +
      '，P2SH 版本 ' +
      version(sh) +
      (old !== undefined ? '（旧版 ' + version(old) + '）' : '') +
      '。'
    if (id === 'LTC') {
      c.format += '，Taproot 也可用 32 字节 x-only'
      c.method += '另支持 ltc1p 开头的 Taproot 地址。'
    }
  }
  if (c.kind === 'cash') c.address = c.prefix + ':… 或传统 Base58Check'
  if (id === 'XAVAX') c.address = 'X-avax1…'
  if (id === 'WAXP') c.url = c.ref!
  return c
})
export const network = (id: string) => {
  const c = entries.get(id)
  if (!c) throw Error('请选择网络')
  return c
}
export const snapshot = directory.generatedAt.slice(0, 10)
export const directoryLink = 'https://chainlist.blockchainriskcontrol.com/?view=chains'
export function searchChains(query: string) {
  const key = query.trim().toLowerCase()
  const found = chains.filter((c) =>
    [
      c.id,
      c.alias,
      c.name,
      c.prefix,
      c.kind === 'evm' ? 'evm' : '',
      c.id === 'MATIC'
        ? 'MATIC.E POL'
        : c.id === 'OP'
          ? 'OP.E Optimism'
          : c.id === 'BSC'
            ? 'BNB'
            : c.id === 'ETH'
              ? '以太坊'
              : c.id === 'BTC'
                ? '比特币'
                : c.id === 'TRX'
                  ? '波场'
                  : '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(key),
  )
  const index = found.findIndex((c) => c.id.toLowerCase() === key)
  if (index > 0) found.unshift(...found.splice(index, 1))
  return found
}

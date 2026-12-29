# ChainCheck 逐链验证记录

目录取自 [链列表](https://chainlist.blockchainriskcontrol.com/?view=chains)，快照日期 2026-12-23。共 143 条，含 46 条当时暂停充值的网络。充值状态只用于标识快照范围。

默认先填公钥的网络有 126 条，先填地址的有 14 条，需要链上记录的有 3 条。地址类型有差异时，以规则页和输入后的具体提示为准。

通过 npm run report 执行全量回归并重新生成此表。每项“通过”均检查了至少一种受支持的账户或地址类型，包括单项计算、双输入待核验、正确配对、有效但不对应的公钥，以及格式错误的公钥和地址。参数型规则在测试中提供所需参数。标为“仅限制提示”的网络只验证不会给出错误的匹配结论。

这些是公开或合成样例。相同协议的网络可共享向量，能够验证编码和所选算法，不能据此确认 Bybit 的生产网络映射、实际钱包归属、当前签名权限或全部地址类型。KON 对应 KONET 主网的映射由业务方确认。

## 按网络代码查询

| 代码 | 网络 | 默认先填 | 对照或限制 | 检查结果 | 依据 |
| --- | --- | --- | --- | --- | --- |
| ADA | Cardano | 公钥 | Cardano Serialization Lib · Enterprise | 通过 | [协议](https://cips.cardano.org/cip/CIP-19) |
| ALGO | Algorand | 地址 | Algorand SDK | 通过 | [协议](https://dev.algorand.co/concepts/accounts/overview/) |
| AO | AO · Arweave | 公钥 | Node SHA-256 · 合成 RSA 模数字节 | 通过 | [协议](https://docs.arweave.org/developers/arweave-node-server/http-api) |
| APTOS | Aptos | 公钥 | Node SHA3-256 · Ed25519 | 通过 | [协议](https://aptos.dev/network/blockchain/accounts) |
| AR | Arweave | 公钥 | Node SHA-256 · 合成 RSA 模数字节 | 通过 | [协议](https://docs.arweave.org/developers/arweave-node-server/http-api) |
| ARBI | Arbitrum One | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ARBINOVA | Arbitrum Nova | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ARC | Arc Network | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ATOM | Cosmos Hub | 公钥 | Node HASH160 + CosmJS · cosmos | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/cosmoshub/chain.json) |
| AVAIL | Avail | 地址 | Polkadot.js · SS58 42 | 通过 | [协议](https://github.com/paritytech/ss58-registry/blob/main/ss58-registry.json) · [网络](https://github.com/availproject/avail/blob/main/misc/genesis/mainnet.chain.spec.json) |
| AXL | Axelar | 公钥 | Node HASH160 + CosmJS · axelar | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/axelar/chain.json) |
| BASE | Base | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| BBN | Babylon | 公钥 | Node HASH160 + CosmJS · bbn | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/babylon/chain.json) |
| BCH | Bitcoin Cash | 公钥 | Trust Wallet Core · bitcoinCash | 通过 | [协议](https://bch.info/en/cashaddr-specification/) |
| BERA | Berachain | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| BLAST | Blast | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| BOUNCEBIT | BounceBit | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| BSC | BNB Smart Chain | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| BTC | Bitcoin | 公钥 | Trust Wallet Core · bitcoin | 通过 | [协议](https://developer.bitcoin.org/reference/transactions.html#address-conversion) · [网络](https://bips.dev/341/) |
| CAMP | Camp | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) · [网络](https://chainlist.org/chain/484) |
| CANTON | Canton | 公钥 | Node OpenSSL · P-256 根指纹 | 通过 | [协议](https://archived.docs.digitalasset.com/build/3.4/tutorials/app-dev/external_signing_onboarding.html#compute-the-fingerprint) |
| CAVAX | Avalanche C-Chain | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| CELESTIA | Celestia | 公钥 | Node HASH160 + CosmJS · celestia | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/celestia/chain.json) |
| CELO | Celo | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| CHILIZ | Chiliz Chain | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| CMP | Caduceus | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) · [网络](https://docs.caduceus.foundation/connect-to-caduceus) |
| CODEX | Codex | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) · [网络](https://www.circle.com/multi-chain-usdc/codex) |
| CORE | Core | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| CORN | Corn | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| CSPR | Casper | 公钥 | Casper 01 · RFC 8032 | 通过 | [协议](https://docs.casper.network/concepts/accounts-and-keys) |
| DGB | DigiByte | 公钥 | Trust Wallet Core · digiByte | 通过 | [协议](https://developer.bitcoin.org/reference/transactions.html#address-conversion) · [网络](https://github.com/trustwallet/wallet-core/blob/master/registry.json) |
| DOGE | Dogecoin | 公钥 | Trust Wallet Core · dogecoin | 通过 | [协议](https://developer.bitcoin.org/reference/transactions.html#address-conversion) · [网络](https://github.com/trustwallet/wallet-core/blob/master/registry.json) |
| DOTAH | Polkadot Asset Hub | 地址 | Polkadot.js · SS58 0 | 通过 | [协议](https://github.com/paritytech/ss58-registry/blob/main/ss58-registry.json) |
| DYDX | dYdX | 公钥 | Node HASH160 + CosmJS · dydx | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/dydx/chain.json) |
| DYM | Dymension | 公钥 | ethers + CosmJS · dym | 通过 | [协议](https://github.com/evmos/ethermint/blob/main/crypto/ethsecp256k1/ethsecp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/dymension/chain.json) |
| DYMEVM | Dymension EVM | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ECLIPSE | Eclipse | 地址 | ethers · Base58 原始公钥 | 通过 | [协议](https://solana.com/docs/core/accounts/account-structure) |
| EGLD | MultiversX | 地址 | CosmJS · erd | 通过 | [协议](https://docs.multiversx.com/learn/accounts/) |
| ENJIN | Enjin | 地址 | Polkadot.js · SS58 2135 | 通过 | [协议](https://github.com/paritytech/ss58-registry/blob/main/ss58-registry.json) · [网络](https://docs.enjin.io/guides/blockchain/running-enjin-indexer) |
| EOS | Vaulta · EOS | 需链上记录 | 仅凭账户名和公钥无法在本地证明授权关系，需要链上的权限记录。 | 仅限制提示 | [协议](https://docs.vaulta.com/docs/latest/core-concepts/accounts/) |
| ETC | Ethereum Classic | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ETH | Ethereum | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ETHF | EthereumFair | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ETHW | EthereumPoW | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| FIL | Filecoin | 公钥 | Trust Wallet Core · filecoin | 通过 | [协议](https://spec.filecoin.io/appendix/address/) |
| FITFI | Step Network | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| FLOW | Flow | 需链上记录 | 仅凭这两项输入无法核验，需要对应高度的链上账户密钥列表。 | 仅限制提示 | [协议](https://developers.flow.com/build/cadence/basics/accounts) |
| FLR | Flare | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| FOGO | Fogo | 地址 | ethers · Base58 原始公钥 | 通过 | [协议](https://solana.com/docs/core/accounts/account-structure) |
| FRAXTAL | Fraxtal | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| HBAR | Hedera | 公钥 | ethers · EVM 别名 | 通过 | [协议](https://docs.hedera.com/native/accounts/create) |
| HUMANITY | Humanity | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| HVH | HAVAH | 公钥 | Node SHA3-256 · hx | 通过 | [协议](https://docs.icon.community/develop-on-icon-chain/accounts-and-authentication) · [网络](https://github.com/havah-project/devguide) |
| HYPEREVM | HyperEVM | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ICP | Internet Computer | 公钥 | Trust Wallet Core · internetComputer | 通过 | [协议](https://docs.internetcomputer.org/concepts/ledgers/) |
| ICX | ICON | 公钥 | Node SHA3-256 · hx | 通过 | [协议](https://docs.icon.community/develop-on-icon-chain/accounts-and-authentication) |
| IMMUTABLE | Immutable zkEVM | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| INIT | Initia | 公钥 | ethers + CosmJS · init | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/initia-labs/initia-registry/blob/main/mainnets/initia/chain.json) |
| INJ | Injective | 公钥 | ethers + CosmJS · inj | 通过 | [协议](https://github.com/evmos/ethermint/blob/main/crypto/ethsecp256k1/ethsecp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/injective/chain.json) |
| KAS | Kaspa | 地址 | rusty-kaspa · PubKey | 通过 | [协议](https://github.com/kaspanet/rusty-kaspa/blob/master/crypto/addresses/src/lib.rs) |
| KAVA | Kava | 公钥 | Node HASH160 + CosmJS · kava | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/kava/chain.json) |
| KAVAEVM | Kava EVM | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| KDA | Kadena | 地址 | k: 账户 · RFC 8032 | 通过 | [协议](https://docs.kadena.io/guides/accounts/howto-create-accounts) |
| KLAY | Kaia | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| KON | KONET 主网 | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) · [网络](https://www.konwallet.info/app/meta) |
| KROMA | Kroma | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| KSMAH | Kusama Asset Hub | 地址 | Polkadot.js · SS58 2 | 通过 | [协议](https://github.com/paritytech/ss58-registry/blob/main/ss58-registry.json) |
| LINEA | Linea | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| LTC | Litecoin | 公钥 | Trust Wallet Core · litecoin | 通过 | [协议](https://developer.bitcoin.org/reference/transactions.html#address-conversion) · [网络](https://github.com/trustwallet/wallet-core/blob/master/registry.json) |
| LUK | Luniverse | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) · [网络](https://developer.luniverse.io/docs/luk) |
| LUNA | Terra Classic | 公钥 | Node HASH160 + CosmJS · terra | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/terra/chain.json) |
| LUNANEW | Terra | 公钥 | Node HASH160 + CosmJS · terra | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/terra2/chain.json) |
| MANTA | Manta Pacific | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| MANTLE | Mantle | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| MANTRA | MANTRA | 公钥 | ethers + CosmJS · mantra | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://docs.mantrachain.io/developers/architecture/address-derivation) |
| MATIC | Polygon | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| MEGAETH | MegaETH | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| MERLIN | Merlin Chain | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| MILK | MilkyWay | 公钥 | Node HASH160 + CosmJS · milk | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://pkg.go.dev/github.com/milkyway-labs/milkyway/v12%40v12.1.1/app/params) |
| MINA | Mina | 地址 | mina-signer · 压缩点 | 通过 | [协议](https://docs.minaprotocol.com/keypair) |
| MODE | Mode | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| MONAD | Monad | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| MOVE | Movement | 公钥 | Node SHA3-256 · Ed25519 | 通过 | [协议](https://aptos.dev/network/blockchain/accounts) · [网络](https://github.com/movement-network/movement-aptos-core) |
| NEAR | NEAR Protocol | 地址 | 原生隐式账户 · RFC 8032 | 通过 | [协议](https://docs.near.org/protocol/account-id) |
| NEM | NEM | 公钥 | Node RIPEMD-160 + ethers | 通过 | [协议](https://docs.nem.io/pages/Concepts/address-components/docs.en.html) |
| NIBI | Nibiru | 公钥 | Node HASH160 + CosmJS · nibi | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/nibiru/chain.json) |
| NILLION | Nillion | 公钥 | Node HASH160 + CosmJS · nillion | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/ed25519/ed25519.go) |
| OAS | Oasys | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| OMEGA | Omega Network | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ONE | Harmony | 公钥 | ethers + CosmJS | 通过 | [协议](https://docs.harmony.one/home/general/wallets/address-format) |
| OP | OP Mainnet | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| PLASMA | Plasma | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| PLUME | Plume | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| POKT | Pocket Network | 公钥 | Node HASH160 + CosmJS · pokt | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://docs.pocket.network/pocketd/accounts-keys/) |
| QTUM | Qtum | 公钥 | Trust Wallet Core · qtum | 通过 | [协议](https://developer.bitcoin.org/reference/transactions.html#address-conversion) · [网络](https://github.com/trustwallet/wallet-core/blob/master/registry.json) |
| ROBINHOOD | Robinhood Chain | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ROSE | Oasis | 公钥 | Trust Wallet Core · oasis | 通过 | [协议](https://docs.oasis.io/core/consensus/services/staking/) |
| RUNE | THORChain | 公钥 | Node HASH160 + CosmJS · thor | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/thorchain/chain.json) |
| RVN | Ravencoin | 公钥 | Trust Wallet Core · ravencoin | 通过 | [协议](https://developer.bitcoin.org/reference/transactions.html#address-conversion) · [网络](https://github.com/trustwallet/wallet-core/blob/master/registry.json) |
| SC | Siacoin | 公钥 | Sia 官方换代指南 · V1 | 通过 | [协议](https://github.com/SiaFoundation/core/blob/master/types/hash.go) |
| SCROLL | Scroll | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| SCRT | Secret Network | 公钥 | Node HASH160 + CosmJS · secret | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/secretnetwork/chain.json) |
| SEIEVM | Sei EVM | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| SOL | Solana | 地址 | ethers · Base58 原始公钥 | 通过 | [协议](https://solana.com/docs/core/accounts/account-structure) |
| SOMNIA | Somnia | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| SONIC | Sonic | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| STABLE | Stable | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) · [网络](https://www.stable.xyz/whitepaper.pdf) |
| STARKNET | Starknet | 公钥 | starknet.js · 单公钥构造函数 | 通过 | [协议](https://docs.starknet.io/learn/protocol/accounts) |
| STORY | Story · Data Network | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) · [网络](https://chainid.network/chain/1514/) |
| STX | Stacks | 公钥 | Stacks SDK | 通过 | [协议](https://docs.stacks.co/more-guides/c32check) |
| SUI | Sui | 公钥 | Trust Wallet Core · sui | 通过 | [协议](https://docs.sui.io/develop/transactions/transaction-auth/auth-overview) |
| SUPRA | Supra | 公钥 | Node SHA3-256 · Ed25519 | 通过 | [协议](https://aptos.dev/network/blockchain/accounts) · [网络](https://docs.supra.com/network/move/typescript-sdk/guides/sign-and-submit-transactions) |
| TAIKO | Taiko | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| TENET | Tenet | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| THETA | Theta | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| TON | TON | 公钥 | TON SDK · V4R2 | 通过 | [协议](https://docs.ton.org/contracts/standard/wallets/interact) |
| TRX | TRON | 公钥 | Trust Wallet Core · tron | 通过 | [协议](https://developers.tron.network/docs/account) |
| VALUECHAIN | ValueChain | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) · [网络](https://docs.sodex.com/for-developers/developers/valuechain-evm) |
| VANA | Vana | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| VECHAIN | VeChain | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| VENOM | Venom | 公钥 | Ever Wallet · StateInit（另测） | 通过 | [协议](https://docs.venom.foundation/build/development-guides/using-ever-sdk-and-devtools-to-work-with-venom/setting-up-wallet-account/) |
| VIC | Viction | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| WAVES | Waves | 公钥 | Waves SDK | 通过 | [协议](https://docs.waves.tech/en/blockchain/binary-format/address-binary-format) |
| WAXP | WAX | 需链上记录 | 仅凭账户名和公钥无法在本地证明授权关系，需要链上的权限记录。 | 仅限制提示 | [协议](https://docs.wax.io/build/core-concepts/accounts) |
| WEMIX | WEMIX | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| XAI | Xai | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| XAVAX | Avalanche X-Chain | 公钥 | Node HASH160 + CosmJS · X-avax | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://build.avax.network/docs/rpcs/other/standards/cryptographic-primitives) |
| XDC | XDC Network | 公钥 | ethers · xdc 格式 | 通过 | [协议](https://docs.xdc.network/) |
| XEC | eCash | 公钥 | Trust Wallet Core · ecash | 通过 | [协议](https://bch.info/en/cashaddr-specification/) · [网络](https://e.cash/) |
| XION | XION · Verona | 公钥 | Node HASH160 + CosmJS · xion | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/xion/chain.json) |
| XLM | Stellar | 地址 | Stellar SDK · StrKey | 通过 | [协议](https://developers.stellar.org/docs/learn/fundamentals/stellar-data-structures/accounts) |
| XRP | XRP Ledger | 公钥 | ripple-keypairs | 通过 | [协议](https://xrpl.org/docs/concepts/accounts/addresses) |
| XTZ | Tezos | 公钥 | Trust Wallet Core · tezos | 通过 | [协议](https://octez.tezos.com/docs/active/accounts.html) |
| XYM | Symbol | 公钥 | Node RIPEMD-160 + Node SHA3 | 通过 | [协议](https://docs.symbol.dev/concepts/account.html) |
| ZEROGRAVITY | Zero Gravity | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ZETA | ZetaChain | 公钥 | ethers + CosmJS · zeta | 通过 | [协议](https://github.com/evmos/ethermint/blob/main/crypto/ethsecp256k1/ethsecp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/zetachain/chain.json) |
| ZETAEVM | ZetaChain EVM | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ZIG | ZIGChain | 公钥 | Node HASH160 + CosmJS · zig | 通过 | [协议](https://github.com/cosmos/cosmos-sdk/blob/main/crypto/keys/secp256k1/secp256k1.go) · [网络](https://github.com/cosmos/chain-registry/blob/master/zigchain/chain.json) |
| ZILEVM | Zilliqa EVM | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ZIRCUIT | Zircuit | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ZKFAIR | ZKFair | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ZKSYNC | zkSync Lite | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |
| ZKV2 | ZKsync Era | 公钥 | ethers · EOA | 通过 | [协议](https://ethereum.org/developers/docs/accounts/) |

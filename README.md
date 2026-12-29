# ChainCheck · Bybit 热钱包地址核验

供风控运营核对告警中的 Bybit 热钱包地址和从数据库独立取得的公钥。所有计算均由 React + TypeScript 页面在浏览器内完成，Vite 用于打包。运行时不需要 Python、Node 服务、数据库或链上接口。没有内置 Bybit 热钱包名单。

## 直接使用

- **单机使用**　用现代浏览器打开 [dist/ChainCheck.html](dist/ChainCheck.html)。可将这一个文件复制到离线电脑。首次使用前核对文件来源。
- **内网部署**　将构建生成的 `dist/` 内容放到内网静态站点，通过 `index.html` 访问。也可解压交付的 `ChainCheck-static.zip`。页面使用 `#/rules` 路由，无需服务端路由重写。
- **复制粘贴**　浏览器可能限制本地文件对剪贴板的访问。此时直接使用系统粘贴快捷键，或选中结果复制。只输入地址和公钥，切勿粘贴助记词、私钥或签名凭据。

### 核验一条告警

1. 在**区块链网络**框直接输入网络代码、名称或目录别名（如 ERC20 和 TRC20），点击结果或用方向键和回车选中。也可点选常用网络。按 Esc 关闭搜索会保留已选网络和当前输入。许多 EVM 网络对同一公钥会算出相同地址，不能靠地址判别主网。
2. 按“先填”提示粘贴数据。Ethereum 等链从公钥算地址。Solana 普通账户等可直接从地址解码公钥，须先填地址。Bitcoin 会列出多种候选地址及类型。
3. 将另一份**独立来源**的数据放入第二个输入框。不要把本页计算结果直接粘回表单作为核验依据。
4. 规则存在歧义时，按页面提示确认地址类型或补充参数。点击“验证”。修改任一输入后，原核验结论会失效。切换网络或点“重置”会清空输入。
5. 点“查看规则”可定位本网络的格式、输入顺序、算法、适用范围及参考文档。返回相同网络可继续核验。

| 页面状态 | 如何理解 |
| --- | --- |
| 已计算，待核对 | 单项推导成功，尚未对照另一份数据 |
| 匹配 | 在所选网络、账户类型及参数下，至少一个候选结果与输入一致 |
| 不匹配 | 输入格式有效，按已确认的规则计算后没有对应结果。先复核告警网络、密钥版本和参数 |
| 格式错误、缺少参数或需链上记录 | 没有足够依据作匹配判断。按页面提示处理 |
| 内部错误 | 停止使用这次结果。向维护人员反馈网络、浏览器版本和操作步骤，无需附带真实输入 |

### 核验范围

[参考目录](https://chainlist.blockchainriskcontrol.com/?view=chains)的本地快照日期为 2026-12-23，共 143 条网络，其中 46 条在快照时没有开放充值的路径。页面不查询实时充值状态。[逐链验证记录](VERIFICATION.md)列出了具体的测试方法和限制。

- 126 条默认先填公钥，14 条默认先填地址。每条可计算网络至少覆盖一种规则，不能据此推断覆盖了该链的所有钱包版本。
- 按业务方确认的映射，KON 对应 [KONET 主网](https://www.konwallet.info/app/meta)。搜索 KON 或 KONET 均可选中该网络。输入公钥后自动计算地址，补充告警地址后即可核验。充值状态不影响计算。
- [Flow](https://developers.flow.com/build/cadence/basics/accounts) 原生地址由协议分配。[EOS / Vaulta](https://docs.vaulta.com/docs/latest/core-concepts/accounts/) 与 [WAXP](https://docs.wax.io/build/core-concepts/accounts) 依赖账户权限记录。对这三类输入只说明限制，不能由地址和公钥直接核验当前权限。
- EVM 只按普通外部账户（EOA）核对。离线无法判断某一地址是否部署了合约。普通账户的地址哈希不能反推原公钥。
- 仅核对输入间的数学关系，不验证 Bybit 归属、控制权、余额、风险等级或实时授权。多签脚本只能核对脚本与地址、输入公钥是否为成员。发生换钥、委托、授权变更时需另外核对相应高度的账户记录。
- 页面只在当前标签页内存中保留表单。没有输入存储、上报、钱包连接或数据库读取。发布版禁用页面的网络数据连接和表单提交。点击参考资料会单独打开外部网页。系统剪贴板、浏览器扩展及设备管理策略由运行环境负责。

## 工程定位

| 目标 | 直接查看 |
| --- | --- |
| 两个页面和结果状态 | [src/main.tsx](src/main.tsx) · [src/Picker.tsx](src/Picker.tsx) · [src/style.css](src/style.css) |
| 网络图标及来源 | [src/icons](src/icons/) · [图标来源与许可](ICON-SOURCES.md) |
| 目录及单链规则、别名、参考链接 | [src/directory.json](src/directory.json) · [src/rules.ts](src/rules.ts) |
| 计算分发、统一错误及校验逻辑 | [src/crypto/index.ts](src/crypto/index.ts) · [src/crypto/common.ts](src/crypto/common.ts) |
| EVM、TRON、Cosmos 和其他账户链 | [src/crypto/addresses.ts](src/crypto/addresses.ts) |
| Bitcoin 系、版本号和多签 | [src/crypto/bitcoin.ts](src/crypto/bitcoin.ts) · [src/crypto/networks.ts](src/crypto/networks.ts) |
| 从地址直接读取公钥 | [src/crypto/direct.ts](src/crypto/direct.ts) |
| 多种地址格式或曲线 | [src/crypto/multiformat.ts](src/crypto/multiformat.ts) |
| TON、Venom、Starknet | [src/crypto/contracts.ts](src/crypto/contracts.ts) · [src/crypto/tvm.json](src/crypto/tvm.json) |
| 公开样例、全量覆盖和边界测试 | [tests/vectors.ts](tests/vectors.ts) · [tests/coverage.test.ts](tests/coverage.test.ts) · [tests/behaviour.test.ts](tests/behaviour.test.ts) |
| 构建和生成核验记录 | [scripts/offline.mjs](scripts/offline.mjs) · [scripts/report.ts](scripts/report.ts) |

## 开发与复查

本项目使用 npm 锁定依赖。开发和测试使用 Node.js 26。运营人员打开单文件版无需安装开发工具。

```sh
npm ci
npm run dev
```

`npm test` 运行回归测试。以下命令依次运行测试并生成逐链记录、进行 TypeScript 检查和构建、预览发布文件。

```sh
npm run report
npm run build
npm run preview
```

可用以下公开测试数据在 Ethereum 页面复查。只填公钥应得到表中的地址，补齐地址并点验证应显示“匹配”。更换为第二个公钥后再点验证应显示“不匹配”。

| 输入 | 公开样例 |
| --- | --- |
| 公钥 | `0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798` |
| 地址 | `0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf` |
| 另一公钥 | `02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5` |

### 更新静态规则

- 下载参考目录页面的原始 HTML 后执行 `npm run catalog -- /path/to/chainlist.html`。[导入工具](scripts/import.mjs)仅提取快照时间、网络代码、别名和状态。检查快照差异，同步调整规则、网络图标、测试向量、测试中的目录数量及此说明，再执行完整测试和构建。遇到未定义或重复的网络会报错。
- 只有更新 TVM 钱包模板时才需要 [scripts/tvm.mjs](scripts/tvm.mjs)。核对 [Ever Wallet](https://raw.githubusercontent.com/tonlabs/sdk-samples/master/demo/ever-wallet/contract/Wallet.code.boc) 和 [SetcodeMultisig](https://raw.githubusercontent.com/tonlabs/sdk-samples/master/demo/msig-wallet/contract/SetcodeMultisig.code.boc) 的代码版本，运行 `node scripts/tvm.mjs Wallet.code.boc SetcodeMultisig.code.boc` 生成模板的摘要与深度。运行时仅使用本地模板数据。
- SDK 及公开测试数据属于开发依赖，测试不使用生产钱包。更新依赖或网络规则后，需重新生成离线文件并替换运行中的旧版本。


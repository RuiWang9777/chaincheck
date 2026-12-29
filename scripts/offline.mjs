import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const root = new URL('../dist/', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const write = (path, data) => writeFileSync(new URL(path, root), data)
const license = read('../src/icons/LICENCE.txt').trim()
assert.ok(license && !license.includes('--'), '缺少 Web3Icons 许可声明')
const page = read('index.html').replace('</head>', () => '<!-- Web3Icons\n' + license + '\n-->\n</head>')
const script = /<script\b[^>]*src="(\.\/assets\/[\w.-]+\.js)"[^>]*><\/script>/g
const style = /<link\b[^>]*rel="stylesheet"[^>]*href="(\.\/assets\/[\w.-]+\.css)"[^>]*>/g
const bundle = [...page.matchAll(script)]
const stylesheet = [...page.matchAll(style)]
assert.equal(bundle.length, 1, '构建需要单个脚本')
assert.equal(stylesheet.length, 1, '构建需要单个样式表')
const inlineArt = (text) =>
  text.replace(
    /\.\/(mark|shield)\.svg/g,
    (_, name) => 'data:image/svg+xml;base64,' + Buffer.from(read(name + '.svg')).toString('base64'),
  )
const css = inlineArt(read(stylesheet[0][1]))
const js = inlineArt(read(bundle[0][1])).replace(/<\/script/gi, '<\\/script')
assert.ok(!css.includes('</style'))
assert.ok(!js.includes('import.meta.url'), '离线脚本仍依赖外部模块路径')
const hash = createHash('sha256').update(js).digest('base64')
const addPolicy = (html, code, assets) => {
  const policy =
    "default-src 'none'; script-src " +
    code +
    '; style-src ' +
    assets +
    " 'unsafe-inline'; img-src " +
    assets +
    " data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'"
  const tag = '<meta http-equiv="Content-Security-Policy" content="' + policy + '" />'
  const out = html.replace(/<meta charset="UTF-8"\s*\/?>/, (m) => m + '\n    ' + tag)
  assert.ok(out.includes(tag))
  return out
}
const portable = inlineArt(page.replace(script, '').replace(style, () => '<style>' + css + '</style>'))
assert.ok(!/<script|(?:href|src)="(?!data:)/i.test(portable), '离线版仍依赖独立文件')
const combined = addPolicy(portable, "'sha256-" + hash + "'", '').replace(
  '</body>',
  () => '<script type="module">' + js + '</script></body>',
)
assert.ok(combined.includes(js))
write('ChainCheck.html', combined)
write('index.html', addPolicy(page, "'self'", "'self'"))
console.log('已生成 dist/ChainCheck.html · ' + Math.round(Buffer.byteLength(combined) / 1024) + ' KiB')

import { StrictMode, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clipboard,
  Copy,
  ExternalLink,
  Info,
  LockKeyhole,
  Moon,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react'
import { Coin, Picker } from './Picker'
import { chains, directoryLink, searchChains, snapshot, type Chain } from './rules'
import { evaluate, type Form, type Report } from './crypto'
import './style.css'

const fresh = (): Form => ({ address: '', key: '', params: {} })
function useClipboard() {
  const [tip, show] = useState('')
  const timer = useRef<number>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  function flash(s: string) {
    show(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => show(''), 2100)
  }
  return { tip, flash }
}
function TextField({
  name,
  title,
  placeholder,
  value,
  disabled,
  bad,
  update,
  onBlur,
  flash,
  first,
}: {
  name: 'address' | 'key'
  title: string
  placeholder: string
  value: string
  disabled: boolean
  bad: boolean
  update: (v: string) => void
  onBlur: () => void
  flash: (s: string) => void
  first: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)
  async function paste() {
    try {
      const text = await navigator.clipboard.readText()
      if (!text.trim()) {
        flash('剪贴板没有文本')
        return
      }
      if (ref.current && !ref.current.disabled) {
        update(text.trim())
        ref.current.focus()
      }
    } catch {
      flash('浏览器无法读取剪贴板，请直接粘贴到输入框')
      ref.current?.focus()
    }
  }
  return (
    <div className="text-field">
      <label className="label" htmlFor={name}>
        {title}
        {name === 'key' && <small>Pubkey</small>}
        {first && <span className="priority">先填</span>}
      </label>
      <div className={'input-box ' + (bad ? 'bad' : '')}>
        <input
          id={name}
          ref={ref}
          type="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          onBlur={onBlur}
          onChange={(e) => update(e.target.value)}
          aria-invalid={bad}
        />
        {value ? (
          <button
            type="button"
            className="icon-btn erase"
            aria-label={'清空' + title}
            onClick={() => {
              update('')
              ref.current?.focus()
            }}
          >
            <X size={17} />
          </button>
        ) : (
          <button
            type="button"
            className="paste"
            aria-label={'粘贴' + title}
            disabled={disabled}
            onClick={paste}
          >
            <Clipboard size={15} />
            粘贴
          </button>
        )}
      </div>
    </div>
  )
}
function Results({
  report,
  flash,
  detail,
}: {
  report: Report
  flash: (v: string) => void
  detail: () => void
}) {
  const { state, message, note, rows } = report
  const verified = state === 'match' || state === 'mismatch'
  const Icon =
    state === 'match'
      ? CircleCheck
      : state === 'mismatch'
        ? CircleX
        : state === 'invalid' || state === 'error'
          ? CircleAlert
          : Info
  async function copy(v: string) {
    try {
      await navigator.clipboard.writeText(v)
      flash('已复制完整结果')
    } catch {
      flash('请选中结果手动复制')
    }
  }
  return (
    <section className={'results ' + state} aria-live="polite">
      <div className="status">
        <Icon size={20} />
        <strong>{message}</strong>
        <button type="button" onClick={detail}>
          计算规则
          <ChevronRight size={14} />
        </button>
      </div>
      {note && <p className="note">{note}</p>}
      {rows.map((row, i) => (
        <div className={'answer ' + (verified && row.match ? 'hit' : '')} key={i}>
          <div>
            <span className="result-type">
              {row.label}
              {verified && row.match && (
                <b>
                  <Check size={14} />
                  匹配
                </b>
              )}
            </span>
            <code>{row.value}</code>
          </div>
          <button
            className="icon-btn"
            type="button"
            aria-label={'复制' + row.label}
            title="复制完整结果"
            onClick={() => copy(row.value)}
          >
            <Copy size={17} />
          </button>
        </div>
      ))}
    </section>
  )
}
function Verify({
  selected,
  select,
  openRule,
}: {
  selected?: Chain
  select: (v?: Chain) => void
  openRule: () => void
}) {
  const [form, setForm] = useState<Form>(fresh),
    [sent, submit] = useState(false),
    [blurred, blur] = useState(false)
  const { tip, flash } = useClipboard()
  const c = selected
  const report = useMemo<Report | undefined>(() => {
    if (!c) return
    try {
      return evaluate(c, form, sent)
    } catch (error) {
      if (import.meta.env.DEV) throw error
      return {
        state: 'error',
        message: c.id + ' 计算出现内部错误，未作匹配判断。请反馈所选网络和操作步骤，无需提供输入值。',
        fields: [],
        rows: [],
      } satisfies Report
    }
  }, [c, form, sent])
  useEffect(() => {
    if (sent) document.querySelector('.status')?.scrollIntoView({ block: 'nearest' })
  }, [sent, report?.state])
  const addrFirst =
    !c ||
    c.direction === 'address' ||
    c.direction === 'limited' ||
    (c.kind === 'fil' && form.address.trim().startsWith('f3')) ||
    (c.kind === 'casper' && /^(?:0x)?(01|020[23])/i.test(form.address.trim()))
  const limited = c?.direction === 'limited'
  const show = report && report.state !== 'idle' && (report.state !== 'invalid' || sent || blurred)
  function changeChain(v?: Chain) {
    if (v?.id !== c?.id || !v) {
      select(v)
      setForm(fresh())
      submit(false)
      blur(false)
    }
  }
  const input = (name: 'address' | 'key', first: boolean) => {
    const address = name === 'address'
    return (
      <TextField
        key={(c?.id ?? '') + name}
        name={name}
        title={address ? 'Bybit 热钱包地址' : '公钥'}
        first={!!c && !limited && first}
        flash={flash}
        value={form[name]}
        disabled={
          !c || (!address && c.direction === 'address' && !form.address.trim()) || (!address && limited)
        }
        bad={!!(show && report.state === 'invalid' && report.field === name)}
        placeholder={
          address ? '粘贴告警中的热钱包地址' : limited ? '需要链上权限记录' : '粘贴数据库中的公钥'
        }
        onBlur={() => blur(true)}
        update={(v) => {
          submit(false)
          blur(false)
          setForm((prev) => ({
            ...prev,
            [name]: v,
            params: {},
            ...(address && c?.direction === 'address' && !v.trim() ? { key: '' } : {}),
          }))
        }}
      />
    )
  }
  function verify() {
    if (!c) {
      document.getElementById('network')?.focus()
      return
    }
    submit(true)
    if (!form.key.trim() || !form.address.trim()) {
      const field = !form.key.trim() && (!addrFirst || form.address.trim()) ? 'key' : 'address'
      document.getElementById(field)?.focus()
      flash(field === 'key' ? '请补充数据库中的公钥' : '请补充告警中的热钱包地址')
    }
  }
  return (
    <main className="verify-page">
      <article className="card">
        <div className="banner">
          <div>
            <h1>Bybit 热钱包地址核验</h1>
            <p>核对告警地址与数据库公钥是否匹配</p>
          </div>
          <img src="./shield.svg" alt="" width="300" height="152" />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            verify()
          }}
          noValidate
          autoComplete="off"
        >
          <Picker chain={c} onChange={changeChain} />
          {input(addrFirst ? 'address' : 'key', true)}
          {input(addrFirst ? 'key' : 'address', false)}
          {c && !limited && (
            <p className="field-tip">
              <Info size={15} />
              <span>
                {addrFirst
                  ? '输入地址后自动读取公钥，补充数据库公钥即可核验。'
                  : c.kind === 'fil'
                    ? 'f3 先填地址读取公钥。f1 和 f410f 可从公钥计算。'
                    : c.kind === 'casper'
                      ? '带类型标记的地址可读取公钥。账户哈希需要先填公钥。'
                      : c.kind === 'stark'
                        ? '需要补充账户部署参数。'
                        : c.kind === 'btc'
                          ? '输入公钥将列出多种地址，补充告警地址后即可核验。'
                          : c.kind === 'evm'
                            ? '输入公钥可自动计算地址。'
                            : '仅填公钥可按本链规则计算，补充地址后核验。'}{' '}
                <button type="button" onClick={openRule}>
                  查看规则
                </button>
              </span>
            </p>
          )}
          {report?.fields.map((f) => (
            <div key={f.id} className="extra">
              <label className="label" htmlFor={f.id}>
                {f.label}
              </label>
              <div
                className={
                  'input-box ' +
                  (show && report.state === 'invalid' && report.field === f.id ? 'bad' : '')
                }
              >
                {f.options ? (
                  <>
                    <select
                      id={f.id}
                      value={form.params?.[f.id] ?? ''}
                      onChange={(e) => {
                        const params: Record<string, string> = {}
                        for (const entry of report.fields) {
                          if (entry.id === f.id) break
                          params[entry.id] = form.params?.[entry.id] ?? ''
                        }
                        params[f.id] = e.target.value
                        setForm({ ...form, params })
                        submit(false)
                        blur(true)
                      }}
                    >
                      <option value="">请选择</option>
                      {f.options.map(([value, title]) => (
                        <option key={value} value={value}>
                          {title}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={17} />
                  </>
                ) : (
                  <input
                    id={f.id}
                    spellCheck={false}
                    placeholder={f.hint}
                    autoComplete="off"
                    value={form.params?.[f.id] ?? ''}
                    onBlur={() => blur(true)}
                    onChange={(e) => {
                      submit(false)
                      blur(false)
                      setForm({ ...form, params: { ...form.params, [f.id]: e.target.value } })
                    }}
                  />
                )}
              </div>
            </div>
          ))}
          <div className="actions">
            <button className="primary" type="submit" disabled={limited}>
              <ShieldCheck size={19} />
              验证
            </button>
            <button className="secondary" type="button" onClick={() => changeChain()}>
              <RotateCcw size={17} />
              重置
            </button>
          </div>
          {show && <Results report={report} flash={flash} detail={openRule} />}
        </form>
      </article>
      <div className="privacy">
        <LockKeyhole size={14} />
        所有计算均在本地浏览器完成，不上传或保存输入数据
      </div>
      {tip && (
        <div role="status" className="toast">
          {tip}
        </div>
      )}
    </main>
  )
}
const filters = [
  ['all', '全部网络'],
  ['key', '公钥优先'],
  ['address', '地址优先'],
  ['limited', '需链上记录'],
]
function Rules({ back, initial }: { back: (c: Chain) => void; initial?: Chain }) {
  const [query, find] = useState(''),
    [scope, filter] = useState('all'),
    [active, toggle] = useState(initial?.id ?? '')
  const found = searchChains(query).filter((x) => scope === 'all' || scope === x.direction)
  useEffect(() => {
    if (initial)
      requestAnimationFrame(() =>
        document.getElementById('row-' + initial.id)?.scrollIntoView({ block: 'start' }),
      )
  }, [initial])
  return (
    <main className="rules-page">
      <div className="rules-title">
        <div>
          <h1>计算规则</h1>
          <p>核验 Bybit 热钱包地址时，请按各网络的要求填写公钥、地址和其他参数。</p>
        </div>
        <a href={directoryLink} target="_blank" rel="noreferrer">
          参考目录
          <ExternalLink size={15} />
        </a>
      </div>
      <div className="rule-panel card">
        <div className="rule-controls">
          <div className="input-box search">
            <Search size={18} />
            <input
              aria-label="搜索计算规则"
              placeholder="搜索网络名称、简称或别名"
              value={query}
              onChange={(e) => find(e.target.value)}
            />
            {query && (
              <button type="button" className="icon-btn" onClick={() => find('')} aria-label="清空搜索">
                <X size={17} />
              </button>
            )}
          </div>
          <div className="filters">
            {filters.map(([id, label]) => (
              <button type="button" key={id} aria-pressed={scope === id} onClick={() => filter(id)}>
                {label}
              </button>
            ))}
            <span>共 {found.length} 条</span>
          </div>
        </div>
        <div className="rule-head row">
          <span>网络</span>
          <span>输入要求</span>
          <span>单项计算结果</span>
          <span />
        </div>
        {found.map((c) => {
          const open = active === c.id,
            addr = c.direction === 'address',
            limited = c.direction === 'limited'
          return (
            <section key={c.id} id={'row-' + c.id} className={'rule ' + (open ? 'expanded' : '')}>
              <button
                className="row rule-button"
                aria-expanded={open}
                onClick={() => toggle(open ? '' : c.id)}
              >
                <span className="net">
                  <Coin id={c.id} />
                  <span>
                    {c.name}
                    <small>{c.id}</small>
                  </span>
                </span>
                <span className={'tag ' + c.direction}>
                  {limited ? '需链上记录' : addr ? '先填地址' : '先填公钥'}
                </span>
                <span className="output-desc">
                  {limited
                    ? '无法独立推导'
                    : addr
                      ? '读取公钥'
                      : c.kind === 'stark'
                        ? '需部署参数'
                        : c.kind === 'canton'
                          ? '根公钥指纹'
                          : c.kind === 'icp'
                            ? '主体和账本 ID'
                            : ['utxo', 'casper', 'fil', 'sc', 'tron', 'one'].includes(c.kind) ||
                                c.kind === 'btc' ||
                                c.kind === 'cash' ||
                                c.kind === 'dual' ||
                                c.kind === 'ton' ||
                                c.kind === 'venom'
                              ? '多种地址'
                              : c.kind === 'hedera'
                                ? 'EVM 别名'
                                : '计算地址'}
                </span>
                <ChevronDown size={17} />
              </button>
              {open && (
                <div className="details">
                  <dl>
                    <dt>告警地址</dt>
                    <dd>{c.address}</dd>
                    <dt>数据库公钥</dt>
                    <dd>{c.format}</dd>
                    <dt>如何核验</dt>
                    <dd>
                      {limited
                        ? c.method
                        : (addr
                            ? '先粘贴告警地址，再用数据库公钥核对。'
                            : '先填数据库公钥，再粘贴告警地址核对。') + c.method}
                    </dd>
                    {c.note && (
                      <>
                        <dt>适用范围</dt>
                        <dd>{c.note}</dd>
                      </>
                    )}
                    <dt>规则依据</dt>
                    <dd>
                      <a target="_blank" rel="noreferrer" href={c.url}>
                        协议文档
                        <ExternalLink size={13} />
                      </a>
                      {c.ref && c.ref !== c.url && (
                        <a target="_blank" rel="noreferrer" href={c.ref}>
                          网络参考
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </dd>
                  </dl>
                  {!limited && (
                    <button className="use" onClick={() => back(c)}>
                      使用此网络核验
                    </button>
                  )}
                </div>
              )}
            </section>
          )
        })}
        {!found.length && <p className="empty">未找到符合条件的网络</p>}
      </div>
      <p className="snapshot">
        目录快照 {snapshot} · {chains.length} 条网络。充值状态不影响本地计算，核验只判断输入是否对应。
      </p>
    </main>
  )
}
function App() {
  const [selected, select] = useState<Chain | undefined>(),
    [page, navigate] = useState(location.hash),
    [dark, theme] = useState(false)
  const rules = page.startsWith('#/rules')
  useEffect(() => {
    const refresh = () => {
      navigate(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', refresh)
    return () => window.removeEventListener('hashchange', refresh)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    document.title = (rules ? '计算规则' : 'Bybit 热钱包地址核验') + ' · ChainCheck'
  }, [rules])
  const initial = chains.find((c) => c.id === page.split('/')[2])
  const [epoch, reset] = useState(0)
  return (
    <>
      <header className="bar">
        <div className="bar-inner">
          <a className="brand" href="#/">
            ChainCheck
          </a>
          <nav>
            <a href="#/" aria-current={!rules ? 'page' : undefined}>
              <ShieldCheck size={17} />
              地址核验
            </a>
            <a href="#/rules" aria-current={rules ? 'page' : undefined}>
              <BookOpen size={17} />
              计算规则
            </a>
          </nav>
          <div className="right">
            <span>
              <i />
              本地运行
            </span>
            <button
              type="button"
              aria-label={dark ? '切换浅色模式' : '切换深色模式'}
              className="icon-btn mode"
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          </div>
        </div>
      </header>
      <div hidden={rules}>
        <Verify
          key={epoch}
          selected={selected}
          select={select}
          openRule={() => {
            location.hash = '/rules/' + selected?.id
          }}
        />
      </div>
      {rules && (
        <Rules
          initial={initial}
          back={(c) => {
            if (c.id !== selected?.id) {
              select(c)
              reset((v) => v + 1)
            }
            location.hash = '/'
          }}
        />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

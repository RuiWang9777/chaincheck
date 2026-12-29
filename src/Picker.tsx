import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { network, searchChains, type Chain } from './rules'

const popular = ['ETH', 'BTC', 'TRX', 'SOL', 'BSC', 'XRP']
const icons = import.meta.glob<string>('./icons/*.webp', {
  eager: true,
  query: '?inline',
  import: 'default',
})

export function Coin({ id }: { id: string }) {
  const src = icons['./icons/' + id + '.webp']
  if (!src) throw Error('缺少网络图标 ' + id)
  return <img className="coin" src={src} width="22" height="22" alt="" />
}

export function Picker({ chain, onChange }: { chain?: Chain; onChange: (c: Chain) => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const found = open ? searchChains(query) : []
  const selected = !open && chain
  const canClear = open && query.length > 0
  useEffect(() => {
    if (open) list.current?.scrollTo(0, 0)
    else if (document.activeElement === input.current) input.current?.select()
  }, [open, query])

  function search(text: string) {
    setOpen(true)
    setQuery(text)
    setActive(0)
  }
  function focusSearch() {
    input.current?.focus()
    if (!open) search('')
  }
  function choose(c: Chain) {
    onChange(c)
    setOpen(false)
    input.current?.blur()
  }
  function move(to: number) {
    const i = Math.max(0, Math.min(found.length - 1, to))
    setActive(i)
    list.current?.children[i]?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <div className="network-wrap">
      <label className="label" htmlFor="network">
        区块链网络
      </label>
      <div className="picker">
        <div
          className="input-box network-search"
          onClick={(event) => {
            if (event.target === event.currentTarget) focusSearch()
          }}
        >
          {selected ? <Coin id={selected.id} /> : <Search size={18} />}
          <input
            id="network"
            ref={input}
            aria-label="搜索网络"
            role="combobox"
            aria-autocomplete="list"
            aria-controls={open ? 'networks' : undefined}
            aria-expanded={open}
            aria-activedescendant={found.length ? 'coin-' + active : undefined}
            value={selected ? selected.name : open ? query : ''}
            placeholder="搜索网络名称、简称或别名"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            onFocus={() => search('')}
            onClick={() => {
              if (!open) search('')
            }}
            onBlur={() => setOpen(false)}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return
              if (e.key === 'Escape') {
                e.preventDefault()
                setOpen(false)
              } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                if (!open) search('')
                else move(active + (e.key === 'ArrowUp' ? -1 : 1))
              } else if (e.key === 'Enter') {
                e.preventDefault()
                if (!open) search('')
                else if (found[active]) choose(found[active])
              }
            }}
          />
          {selected && <span className="code">{selected.id}</span>}
          <button
            type="button"
            className="icon-btn erase"
            aria-label={canClear ? '清空网络搜索' : open ? '收起网络列表' : '展开网络列表'}
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (canClear) search('')
              else if (open) input.current?.blur()
              else focusSearch()
            }}
          >
            {canClear ? (
              <X size={16} />
            ) : selected ? (
              <Search size={18} />
            ) : (
              <ChevronDown size={18} className={open ? 'up' : ''} />
            )}
          </button>
        </div>
        {open && (
          <div className="menu">
            <div
              className="options"
              id="networks"
              role="listbox"
              aria-label="主网列表"
              ref={list}
              onMouseDown={(e) => e.preventDefault()}
            >
              {found.map((v, i) => (
                <button
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={v.id === chain?.id}
                  id={'coin-' + i}
                  key={v.id}
                  className={i === active ? 'active' : ''}
                  onClick={() => choose(v)}
                  onPointerMove={(e) => {
                    if (e.pointerType === 'mouse') setActive(i)
                  }}
                >
                  <Coin id={v.id} />
                  <strong>{v.name}</strong>
                  <span className="code">{v.id}</span>
                  {v.id === chain?.id && <Check size={17} />}
                </button>
              ))}
              {!found.length && (
                <p className="empty" role="status">
                  未找到该网络，请检查名称或简称
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="quick">
        {popular.map((id) => (
          <button
            type="button"
            key={id}
            aria-pressed={id === chain?.id}
            onClick={() => choose(network(id))}
          >
            <Coin id={id} />
            {id}
          </button>
        ))}
      </div>
    </div>
  )
}

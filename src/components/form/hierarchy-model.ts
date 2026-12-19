import type { ReactNode } from 'react'

export interface GlassTreeNode {
  /** Nonempty, unique across the entire tree. */
  key: string
  title: ReactNode
  icon?: ReactNode
  /** Additional search text, useful for custom titles. */
  keywords?: string
  children?: readonly GlassTreeNode[]
  /** Disabled nodes stop checkbox propagation in both directions. */
  disabled?: boolean
  disableCheckbox?: boolean
  selectable?: boolean
}

export function searchText(key: string, label: ReactNode, keywords?: string) {
  const text = typeof label === 'string' || typeof label === 'number' ? label : ''
  return [text, keywords, key].join(' ').toLowerCase()
}

interface Entry {
  key: string
  node: GlassTreeNode
  parent?: Entry
  children: Entry[]
  level: number
}

// Preorder lets us propagate check state in two linear passes, even for deep trees.
export function indexTree(data: readonly GlassTreeNode[]) {
  const roots: Entry[] = []
  const byKey = new Map<string, Entry>()
  const entries: Entry[] = []
  const branches: string[] = []
  const stack: { node: GlassTreeNode; parent?: Entry }[] = []
  function enqueue(nodes: readonly GlassTreeNode[], parent?: Entry) {
    for (let i = nodes.length - 1; i >= 0; --i) stack.push({ node: nodes[i], parent })
  }
  enqueue(data)
  while (stack.length) {
    const { node, parent } = stack.pop()!
    const entry = { node, key: node.key, parent, level: (parent?.level ?? 0) + 1, children: [] }
    byKey.set(node.key, entry)
    entries.push(entry)
    const siblings = parent?.children ?? roots
    siblings.push(entry)
    if (node.children?.length) {
      branches.push(node.key)
      enqueue(node.children, entry)
    }
  }
  return { roots, byKey, entries, branches }
}

export type TreeIndex = ReturnType<typeof indexTree>

export interface TreeRow {
  entry: Entry
  key: string
  disabled: boolean
  branch: boolean
  expanded: boolean
  match: boolean
  size: number
  position: number
}

export function treeRows(
  index: TreeIndex,
  expandedKeys: readonly string[],
  query: string,
  collapsed: ReadonlySet<string>,
  filter?: (query: string, node: GlassTreeNode) => boolean,
) {
  const matches = new Set<string>()
  const included = new Set<string>()
  const text = query.trim().toLowerCase()
  if (text) {
    // Keep descendants of a matching group available even when the group
    // itself cannot be selected. Add ancestors separately to avoid siblings.
    for (const { key, node, parent } of index.entries) {
      if (filter ? filter(query, node) : searchText(key, node.title, node.keywords).includes(text))
        matches.add(key)
      if (matches.has(key) || (parent && included.has(parent.key))) included.add(key)
    }
    for (let i = index.entries.length - 1; i >= 0; i--) {
      const { key, parent } = index.entries[i]
      if (parent && included.has(key)) included.add(parent.key)
    }
  }
  const open = new Set(expandedKeys)
  const rows: TreeRow[] = []
  const pending: TreeRow[] = []
  function enqueue(siblings: Entry[]) {
    const visible = text ? siblings.filter((entry) => included.has(entry.key)) : siblings
    for (let i = visible.length - 1; i >= 0; --i) {
      const entry = visible[i]
      const { key, children, node } = entry
      const branch = text ? children.some((child) => included.has(child.key)) : !!children.length
      pending.push({
        entry,
        key,
        branch,
        disabled: !!node.disabled && !branch,
        expanded: branch && (text ? !collapsed.has(key) : open.has(key)),
        match: matches.has(key),
        position: i + 1,
        size: visible.length,
      })
    }
  }
  enqueue(index.roots)
  while (pending.length) {
    const row = pending.pop()!
    rows.push(row)
    if (row.expanded) enqueue(row.entry.children)
  }
  return rows
}

export const locked = (node: GlassTreeNode) => !!(node.disabled || node.disableCheckbox)

export function treeChecks(index: TreeIndex, keys: readonly string[], strict: boolean) {
  const checked = new Set(keys)
  const half = new Set<string>()
  if (strict || !checked.size) return { checked, half }
  for (const { node, parent, key } of index.entries) {
    if (parent && !locked(parent.node) && !locked(node) && checked.has(parent.key)) checked.add(key)
  }
  for (let i = index.entries.length - 1; i >= 0; --i) {
    const { node, key, children } = index.entries[i]
    if (!children.length || locked(node) || checked.has(key)) continue
    let any = false
    let all = true
    for (const child of children) {
      if (locked(child.node)) continue
      if (checked.has(child.key)) any = true
      else {
        all = false
        if (half.has(child.key)) any = true
      }
    }
    if (any) (all ? checked : half).add(key)
  }
  return { checked, half }
}

export function toggleCheck(index: TreeIndex, current: ReadonlySet<string>, entry: Entry, strict: boolean) {
  const next = new Set(current)
  if (!next.delete(entry.key)) next.add(entry.key)
  else if (!strict) {
    // Remove inherited parents before deriving them again from the remaining children.
    for (let p = entry.parent; p && !locked(p.node); p = p.parent) next.delete(p.key)
    const pending = [...entry.children]
    while (pending.length) {
      const child = pending.pop()!
      if (locked(child.node)) continue
      next.delete(child.key)
      for (const descendant of child.children) pending.push(descendant)
    }
  }
  return treeChecks(index, [...next], strict)
}

export interface GlassCascaderOption {
  /** Values need only be unique among siblings. */
  value: string
  label: ReactNode
  children?: readonly GlassCascaderOption[]
  keywords?: string
  disabled?: boolean
}

export function resolvePath(options: readonly GlassCascaderOption[], values: readonly string[]) {
  const path: GlassCascaderOption[] = []
  let level = options
  for (const value of values) {
    const part = level.find((option) => option.value === value)
    if (!part) break
    path.push(part)
    level = part.children ?? []
  }
  return path
}

export interface PathRow {
  key: string
  path: GlassCascaderOption[]
  disabled?: boolean
}

// Only walk the full hierarchy for a search. Browsing builds the open columns alone.
export function searchPaths(
  options: readonly GlassCascaderOption[],
  query: string,
  includeBranches: boolean,
  filter?: (query: string, path: GlassCascaderOption[]) => boolean,
) {
  const result: PathRow[] = []
  const terms = query
    .trim()
    .toLowerCase()
    .split(/[\s/]+/)
    .filter(Boolean)
  const route: GlassCascaderOption[] = []
  const stack = [{ options, at: 0, disabled: false, matched: new Set<string>() }]
  while (stack.length) {
    const frame = stack[stack.length - 1]
    if (frame.at === frame.options.length) {
      stack.pop()
      route.pop()
      continue
    }
    const option = frame.options[frame.at++]
    route.push(option)
    const branch = !!option.children?.length
    const disabled = frame.disabled || !!option.disabled
    const matched = new Set(frame.matched)
    if (!filter) {
      const text = searchText(option.value, option.label, option.keywords)
      for (const term of terms) if (text.includes(term)) matched.add(term)
    }
    if (
      (!branch || includeBranches) &&
      (filter ? filter(query, [...route]) : terms.every((term) => matched.has(term)))
    ) {
      result.push({ key: String(result.length), path: [...route], disabled })
    }
    if (branch) stack.push({ options: option.children!, at: 0, disabled, matched })
    else route.pop()
  }
  return result
}

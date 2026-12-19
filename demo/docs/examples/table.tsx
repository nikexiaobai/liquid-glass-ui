import { useMemo, useRef, useState } from 'react'
import {
  GlassTable,
  GlassTag,
  GlassButton,
  GlassVirtualList,
  GlassSpace,
  type GlassVirtualListHandle,
} from '../../../src'
type ExampleProps = { zh: boolean }

export function Table({ zh }: ExampleProps) {
  const [selected, setSelected] = useState<(number | string)[]>([])
  const data = ['Alex', 'Mia', 'Jordan', 'Lin', 'Kai', 'Noah', 'Luna', 'James'].map((name, id) => ({
    name,
    id,
    city: (zh ? ['上海', '北京'] : ['Shanghai', 'Beijing'])[id % 2],
    score: [92, 65, 79, 97, 89, 87, 94, 99][id],
  }))
  return (
    <GlassTable
      data={data}
      rowKey="id"
      style={{ width: '100%' }}
      caption={(zh ? '已选人数 ' : 'Selected ') + selected.length}
      rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
      expandedRowRender={(row) => row.name.toLowerCase() + '@example.com'}
      pagination={{ pageSize: 4, showTotal: true, pageSizes: [4, 8] }}
      columns={[
        { key: 'name', title: zh ? '姓名' : 'Name', sorter: true },
        {
          key: 'city',
          title: zh ? '城市' : 'City',
          filters: [0, 1].map((i) => ({ value: data[i].city, label: data[i].city })),
        },
        {
          key: 'score',
          title: zh ? '分数' : 'Score',
          sorter: true,
          align: 'right',
          render: (row) => <GlassTag color={row.score > 90 ? '#138450' : '#1758e5'}>{row.score}</GlassTag>,
        },
      ]}
    />
  )
}

export function TableVirtual({ zh }: ExampleProps) {
  const data = useMemo(
    () => Array.from({ length: 10000 }, (_, i) => ({ id: i + 1, name: 'Project ' + (i + 1) })),
    [],
  )
  return (
    <GlassTable
      virtual
      rowHeight={44}
      maxHeight={295}
      data={data}
      rowKey="id"
      style={{ width: '100%' }}
      striped
      columns={[
        { key: 'id', title: 'ID', sorter: true, width: 120 },
        { key: 'name', title: zh ? '项目名称' : 'Project', sorter: true },
      ]}
    />
  )
}

export function VirtualList({ zh }: ExampleProps) {
  const ref = useRef<GlassVirtualListHandle>(null)
  const data = useMemo(() => Array.from({ length: 10000 }, (_, i) => ({ id: i + 1 })), [])
  return (
    <GlassSpace vertical style={{ width: '100%' }}>
      <GlassButton onClick={() => ref.current?.scrollToIndex(9999, 'end')}>
        {zh ? '跳至第 10,000 行' : 'Go to row 10,000'}
      </GlassButton>
      <GlassVirtualList
        listRef={ref}
        height={240}
        itemHeight={40}
        data={data}
        itemKey="id"
        renderItem={(item) => (
          <div style={{ padding: 8 }}>
            {zh ? '记录 ' : 'Record '}
            {item.id}
          </div>
        )}
      />
    </GlassSpace>
  )
}

export function TableFixed({ zh }: ExampleProps) {
  const rows = useMemo(
    () =>
      Array.from({ length: 200 }, (_, i) => ({
        id: i + 1,
        name: 'P-' + String(i + 1).padStart(3, '0'),
        values: Array.from({ length: 12 }, (_, j) => 40 + (((i + 3) * (j + 1)) % 59)),
      })),
    [],
  )
  return (
    <GlassTable
      virtual
      maxHeight="min(40vh, 310px)"
      rowHeight={42}
      data={rows}
      style={{ width: '100%' }}
      rowKey="id"
      bordered
      columns={[
        { key: 'id', title: 'ID', fixed: 'left', width: 66 },
        { key: 'name', title: zh ? '项目' : 'Project', fixed: 'left', width: 104 },
        ...Array.from({ length: 12 }, (_, i) => ({
          key: 'm' + i,
          title: zh ? i + 1 + ' 月' : 'M' + (i + 1),
          width: 88,
          render: (row: (typeof rows)[number]) => row.values[i],
        })),
        {
          key: 'total',
          title: zh ? '合计' : 'Total',
          fixed: 'right',
          width: 85,
          render: (row) => row.values.reduce((x, y) => x + y, 0),
        },
      ]}
    />
  )
}

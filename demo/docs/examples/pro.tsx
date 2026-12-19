import { useState } from 'react'
import {
  GlassProTable,
  GlassEditableTable,
  GlassProLayout,
  GlassProForm,
  GlassProDescriptions,
  GlassProList,
  GlassPageContainer,
  GlassButton,
  GlassAvatar,
  GlassTag,
  GlassSpace,
  GlassIcon,
  GlassCard,
  GlassStatistic,
  GlassFlex,
  toast,
  GlassDrawer,
  GlassPopconfirm,
  type GlassUploadFile,
} from '../../../src'
type ExampleProps = { zh: boolean }

export function ProLayout({ zh }: ExampleProps) {
  const menu = [
    { key: 'home', label: zh ? '概览' : 'Overview', icon: <GlassIcon name="Home" /> },
    { key: 'team', label: zh ? '团队' : 'Team', icon: <GlassIcon name="User" /> },
    { key: 'files', label: zh ? '文件' : 'Files', icon: <GlassIcon name="Folder" /> },
  ]
  return (
    <GlassProLayout
      title={zh ? '设计空间' : 'Design space'}
      logo={<GlassIcon name="Layers" />}
      actions={<GlassAvatar name="Alex Li" size={32} />}
      menu={menu}
    >
      {(key) =>
        key === 'team' ? (
          <GlassSpace>
            {['Alex Li', 'Mia Chen', 'Sam Lee'].map((name) => (
              <GlassAvatar name={name} key={name} />
            ))}
          </GlassSpace>
        ) : key === 'files' ? (
          'README.md · package.json'
        ) : (
          <GlassFlex gap={26} wrap>
            <GlassStatistic title={zh ? '成员' : 'Members'} value={3} />
            <GlassStatistic title={zh ? '文件' : 'Files'} value={2} />
          </GlassFlex>
        )
      }
    </GlassProLayout>
  )
}

export function PageContainer({ zh }: ExampleProps) {
  return (
    <GlassPageContainer
      title={zh ? '项目成员' : 'Team members'}
      subTitle={zh ? '协作空间' : 'Workspace'}
      extra={
        <GlassButton size="sm" onClick={() => toast('Alex Li, Mia Chen')}>
          {zh ? '查看' : 'View'}
        </GlassButton>
      }
    >
      <GlassSpace>
        <GlassAvatar name="Alex Li" />
        <GlassAvatar name="Mia Chen" />
      </GlassSpace>
    </GlassPageContainer>
  )
}

export function ProForm({ zh }: ExampleProps) {
  return (
    <GlassCard flatChildren style={{ width: '100%' }}>
      <GlassProForm
        columns={{ xs: 1, md: 2 }}
        initialValues={{ project: '', region: 'sh', notify: true, address: '' }}
        fields={[
          { name: 'project', label: zh ? '项目名称' : 'Project name', required: true },
          {
            name: 'region',
            label: zh ? '地区' : 'Region',
            type: 'select',
            options: [
              { value: 'sh', label: zh ? '上海' : 'Shanghai' },
              { value: 'sg', label: zh ? '新加坡' : 'Singapore' },
            ],
          },
          { name: 'notify', label: zh ? '邮件通知' : 'Email notifications', type: 'switch' },
          {
            name: 'address',
            label: zh ? '接收邮箱' : 'Email address',
            type: 'email',
            required: true,
            dependsOn: 'notify',
            visible: (enabled) => Boolean(enabled),
          },
        ]}
        onFinish={(values) => {
          toast.success((zh ? '项目已创建 ' : 'Created ') + values.project)
        }}
      />
    </GlassCard>
  )
}

export function ProTable({ zh }: ExampleProps) {
  const data = ['Drift', 'Halo', 'Aurora', 'Tide', 'Orbit', 'Prism'].map((name, i) => ({
    name,
    id: i + 1,
    owner: ['Mia', 'Alex'][i % 2],
    progress: [50, 72, 19, 92, 37, 100][i],
  }))
  return (
    <GlassProTable<(typeof data)[number]>
      title={zh ? '项目清单' : 'Projects'}
      rowKey="id"
      pageSize={3}
      pageSizes={[3, 6]}
      rowSelection={{}}
      columns={[
        { key: 'name', title: zh ? '名称' : 'Project', sorter: true },
        {
          key: 'owner',
          title: zh ? '负责人' : 'Owner',
          filters: ['Mia', 'Alex'].map((value) => ({ value, label: value })),
        },
        { key: 'progress', title: zh ? '进度' : 'Progress', sorter: true, render: (row) => row.progress + '%' },
      ]}
      request={async ({ keyword, page, pageSize, sort, filters }, signal) => {
        const rows = data.filter(
          (row) =>
            row.name.toLowerCase().includes(keyword.toLowerCase()) &&
            (!filters.owner?.length || filters.owner.includes(row.owner)),
        )
        if (sort)
          rows.sort(
            (a, b) =>
              (sort.order === 'asc' ? 1 : -1) *
              (sort.key === 'name' ? a.name.localeCompare(b.name) : a.progress - b.progress),
          )
        signal.throwIfAborted()
        return { data: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length }
      }}
    />
  )
}

export function EditableTable({ zh }: ExampleProps) {
  const [rows, update] = useState([
    { id: 1, name: 'Prism', seats: 6 },
    { id: 2, name: 'Orbit', seats: 12 },
  ])
  return (
    <GlassEditableTable
      data={rows}
      rowKey="id"
      onChange={update}
      columns={[
        {
          key: 'name',
          title: zh ? '项目' : 'Project',
          validate: (v) => (String(v).trim() ? undefined : zh ? '请填写名称' : 'Enter a name'),
        },
        {
          key: 'seats',
          title: zh ? '名额' : 'Seats',
          validate: (v) => (Number(v) > 0 ? undefined : zh ? '名额必须大于 0' : 'Seats must be positive'),
        },
      ]}
    />
  )
}

export function ProTableCrud({ zh }: ExampleProps) {
  type Project = {
    id: number
    name: string
    owner: string
    period: [string, string] | null
    files: GlassUploadFile[]
  }
  const [projects, setProjects] = useState<Project[]>([
    { id: 1, name: 'Wave', owner: 'Mia', period: ['2027-01-08', '2027-01-20'], files: [] },
    { id: 2, name: 'Orbit', owner: 'Alex', period: null, files: [] },
  ])
  const [draft, edit] = useState<Project | null>(null)
  const add = zh ? '新建项目' : 'New project'
  const rename = zh ? '编辑项目' : 'Edit project'
  const name = zh ? '项目名称' : 'Name'
  const owner = zh ? '负责人' : 'Owner'
  const period = zh ? '项目周期' : 'Dates'
  const save = (next: Project) => {
    const row = { ...next, name: next.name.trim() }
    setProjects((prev) =>
      row.id
        ? prev.map((p) => (p.id === row.id ? row : p))
        : [{ ...row, id: Math.max(0, ...prev.map((p) => p.id)) + 1 }, ...prev],
    )
    edit(null)
    toast.success(zh ? '项目已保存' : 'Project saved')
  }
  return (
    <>
      <GlassProTable
        data={projects}
        rowKey="id"
        pageSize={4}
        pageSizes={[4, 8]}
        style={{ width: '100%' }}
        searchText={(project) => project.name + ' ' + project.owner}
        toolbar={
          <GlassButton
            size="sm"
            variant="tinted"
            onClick={() => edit({ id: 0, name: '', owner: 'Mia', period: null, files: [] })}
          >
            {add}
          </GlassButton>
        }
        columns={[
          { key: 'name', title: name, sorter: true },
          { key: 'owner', title: owner, sorter: true },
          { key: 'period', title: period, render: (p) => p.period?.join(' – ') ?? '—' },
          { key: 'files', title: zh ? '附件' : 'Files', render: (p) => p.files.length, align: 'right' },
          {
            key: 'actions',
            title: zh ? '操作' : 'Actions',
            render: (p) => (
              <GlassSpace>
                <GlassButton size="sm" onClick={() => edit(p)}>
                  {zh ? '编辑' : 'Edit'}
                </GlassButton>
                <GlassPopconfirm
                  title={(zh ? '确认删除 ' : 'Delete ') + p.name + '?'}
                  danger
                  onConfirm={() => {
                    setProjects((prev) => prev.filter((row) => row.id !== p.id))
                    toast(zh ? '项目已删除' : 'Project deleted')
                  }}
                >
                  <GlassButton size="sm" danger>
                    {zh ? '删除' : 'Delete'}
                  </GlassButton>
                </GlassPopconfirm>
              </GlassSpace>
            ),
          },
        ]}
      />
      <GlassDrawer title={draft?.id ? rename : add} open={!!draft} onClose={() => edit(null)} size={420}>
        {draft && (
          <GlassProForm<Project>
            key={draft.id}
            initialValues={draft}
            onFinish={save}
            submitText={zh ? '保存' : 'Save'}
            fields={[
              {
                name: 'name',
                label: name,
                required: true,
                rules: [
                  {
                    validator: (value) =>
                      projects.some(
                        (p) => p.id !== draft.id && p.name.toLowerCase() === String(value).trim().toLowerCase(),
                      )
                        ? zh
                          ? '项目名称已存在'
                          : 'Project name already exists'
                        : undefined,
                  },
                ],
              },
              {
                name: 'owner',
                type: 'select',
                label: owner,
                required: true,
                options: ['Mia', 'Alex', 'Lin'].map((value) => ({ label: value, value })),
              },
              { name: 'period', type: 'range', label: period },
              {
                name: 'files',
                type: 'upload',
                label: zh ? '附件' : 'Files',
                uploadProps: { multiple: true, maxCount: 3, maxSize: 5 * 1024 * 1024 },
                help: zh
                  ? '最多 3 个文件，每个不超过 5 MB。数据仅保留在当前示例中。'
                  : 'Up to 3 files, 5 MB each. Data stays in this example.',
              },
            ]}
          />
        )}
      </GlassDrawer>
    </>
  )
}

export function ProDescriptions({ zh }: ExampleProps) {
  return (
    <GlassCard flatChildren style={{ width: '100%' }}>
      <GlassProDescriptions
        title={zh ? '成员详情' : 'Member profile'}
        columns={{ xs: 1, md: 2 }}
        request={async () => ({ name: 'Alex Lin', address: 'alex@example.com', role: 'Design' })}
        fields={[
          { key: 'name', label: zh ? '姓名' : 'Name' },
          { key: 'role', label: zh ? '角色' : 'Role', render: (item) => <GlassTag>{item.role}</GlassTag> },
          { key: 'address', label: zh ? '邮箱' : 'Email', span: 2 },
        ]}
      />
    </GlassCard>
  )
}

export function ProList({ zh }: ExampleProps) {
  const data = ['Alex Lin', 'Mia Chen', 'Kim Lee', 'Noah Wu', 'Iris Kao'].map((name, id) => ({ id, name }))
  return (
    <GlassProList
      data={data}
      rowKey="id"
      pageSize={3}
      selectable
      title={zh ? '成员' : 'Members'}
      renderItem={(row) => (
        <GlassSpace>
          <GlassAvatar name={row.name} size={32} />
          {row.name}
        </GlassSpace>
      )}
      actions={(row) => (
        <GlassButton size="sm" onClick={() => toast(row.name)}>
          {zh ? '详情' : 'Details'}
        </GlassButton>
      )}
    />
  )
}

import { GlassCascader, GlassIcon, GlassSpace, GlassTransfer, GlassTree, GlassTreeSelect } from '../../../src'

type ExampleProps = { zh: boolean }

export function Tree({ zh }: ExampleProps) {
  const folder = <GlassIcon name="Folder" size={16} />
  return (
    <GlassTree
      style={{ width: 348 }}
      aria-label={zh ? '项目文件' : 'Project files'}
      searchable
      checkable
      defaultExpandedKeys={['project', 'design']}
      defaultCheckedKeys={['icons']}
      treeData={[
        {
          key: 'project',
          title: zh ? '工作区' : 'Workspace',
          icon: folder,
          children: [
            {
              key: 'design',
              title: zh ? '设计' : 'Design',
              icon: folder,
              children: [
                { key: 'icons', title: zh ? '图标' : 'Icons' },
                { key: 'colors', title: zh ? '色板' : 'Colors' },
                { key: 'archive', title: zh ? '归档' : 'Archive', disabled: true },
              ],
            },
            {
              key: 'engineering',
              title: zh ? '研发' : 'Engineering',
              icon: folder,
              children: [
                { key: 'web', title: zh ? '网站' : 'Website' },
                { key: 'mobile', title: zh ? '移动端' : 'Mobile' },
              ],
            },
          ],
        },
      ]}
    />
  )
}

export function TreeSelect({ zh }: ExampleProps) {
  const treeData = [
    {
      key: 'product',
      title: zh ? '产品' : 'Product',
      selectable: false,
      children: [
        { key: 'design', title: zh ? '设计' : 'Design' },
        { key: 'research', title: zh ? '用户研究' : 'Research' },
      ],
    },
    {
      key: 'engineering',
      title: zh ? '研发' : 'Engineering',
      selectable: false,
      children: [
        { key: 'web', title: zh ? '网站' : 'Website' },
        { key: 'mobile', title: zh ? '移动端' : 'Mobile' },
        { key: 'infra', title: zh ? '基础设施' : 'Infrastructure', disabled: true },
      ],
    },
  ]
  return (
    <GlassSpace vertical size="middle" style={{ width: 308 }}>
      <GlassTreeSelect
        treeData={treeData}
        defaultExpandAll
        searchable
        placeholder={zh ? '选择负责团队' : 'Choose a team'}
      />
      <GlassTreeSelect
        treeData={treeData}
        defaultExpandAll
        multiple
        searchable
        placeholder={zh ? '选择协作团队' : 'Choose collaborators'}
        defaultValue={['design', 'web']}
      />
    </GlassSpace>
  )
}

export function Cascader({ zh }: ExampleProps) {
  return (
    <GlassCascader
      style={{ width: 340 }}
      placeholder={zh ? '选择省市区' : 'Choose a location'}
      searchable
      options={[
        {
          value: 'zj',
          label: zh ? '浙江' : 'Zhejiang',
          children: [
            {
              value: 'hz',
              label: zh ? '杭州' : 'Hangzhou',
              children: [
                { value: 'xh', label: zh ? '西湖区' : 'Xihu' },
                { value: 'bj', label: zh ? '滨江区' : 'Binjiang' },
              ],
            },
            { value: 'nb', label: zh ? '宁波' : 'Ningbo', disabled: true },
          ],
        },
        {
          value: 'js',
          label: zh ? '江苏' : 'Jiangsu',
          children: [
            {
              value: 'nj',
              label: zh ? '南京' : 'Nanjing',
              children: [
                { value: 'gl', label: zh ? '鼓楼区' : 'Gulou' },
                { value: 'qh', label: zh ? '秦淮区' : 'Qinhuai' },
              ],
            },
          ],
        },
      ]}
    />
  )
}

export function Transfer({ zh }: ExampleProps) {
  const tools = ['React', 'TypeScript', 'Vite', 'Figma', 'Sketch', 'Storybook', 'Playwright', 'Vitest']
  return (
    <GlassTransfer
      style={{ width: 576 }}
      searchable
      clearable
      aria-label={zh ? '项目工具' : 'Project tools'}
      defaultTargetKeys={['React', 'Vite']}
      dataSource={tools.map((tool) => ({ key: tool, title: tool, disabled: tool === 'Sketch' }))}
    />
  )
}

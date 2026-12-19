import { useState } from 'react'
import {
  GlassUpload,
  GlassForm,
  GlassFormItem,
  GlassFormList,
  GlassButton,
  GlassInput,
  GlassCheckbox,
  GlassSpace,
  GlassCard,
  GlassSelect,
  GlassFlex,
  GlassIcon,
  GlassInputNumber,
  GlassTextarea,
  GlassSwitch,
  GlassRadio,
  GlassRadioGroup,
  GlassSlider,
  GlassStepper,
  GlassColorPicker,
  GlassRate,
  GlassAutoComplete,
  GlassMentions,
  toast,
  useGlassForm,
} from '../../../src'

type ExampleProps = { zh: boolean }

export function Form({ zh }: ExampleProps) {
  const form = useGlassForm<{ name: string; email: string; terms: boolean }>()
  return (
    <GlassCard flatChildren style={{ width: 420 }}>
      <GlassForm
        form={form}
        validateTrigger="blur"
        initialValues={{ name: '', email: '', terms: false }}
        onFinish={(values) => {
          toast.success((zh ? '已保存 ' : 'Saved ') + values.name)
        }}
      >
        <GlassFormItem name="name" label={zh ? '姓名' : 'Name'} rules={[{ required: true }, { min: 2 }]}>
          <GlassInput clearable placeholder={zh ? '请输入姓名' : 'Your name'} />
        </GlassFormItem>
        <GlassFormItem name="email" label={zh ? '邮箱' : 'Email'} rules={[{ required: true }, { type: 'email' }]}>
          <GlassInput type="email" placeholder="name@example.com" />
        </GlassFormItem>
        <GlassFormItem
          name="terms"
          valuePropName="checked"
          rules={[{ required: true, message: zh ? '请确认以上信息' : 'Please confirm your details' }]}
        >
          <GlassCheckbox>{zh ? '我已确认以上信息' : 'I confirm these details'}</GlassCheckbox>
        </GlassFormItem>
        <GlassSpace>
          <GlassButton variant="tinted" type="submit">
            {zh ? '保存' : 'Save'}
          </GlassButton>
          <GlassButton type="reset">{zh ? '重置' : 'Reset'}</GlassButton>
        </GlassSpace>
      </GlassForm>
    </GlassCard>
  )
}

export function FormAsync({ zh }: ExampleProps) {
  return (
    <GlassCard flatChildren style={{ width: 400 }}>
      <GlassForm
        onFinish={() => {
          toast.success(zh ? '用户名可用' : 'Available')
        }}
      >
        <GlassFormItem
          name="handle"
          label={zh ? '用户名' : 'Username'}
          help={zh ? '输入 admin 试试' : 'Try admin'}
          rules={[
            { required: true },
            {
              validator: async (value, _values, signal) => {
                await new Promise<void>((resolve) => {
                  const timer = setTimeout(resolve, 360)
                  signal.addEventListener(
                    'abort',
                    () => {
                      clearTimeout(timer)
                      resolve()
                    },
                    { once: true },
                  )
                })
                if (signal.aborted) return
                if (value === 'admin') return zh ? '该用户名已被占用' : 'Username is taken'
              },
            },
          ]}
        >
          <GlassInput autoComplete="off" />
        </GlassFormItem>
        <GlassButton type="submit">{zh ? '检查' : 'Check'}</GlassButton>
      </GlassForm>
    </GlassCard>
  )
}

export function FormDynamic({ zh }: ExampleProps) {
  return (
    <GlassCard style={{ width: 440 }} flatChildren>
      <GlassForm
        initialValues={{ members: ['Alex'] }}
        onFinish={(v) => {
          toast(v.members.join(', '))
        }}
      >
        <GlassFormList name="members">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, index }) => (
                <GlassFlex key={key} gap={10} align="center">
                  <GlassFormItem name={name} style={{ flex: 1, minWidth: 0 }} required>
                    <GlassInput aria-label={(zh ? '成员 ' : 'Member ') + (index + 1)} />
                  </GlassFormItem>
                  <GlassButton iconOnly aria-label={zh ? '删除' : 'Remove'} onClick={() => remove(index)}>
                    <GlassIcon name="Minus" />
                  </GlassButton>
                </GlassFlex>
              ))}
              <GlassButton onClick={() => add('')}>{zh ? '添加成员' : 'Add member'}</GlassButton>
            </>
          )}
        </GlassFormList>
        <GlassButton variant="tinted" type="submit">
          {zh ? '确定' : 'Confirm'}
        </GlassButton>
      </GlassForm>
    </GlassCard>
  )
}

export function FormItem({ zh }: ExampleProps) {
  return (
    <GlassForm style={{ maxWidth: 320 }}>
      <GlassFormItem name="email" label={zh ? '邮箱' : 'Email'} required rules={[{ type: 'email' }]}>
        <GlassInput placeholder="name@example.com" clearable />
      </GlassFormItem>
    </GlassForm>
  )
}

export function FormList({ zh }: ExampleProps) {
  return (
    <GlassForm initialValues={{ tags: ['React', 'TypeScript'] }} style={{ maxWidth: 340 }}>
      <GlassFormList name="tags">
        {(fields, actions) => (
          <>
            {fields.map((field) => (
              <GlassFlex key={field.key} gap={8}>
                <GlassFormItem name={field.name} style={{ minWidth: 0 }}>
                  <GlassInput aria-label={zh ? '标签' : 'Tag'} />
                </GlassFormItem>
                <GlassButton onClick={() => actions.remove(field.index)}>{zh ? '移除' : 'Remove'}</GlassButton>
              </GlassFlex>
            ))}
            <GlassButton onClick={() => actions.add()}>{zh ? '新标签' : 'Add tag'}</GlassButton>
          </>
        )}
      </GlassFormList>
    </GlassForm>
  )
}

export function Input({ zh }: ExampleProps) {
  return (
    <GlassInput
      clearable
      aria-label={zh ? '搜索' : 'Search'}
      placeholder={zh ? '搜索组件' : 'Find components'}
      leading={<GlassIcon name="Search" />}
    />
  )
}

export function InputPassword({ zh }: ExampleProps) {
  return (
    <GlassInput
      type="password"
      revealable
      showCount
      maxLength={24}
      autoComplete="new-password"
      aria-label={zh ? '密码' : 'Password'}
      placeholder={zh ? '输入密码' : 'Enter password'}
    />
  )
}

export function Textarea({ zh }: ExampleProps) {
  return (
    <GlassTextarea
      autoSize
      rows={3}
      aria-label={zh ? '笔记' : 'Notes'}
      placeholder={zh ? '写下想法…' : 'Write a note…'}
    />
  )
}

export function InputNumber({ zh }: ExampleProps) {
  return (
    <GlassInputNumber
      aria-label={zh ? '价格' : 'Price'}
      precision={2}
      defaultValue={19.5}
      min={0}
      max={100}
      step={0.25}
      unit="¥"
    />
  )
}

export function Select({ zh }: ExampleProps) {
  const cities = zh ? ['上海', '北京', '深圳', '成都'] : ['Shanghai', 'Beijing', 'Shenzhen', 'Chengdu']
  return (
    <GlassSelect
      clearable
      aria-label={zh ? '城市' : 'City'}
      style={{ width: 240 }}
      options={cities.map((label, i) => ({ label, value: String(i), disabled: i === 3 }))}
    />
  )
}

export function SelectMulti({ zh }: ExampleProps) {
  return (
    <GlassSelect
      multiple
      searchable
      clearable
      defaultValue={['React']}
      style={{ width: 370 }}
      aria-label={zh ? '技术栈' : 'Tech stack'}
      options={['React', 'TypeScript', 'Vite', 'Svelte', 'Vue'].map((value) => ({ label: value, value }))}
    />
  )
}

export function AutoComplete({ zh }: ExampleProps) {
  return (
    <GlassAutoComplete
      clearable
      options={['React', 'React Native', 'TypeScript', 'Next.js', 'Vite']}
      aria-label={zh ? '技术' : 'Technology'}
      placeholder={zh ? '输入 React' : 'Start typing React'}
    />
  )
}

export function Mentions({ zh }: ExampleProps) {
  return (
    <GlassMentions
      options={['alex', 'mia', 'jordan', 'lin']}
      aria-label={zh ? '评论' : 'Comment'}
      placeholder={zh ? '输入 @ 提及成员' : 'Type @ to mention someone'}
    />
  )
}

export function Checkbox({ zh }: ExampleProps) {
  const [checked, setChecked] = useState([true, false])
  return (
    <GlassSpace vertical size="middle">
      <GlassCheckbox
        indeterminate={checked[0] !== checked[1]}
        checked={checked.every(Boolean)}
        onChange={(v) => setChecked([v, v])}
      >
        {zh ? '全选' : 'Select all'}
      </GlassCheckbox>
      {['React', 'TypeScript'].map((text, i) => (
        <GlassCheckbox
          key={text}
          checked={checked[i]}
          onChange={(v) => setChecked(checked.map((x, j) => (i === j ? v : x)))}
        >
          {text}
        </GlassCheckbox>
      ))}
    </GlassSpace>
  )
}

export function Radio({ zh }: ExampleProps) {
  return (
    <GlassRadioGroup direction="horizontal" defaultValue="a" aria-label={zh ? '保存位置' : 'Destination'}>
      <GlassRadio value="a">{zh ? '本地' : 'Local'}</GlassRadio>
      <GlassRadio value="b">{zh ? '云端' : 'Cloud'}</GlassRadio>
    </GlassRadioGroup>
  )
}

export function RadioGroup() {
  return (
    <GlassRadioGroup defaultValue="Pro" aria-label="Plan">
      {['Free', 'Pro', 'Enterprise'].map((plan) => (
        <GlassRadio key={plan} value={plan} disabled={plan === 'Enterprise'}>
          {plan}
        </GlassRadio>
      ))}
    </GlassRadioGroup>
  )
}

export function Switch({ zh }: ExampleProps) {
  const [enabled, setEnabled] = useState(true)
  return (
    <GlassSpace size="middle">
      <GlassSwitch checked={enabled} onChange={setEnabled} aria-label={zh ? '推送通知' : 'Notifications'} />
      {enabled ? (zh ? '已开启' : 'On') : zh ? '已关闭' : 'Off'}
    </GlassSpace>
  )
}

export function Slider({ zh }: ExampleProps) {
  const [volume, setVolume] = useState(65)
  const [saved, save] = useState(65)
  return (
    <GlassCard flatChildren style={{ width: 390 }}>
      <GlassFlex gap={12} align="center">
        <GlassSlider
          value={volume}
          onChange={setVolume}
          onChangeComplete={save}
          aria-label={zh ? '音量' : 'Volume'}
        />
        <output style={{ minWidth: 48 }}>{volume}%</output>
      </GlassFlex>
      <small>
        {zh ? '已应用的音量' : 'Applied volume'} · {saved}%
      </small>
    </GlassCard>
  )
}

export function Stepper({ zh }: ExampleProps) {
  return <GlassStepper min={1} max={9} defaultValue={2} aria-label={zh ? '人数' : 'Guests'} />
}

export function ColorPicker() {
  return <GlassColorPicker defaultValue="#6b42fc" />
}

export function Rate() {
  return <GlassRate allowHalf defaultValue={3.5} />
}

export function Upload({ zh }: ExampleProps) {
  return (
    <GlassCard flatChildren style={{ width: 420 }}>
      <GlassUpload multiple drag accept="image/*,.pdf" maxSize={5 * 1024 * 1024} maxCount={3} />
      <small style={{ marginTop: 12, display: 'block' }}>
        {zh
          ? '支持图片或 PDF，每个文件不超过 5 MB，最多 3 个。此示例只在本地选择文件。'
          : 'Choose up to three images or PDFs, 5 MB each. Files stay on this device.'}
      </small>
    </GlassCard>
  )
}

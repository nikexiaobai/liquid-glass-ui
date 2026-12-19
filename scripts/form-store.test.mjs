import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createGlassForm, GlassProForm, GlassValidationError } from '../dist/liquid-glass-ui.js'

// Use the same registration and pending-state contract as GlassFormItem.
// Manually resolve async validators so races don't depend on timers or network speed.
function field(form, name, overrides = {}) {
  const key = JSON.stringify(typeof name === 'string' ? name.split('.') : name)
  const calls = []
  const validator = (value, all, signal) => new Promise((resolve) => calls.push({ value, all, signal, resolve }))
  const unmount = form.register(key, () => ({
    name,
    messages: { required: 'Required' },
    rules: [{ validator }],
    ...overrides,
  }))
  return { calls, unmount, validate: () => form.validate(key) }
}

const stale = (promise) =>
  assert.rejects(
    promise,
    (error) => error instanceof GlassValidationError && error.outOfDate && !error.fields.length,
  )

test('a newer validation on the same unchanged field supersedes the previous submit immediately', async () => {
  const form = createGlassForm({ name: 'Alex' })
  const { calls } = field(form, 'name')
  const first = stale(form.validateFields())
  const current = form.validateFields(['name'])
  await first
  assert.equal(calls[0].signal.aborted, true)
  assert.equal(calls[1].signal.aborted, false)
  assert.ok(form.isFieldValidating('name'))
  calls[1].resolve('Already taken')
  await assert.rejects(current, (error) => {
    assert.equal(error.outOfDate, false)
    assert.deepEqual(error.fields, [{ name: 'name', message: 'Already taken' }])
    return true
  })
  calls[0].resolve()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(form.getFieldError('name'), 'Already taken')
  assert.equal(form.isFieldValidating('name'), false)
})

test('a blur check can supersede a completed field while another field still blocks submission', async () => {
  const form = createGlassForm()
  const name = field(form, 'name')
  const email = field(form, 'email')
  const submission = stale(form.validateFields())
  name.calls[0].resolve()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(form.isFieldValidating('name'), false)
  assert.equal(form.isFieldValidating('email'), true)
  const blur = name.validate()
  await submission
  assert.equal(email.calls[0].signal.aborted, true)
  assert.equal(form.isFieldValidating('email'), false)
  email.calls[0].resolve('Old error')
  name.calls[1].resolve('Invalid')
  await blur
  assert.equal(form.getFieldError('name'), 'Invalid')
  assert.equal(form.getFieldError('email'), undefined)
})

test('abort signals stop obsolete work and skip later rules without breaking old callbacks', async () => {
  const form = createGlassForm({ name: 'Alex' })
  let aborted = 0
  const seen = []
  const name = field(form, 'name', {
    rules: [
      {
        validator: (value, all, signal) => {
          assert.equal(value, all.name)
          if (value === 'Alex')
            return new Promise((resolve) => {
              signal.addEventListener(
                'abort',
                () => {
                  aborted++
                  resolve()
                },
                { once: true },
              )
            })
        },
      },
      {
        validator: (value) => {
          seen.push(value)
        },
      },
    ],
  })
  const original = name.validate()
  form.setFieldValue('name', 'Mia')
  await original
  await form.validateFields()
  assert.equal(aborted, 1)
  assert.deepEqual(seen, ['Mia'])
})

test('batch updates run dependent rules once against a coherent value snapshot', async () => {
  const form = createGlassForm({ user: 'Mia', team: 'product' })
  const check = field(form, 'check', { dependencies: ['user', 'team'] })
  form.setFieldsValue({ user: 'Alex', team: 'engineering' })
  assert.equal(check.calls.length, 1)
  assert.deepEqual(check.calls[0].all, { user: 'Alex', team: 'engineering' })
  form.setFieldValue('team', 'design')
  assert.equal(check.calls[0].signal.aborted, true)
  check.calls[0].resolve('Old error')
  check.calls[1].resolve()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(form.getFieldError('check'), undefined)
})

test('validating many synchronous fields publishes only batched status updates', async () => {
  const form = createGlassForm()
  for (let i = 0; i < 200; i++) field(form, 'field' + i, { rules: [{ required: true }] })
  let updates = 0
  const unsubscribe = form.subscribe(() => updates++)
  await assert.rejects(form.validateFields(), (error) => error.fields.length === 200)
  unsubscribe()
  assert.ok(updates > 0 && updates <= 2, String(updates))
})

test('separate field checks are independent and duplicate names are validated once', async () => {
  const form = createGlassForm({ user: { name: 'Alex', email: 'a@example.com' } })
  const name = field(form, 'user.name')
  const email = field(form, ['user', 'email'])
  const a = form.validateFields(['user.name', ['user', 'name']])
  const b = form.validateFields(['user.email'])
  assert.equal(name.calls.length, 1)
  assert.equal(email.calls.length, 1)
  email.calls[0].resolve()
  name.calls[0].resolve()
  assert.deepEqual(await a, await b)
})

test('editing, resetting or setting a server error invalidates an in-flight submission', async () => {
  const form = createGlassForm({ members: [{ name: 'A' }] })
  const path = ['members', 0, 'name']
  const { calls } = field(form, path)
  const initial = stale(form.validateFields())
  form.setFieldValue('members', [{ name: 'B' }])
  await initial
  assert.equal(calls[0].all.members[0].name, 'A')
  assert.equal(form.getFieldValue(path), 'B')
  const second = stale(form.validateFields())
  form.resetFields()
  await second
  assert.equal(form.getFieldValue(path), 'A')
  const third = stale(form.validateFields())
  form.setFieldError(path, 'Server error')
  await third
  assert.ok(calls.every((call) => call.signal.aborted))
  for (const call of calls) call.resolve('Late result')
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(form.getFieldError(path), 'Server error')
  assert.equal(form.isFieldValidating(path), false)
})

test('unmounting, replacing and adding fields invalidate a snapshot of the form', async () => {
  const form = createGlassForm({ name: 'Alex' })
  const old = field(form, 'name')
  const first = stale(form.validateFields())
  old.unmount()
  await first
  assert.equal(old.calls[0].signal.aborted, true)
  const current = field(form, 'name')
  const second = stale(form.validateFields())
  const replacement = field(form, 'name')
  current.unmount()
  await second
  const third = stale(form.validateFields())
  field(form, 'team', { rules: [{ required: true }] })
  await third
  const final = form.validateFields()
  old.calls[0].resolve('Stale')
  current.calls[0].resolve('Stale')
  replacement.calls[0].resolve('Stale')
  replacement.calls[1].resolve()
  await assert.rejects(final, (error) => {
    assert.deepEqual(error.fields, [{ name: 'team', message: 'Required' }])
    return true
  })
  assert.equal(form.getFieldError('name'), undefined)
})

test('ProForm renders labelled glass date, range, time and upload controls when disabled', () => {
  const html = renderToStaticMarkup(
    createElement(GlassProForm, {
      disabled: true,
      fields: ['date', 'range', 'time', 'upload'].map((type) => ({
        name: type,
        label: type,
        type,
        disabled: false,
        required: true,
      })),
    }),
  )
  assert.equal(html.match(/lg-picker__trigger/g)?.length, 3)
  assert.match(html, /type="file"/)
  const buttons = [...html.matchAll(/<button [^>]*aria-labelledby="([^"]+)"[^>]*>/g)]
  assert.equal(buttons.length, 4)
  for (const [button, id] of buttons) {
    assert.match(button, /disabled=""/)
    assert.doesNotMatch(button, /aria-required/)
    const hint = button.match(/aria-describedby="([^"]+)"/)?.[1]
    assert.ok(hint && html.includes('id="' + hint + '"'))
    assert.ok(html.includes('<label id="' + id + '"'))
  }
})

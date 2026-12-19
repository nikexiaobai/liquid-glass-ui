import { useState } from 'react'
import { GlassCalendar, GlassDatePicker, GlassRangePicker, GlassTimePicker } from '../../../src'

type ExampleProps = { zh: boolean }

export function Calendar({ zh }: ExampleProps) {
  const meetings = ['2028-02-08', '2028-02-16', '2028-02-24']
  return (
    <GlassCalendar
      defaultValue="2028-02-29"
      weekStartsOn={1}
      aria-label={zh ? '会议日历' : 'Meeting calendar'}
      cellRender={(date) =>
        meetings.includes(date) && (
          <span
            role="img"
            aria-label={zh ? '有会议' : 'Meeting'}
            title={zh ? '有会议' : 'Meeting'}
            style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor' }}
          />
        )
      }
    />
  )
}

export function DatePicker({ zh }: ExampleProps) {
  const [date, setDate] = useState<string | null>('2028-02-28')
  return (
    <GlassDatePicker
      value={date}
      onChange={setDate}
      placeholder={zh ? '选择工作日' : 'Choose a weekday'}
      min="2028-01-01"
      max="2028-12-31"
      defaultPickerValue="2028-02-01"
      disabledDate={(day) => [0, 6].includes(new Date(day + 'T00:00:00Z').getUTCDay())}
    />
  )
}

export function RangePicker({ zh }: ExampleProps) {
  return (
    <GlassRangePicker
      defaultValue={['2028-02-28', '2028-03-03']}
      aria-label={zh ? '行程日期' : 'Travel dates'}
      minDays={2}
      maxDays={10}
      disabledDate={(day) => day === '2028-02-23'}
    />
  )
}

export function TimePicker({ zh }: ExampleProps) {
  const [time, setTime] = useState<string | null>('09:30:00')
  return (
    <GlassTimePicker
      value={time}
      onChange={setTime}
      placeholder={zh ? '预约时间' : 'Appointment time'}
      min="08:00"
      max="17:45:30"
      minuteStep={15}
      showSeconds
      secondStep={30}
    />
  )
}

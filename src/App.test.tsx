// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.dataset.theme = 'dark'
})
afterEach(() => cleanup())

describe('Dio daily flow', () => {
  it('switches theme and keeps the choice after remount', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(JSON.parse(localStorage.getItem('dio.app.v1')!).theme).toBe('light')
    unmount()
    render(<App />)
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeTruthy()
  })

  it('adds a task, completes it, and shows it under Done', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(container.querySelector('.fab') as HTMLElement)
    const dialog = screen.getByRole('dialog', { name: 'New task' })
    await user.type(within(dialog).getByLabelText('TASK'), 'Write the launch checklist')
    await user.click(within(dialog).getByRole('button', { name: 'Evening' }))
    await user.click(within(dialog).getByRole('button', { name: 'Add task' }))
    const checkbox = screen.getByRole('checkbox', { name: 'Complete: Write the launch checklist' })
    await user.click(checkbox)
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('checkbox', { name: 'Mark incomplete: Write the launch checklist' }).getAttribute('aria-checked')).toBe('true')
  })

  it('opens a full page note editor and saves an entry with its creation date', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(container.querySelector('.bottom-link:nth-child(2)') as HTMLElement)
    await user.click(screen.getByRole('button', { name: 'Add note' }))
    await screen.findByRole('textbox', { name: 'Note title' })
    expect(container.querySelector('.note-editor')).toBeTruthy()
    expect(container.querySelector('.modal-scrim')).toBeNull()
    await user.type(screen.getByRole('textbox', { name: 'Note title' }), 'Launch ideas')
    await user.click(screen.getByRole('button', { name: /Save note/ }))
    expect(screen.getByRole('button', { name: /Launch ideas.*Created/i })).toBeTruthy()
  })

  it('uses the selected date and default period when creating a task', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(container.querySelector('.sidebar-link:nth-child(3)') as HTMLElement)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Default time of day' }), 'evening')
    await user.click(container.querySelector('.sidebar-link:nth-child(1)') as HTMLElement)
    await user.click(container.querySelector('.fab') as HTMLElement)
    const dialog = screen.getByRole('dialog', { name: 'New task' })
    expect(within(dialog).getByRole('button', { name: 'Evening' }).getAttribute('aria-pressed')).toBe('true')
    await user.type(within(dialog).getByLabelText('TASK'), 'Pick up a parcel')
    fireEvent.change(within(dialog).getByLabelText('Pick due date'), { target: { value: '2030-05-12' } })
    await user.click(within(dialog).getByRole('button', { name: 'Add task' }))
    expect(JSON.parse(localStorage.getItem('dio.app.v1')!).tasks[0].dueDate).toBe('2030-05-12')
  })
})

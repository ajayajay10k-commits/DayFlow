import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { HabitForm } from './HabitForm.jsx'

describe('HabitForm', () => {
  it('submits a new habit with its selected category', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<HabitForm onSave={onSave} onClose={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Habit name'), { target: { value: 'Read for ten minutes' } })
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Learning and education' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create habit' }))

    await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Read for ten minutes',
      category: 'Learning and education',
    })))
  })
})

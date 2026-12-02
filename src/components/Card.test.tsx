import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Card } from './Card'

describe('Card', () => {
  it('renders its title and children', () => {
    const { container } = render(
      <Card title="Total volume">
        <p>$1,234.00</p>
      </Card>,
    )
    expect(container.textContent).toContain('Total volume')
    expect(container.textContent).toContain('$1,234.00')
  })
})

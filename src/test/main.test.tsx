import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'

test('浅草の物件マップを表示する', async () => {
  document.body.innerHTML = '<div id="root"></div>'

  let importError: unknown
  try {
    const modulePath = '../main'
    await import(modulePath)
  } catch (error) {
    importError = error
  }

  expect(importError).toBeUndefined()
  expect(await screen.findByRole('heading', { name: '浅草の住まいを探す' }))
    .toBeInTheDocument()
})

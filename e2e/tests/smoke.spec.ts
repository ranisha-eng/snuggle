import { test, expect } from '../fixtures/test'

test('TC-SMOKE-001 app opens and connects to the backend @smoke', async ({ homePage, loginPage }) => {
  await homePage.open()
  await expect(loginPage.backendStatus).toHaveText('Backend is connected')
})

import { type APIRequestContext, expect } from '@playwright/test'
import { API_URL } from '../playwright.config'

export type Email = { to: string; subject: string; body: string }

/** Every email the test backend has "sent" in this test. */
export async function readEmails(request: APIRequestContext): Promise<Email[]> {
  const response = await request.get(`${API_URL}/test/emails`)
  return response.json()
}

/** Waits for a reset email, then returns the path of its link. */
export async function resetLinkFor(request: APIRequestContext, address: string): Promise<string> {
  let path: string | undefined
  await expect(async () => {
    const email = (await readEmails(request)).findLast((item) => item.to === address)
    path = email?.body.match(/\/reset-password#token=\S+/)?.[0]
    expect(path, `reset email for ${address}`).toBeTruthy()
  }).toPass({ timeout: 5000 })
  return path!
}

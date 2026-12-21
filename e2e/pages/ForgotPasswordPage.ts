import type { Page } from '@playwright/test'

export class ForgotPasswordPage {
  readonly email
  readonly submit
  readonly sentMessage

  constructor(private readonly page: Page) {
    this.email = page.getByTestId('forgot-email')
    this.submit = page.getByTestId('forgot-submit')
    this.sentMessage = page.getByTestId('forgot-sent')
  }

  async open() {
    await this.page.goto('/forgot-password')
  }

  async askForLink(email: string) {
    await this.email.fill(email)
    await this.submit.click()
  }
}

import type { Page } from '@playwright/test'

export class ResetPasswordPage {
  readonly password
  readonly submit
  readonly passwordError
  readonly formError
  readonly requestNewLink

  constructor(private readonly page: Page) {
    this.password = page.getByTestId('reset-password')
    this.submit = page.getByTestId('reset-submit')
    this.passwordError = page.getByTestId('reset-password-error')
    this.formError = page.getByTestId('form-error')
    this.requestNewLink = page.getByTestId('reset-to-forgot')
  }

  /** Opens the path from the email, such as /reset-password#token=... */
  async open(path: string) {
    await this.page.goto(path)
  }

  async choosePassword(password: string) {
    await this.password.fill(password)
    await this.submit.click()
  }
}

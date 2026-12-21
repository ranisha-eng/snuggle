import type { Page } from '@playwright/test'

export class LoginPage {
  readonly email
  readonly password
  readonly submit
  readonly emailError
  readonly passwordError
  readonly formError
  readonly backendStatus

  constructor(private readonly page: Page) {
    this.email = page.getByTestId('login-email')
    this.password = page.getByTestId('login-password')
    this.submit = page.getByTestId('login-submit')
    this.emailError = page.getByTestId('login-email-error')
    this.passwordError = page.getByTestId('login-password-error')
    this.formError = page.getByTestId('form-error')
    this.backendStatus = page.getByTestId('backend-status')
  }

  async open() {
    await this.page.goto('/login')
  }

  async logIn(email: string, password: string) {
    await this.email.fill(email)
    await this.password.fill(password)
    await this.submit.click()
  }
}

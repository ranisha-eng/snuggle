import type { Page } from '@playwright/test'

export class SignupPage {
  readonly name
  readonly email
  readonly password
  readonly submit
  readonly emailError
  readonly passwordError

  constructor(private readonly page: Page) {
    this.name = page.getByTestId('signup-name')
    this.email = page.getByTestId('signup-email')
    this.password = page.getByTestId('signup-password')
    this.submit = page.getByTestId('signup-submit')
    this.emailError = page.getByTestId('signup-email-error')
    this.passwordError = page.getByTestId('signup-password-error')
  }

  async open() {
    await this.page.goto('/signup')
  }

  async signUp(name: string, email: string, password: string) {
    await this.name.fill(name)
    await this.email.fill(email)
    await this.password.fill(password)
    await this.submit.click()
  }
}

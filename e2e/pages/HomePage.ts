import type { Page } from '@playwright/test'

export class HomePage {
  readonly welcome
  readonly logout

  constructor(private readonly page: Page) {
    this.welcome = page.getByTestId('home-welcome')
    this.logout = page.getByTestId('logout')
  }

  async open() {
    await this.page.goto('/')
  }
}

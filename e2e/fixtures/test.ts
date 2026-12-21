// Import test and expect from this file, not from @playwright/test.
import { test as base, expect } from '@playwright/test'
import { API_URL } from '../playwright.config'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'
import { ResetPasswordPage } from '../pages/ResetPasswordPage'
import { SignupPage } from '../pages/SignupPage'

type SampleUser = { email: string; password: string }

type Fixtures = {
  cleanData: void
  sampleUser: SampleUser
  loginPage: LoginPage
  signupPage: SignupPage
  forgotPasswordPage: ForgotPasswordPage
  resetPasswordPage: ResetPasswordPage
  homePage: HomePage
}

export const test = base.extend<Fixtures>({
  // Runs before every test, so no test depends on another one.
  cleanData: [
    async ({ request }, use) => {
      const response = await request.post(`${API_URL}/test/reset`)
      expect(response.ok(), 'test data was reset').toBeTruthy()
      await use()
    },
    { auto: true },
  ],

  // Ask for sampleUser in a test to have an account (named Sam) ready to log in.
  sampleUser: async ({ request, cleanData: _ }, use) => {
    const response = await request.post(`${API_URL}/test/seed`)
    expect(response.ok(), 'sample data was added').toBeTruthy()
    await use(await response.json())
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  signupPage: async ({ page }, use) => use(new SignupPage(page)),
  forgotPasswordPage: async ({ page }, use) => use(new ForgotPasswordPage(page)),
  resetPasswordPage: async ({ page }, use) => use(new ResetPasswordPage(page)),
  homePage: async ({ page }, use) => use(new HomePage(page)),
})

export { expect }

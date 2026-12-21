// Import test and expect from this file, not from @playwright/test.
import { test as base, expect } from '@playwright/test'
import { API_URL } from '../playwright.config'
import { AddPetPage } from '../pages/AddPetPage'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'
import { PetsPage } from '../pages/PetsPage'
import { ResetPasswordPage } from '../pages/ResetPasswordPage'
import { SignupPage } from '../pages/SignupPage'

type SampleUser = { email: string; password: string }

type Fixtures = {
  cleanData: void
  sampleUser: SampleUser
  loggedIn: void
  loginPage: LoginPage
  signupPage: SignupPage
  forgotPasswordPage: ForgotPasswordPage
  resetPasswordPage: ResetPasswordPage
  homePage: HomePage
  petsPage: PetsPage
  addPetPage: AddPetPage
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

  // Ask for loggedIn to start as Sam, with pets Bruno, Misty and Coco (archived).
  loggedIn: async ({ page, sampleUser }, use) => {
    const response = await page.request.post('/api/auth/login', { data: sampleUser })
    expect(response.ok(), 'sample user logged in').toBeTruthy()
    await use()
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  signupPage: async ({ page }, use) => use(new SignupPage(page)),
  forgotPasswordPage: async ({ page }, use) => use(new ForgotPasswordPage(page)),
  resetPasswordPage: async ({ page }, use) => use(new ResetPasswordPage(page)),
  homePage: async ({ page }, use) => use(new HomePage(page)),
  petsPage: async ({ page }, use) => use(new PetsPage(page)),
  addPetPage: async ({ page }, use) => use(new AddPetPage(page)),
})

export { expect }

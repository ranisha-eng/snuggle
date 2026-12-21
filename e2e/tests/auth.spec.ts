import { test, expect } from '../fixtures/test'

test.describe('Accounts @regression', () => {
  test('TC-AUTH-001 a visitor who is not logged in is sent to log in', async ({ page, homePage, loginPage }) => {
    await homePage.open()
    await expect(page).toHaveURL('/login')
    await expect(loginPage.email).toBeVisible()
  })

  test('TC-AUTH-002 an empty log in form shows an error on each field', async ({ loginPage }) => {
    await loginPage.open()
    await loginPage.submit.click()
    await expect(loginPage.emailError).toHaveText('Enter a valid email')
    await expect(loginPage.passwordError).toHaveText('Enter your password')
  })

  test('TC-AUTH-003 sign up refuses a 7-character password', async ({ page, signupPage }) => {
    await signupPage.open()
    await signupPage.signUp('Asha', 'asha@example.com', '1234567')
    await expect(signupPage.passwordError).toHaveText('Use at least 8 characters')
    await expect(page).toHaveURL('/signup')
  })

  test('TC-AUTH-004 sign up with 8 characters logs in and survives a refresh', async ({ page, signupPage, addPetPage, homePage }) => {
    await signupPage.open()
    await signupPage.signUp('Asha', 'asha@example.com', '12345678')
    await expect(addPetPage.step).toBeVisible()

    await page.reload()
    await expect(addPetPage.step).toBeVisible()
    await homePage.open()
    await expect(homePage.welcome).toHaveText('Welcome, Asha')
  })

  test('TC-AUTH-005 sign up refuses an email that is already used', async ({ signupPage, sampleUser }) => {
    await signupPage.open()
    await signupPage.signUp('Another Sam', sampleUser.email.toUpperCase(), '12345678')
    await expect(signupPage.emailError).toHaveText('An account with this email already exists')
  })

  test('TC-AUTH-006 a wrong password is refused, then the right one works', async ({ loginPage, homePage, sampleUser }) => {
    await loginPage.open()
    await loginPage.logIn(sampleUser.email, 'wrong-password')
    await expect(loginPage.formError).toHaveText('Email or password is incorrect')

    await loginPage.logIn(sampleUser.email, sampleUser.password)
    await expect(homePage.welcome).toHaveText('Welcome, Sam')
  })

  test('TC-AUTH-007 a logged-in user skips the log in page', async ({ page, loginPage, homePage, sampleUser }) => {
    await loginPage.open()
    await loginPage.logIn(sampleUser.email, sampleUser.password)
    await expect(homePage.welcome).toBeVisible()

    await loginPage.open()
    await expect(homePage.welcome).toBeVisible()
    await expect(page).toHaveURL('/')
  })

  test('TC-AUTH-008 logging out ends the session', async ({ page, loginPage, homePage, sampleUser }) => {
    await loginPage.open()
    await loginPage.logIn(sampleUser.email, sampleUser.password)
    await homePage.logout.click()
    await expect(page).toHaveURL('/login')

    await homePage.open()
    await expect(page).toHaveURL('/login')
    await expect(loginPage.email).toBeVisible()
  })

  test('TC-AUTH-009 a clear message appears when the backend cannot be reached', async ({ page, loginPage, sampleUser }) => {
    await loginPage.open()
    await expect(loginPage.backendStatus).toHaveText('Backend is connected')

    await page.route('**/api/**', (route) => route.abort())
    await loginPage.logIn(sampleUser.email, sampleUser.password)
    await expect(loginPage.formError).toHaveText('Could not reach Snuggle. Check your connection and try again.')
  })
})

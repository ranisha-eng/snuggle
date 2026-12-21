import { readEmails, resetLinkFor } from '../fixtures/emails'
import { test, expect } from '../fixtures/test'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'

const SENT = /If an account exists for this email, we have sent a reset link/

test.describe('Forgot password @regression', () => {
  test('TC-AUTH-010 reset a forgotten password from the log in page', async ({
    page, request, sampleUser, loginPage, forgotPasswordPage, resetPasswordPage, homePage,
  }) => {
    await loginPage.open()
    await loginPage.forgotPassword.click()
    await forgotPasswordPage.askForLink(sampleUser.email)
    await expect(forgotPasswordPage.sentMessage).toHaveText(SENT)

    await resetPasswordPage.open(await resetLinkFor(request, sampleUser.email))
    await resetPasswordPage.choosePassword('1234567')
    await expect(resetPasswordPage.passwordError).toHaveText('Use at least 8 characters')
    await resetPasswordPage.choosePassword('brand-new-password')
    await expect(page).toHaveURL('/login')
    await expect(loginPage.notice).toHaveText('Password updated')

    await loginPage.logIn(sampleUser.email, sampleUser.password)
    await expect(loginPage.formError).toHaveText('Email or password is incorrect')
    await loginPage.logIn(sampleUser.email, 'brand-new-password')
    await expect(homePage.welcome).toHaveText('Welcome, Sam')
  })

  test('TC-AUTH-011 a used link is refused and offers a new one', async ({
    page, request, sampleUser, loginPage, forgotPasswordPage, resetPasswordPage,
  }) => {
    await forgotPasswordPage.open()
    await forgotPasswordPage.askForLink(sampleUser.email)
    const link = await resetLinkFor(request, sampleUser.email)
    await resetPasswordPage.open(link)
    await resetPasswordPage.choosePassword('brand-new-password')
    await expect(loginPage.notice).toBeVisible()

    await resetPasswordPage.open(link)
    await resetPasswordPage.choosePassword('another-password')
    await expect(resetPasswordPage.formError).toHaveText('This link is invalid or has expired')
    await resetPasswordPage.requestNewLink.click()
    await expect(page).toHaveURL('/forgot-password')
  })

  test('TC-AUTH-012 an unknown email shows the same message and sends nothing', async ({
    request, forgotPasswordPage,
  }) => {
    await forgotPasswordPage.open()
    await forgotPasswordPage.askForLink('nobody@example.com')
    await expect(forgotPasswordPage.sentMessage).toHaveText(SENT)
    expect(await readEmails(request)).toEqual([])
  })

  test('TC-AUTH-013 a reset logs out other browsers', async ({
    browser, request, sampleUser, loginPage, forgotPasswordPage, resetPasswordPage,
  }) => {
    const otherBrowser = await browser.newContext()
    const otherPage = await otherBrowser.newPage()
    const otherLogin = new LoginPage(otherPage)
    await otherLogin.open()
    await otherLogin.logIn(sampleUser.email, sampleUser.password)
    await expect(new HomePage(otherPage).welcome).toBeVisible()

    await forgotPasswordPage.open()
    await forgotPasswordPage.askForLink(sampleUser.email)
    await resetPasswordPage.open(await resetLinkFor(request, sampleUser.email))
    await resetPasswordPage.choosePassword('brand-new-password')
    await expect(loginPage.notice).toBeVisible()

    await otherPage.reload()
    await expect(otherPage).toHaveURL('/login')
    await otherBrowser.close()
  })

  test('TC-AUTH-014 a reset link works while logged in, and logs out', async ({
    page, request, sampleUser, loginPage, homePage, forgotPasswordPage, resetPasswordPage,
  }) => {
    await forgotPasswordPage.open()
    await forgotPasswordPage.askForLink(sampleUser.email)
    const link = await resetLinkFor(request, sampleUser.email)
    await loginPage.open()
    await loginPage.logIn(sampleUser.email, sampleUser.password)
    await expect(homePage.welcome).toBeVisible()

    await resetPasswordPage.open(link)
    await resetPasswordPage.choosePassword('brand-new-password')
    await expect(loginPage.notice).toHaveText('Password updated')
    await homePage.open()
    await expect(page).toHaveURL('/login')
  })
})

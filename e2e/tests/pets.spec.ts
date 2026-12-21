import { test, expect } from '../fixtures/test'

test.describe('Pets @regression', () => {
  test('TC-PET-001 a new user is guided to add a first pet', async ({ page, signupPage, addPetPage, petsPage }) => {
    await page.clock.setFixedTime('2026-12-10T10:00:00')
    await signupPage.open()
    await signupPage.signUp('Asha', 'asha@example.com', '12345678')
    await expect(page).toHaveURL('/add-pet')
    await expect(addPetPage.step).toHaveText('Step 1 of 2')

    await addPetPage.breed.fill('Beagle')
    await addPetPage.birthDate.fill('2024-12-11')
    await addPetPage.gender.selectOption('Female')
    await addPetPage.fillBasics('Luna', 'Dog')
    await expect(addPetPage.step).toHaveText('Step 2 of 2')
    await addPetPage.microchip.fill('123456789012345')
    await addPetPage.allergies.fill('Chicken')
    await addPetPage.bloodGroup.selectOption('DEA 1.1+')
    await addPetPage.save.click()
    await expect(addPetPage.done).toHaveText('Luna has been added')

    await addPetPage.toPets.click()
    await expect(petsPage.activeNames).toHaveText(['Luna'])
    await expect(petsPage.details('Luna')).toHaveText('Beagle · Female · 1 year old')

    const saved = await (await page.request.get('/api/pets')).json()
    expect(saved[0]).toMatchObject({
      microchip: '123456789012345',
      allergies: 'Chicken',
      blood_group: 'DEA 1.1+',
      birth_date: '2024-12-11',
    })
  })

  test('TC-PET-002 name and species are required, and a future birth date is refused', async ({ page, loggedIn: _, addPetPage }) => {
    await page.clock.setFixedTime('2026-12-10T10:00:00')
    await addPetPage.open()
    await addPetPage.birthDate.fill('2026-12-11')
    await addPetPage.next.click()
    await expect(addPetPage.nameError).toHaveText("Enter your pet's name")
    await expect(addPetPage.speciesError).toHaveText('Choose a species')
    await expect(addPetPage.birthDateError).toHaveText('The birth date cannot be in the future')
    await expect(addPetPage.step).toHaveText('Step 1 of 2')
  })

  test('TC-PET-003 health basics can be skipped, even with a wrong value typed in', async ({ loggedIn: _, addPetPage, petsPage }) => {
    await addPetPage.open()
    await addPetPage.fillBasics('Rex', 'Dog')
    await addPetPage.microchip.fill('123')
    await addPetPage.skip.click()
    await expect(addPetPage.done).toHaveText('Rex has been added')
    await addPetPage.toPets.click()
    await expect(petsPage.activeNames).toHaveText(['Bruno', 'Misty', 'Rex'])
  })

  test('TC-PET-004 a wrong microchip is refused, and going back keeps the answers', async ({ loggedIn: _, addPetPage }) => {
    await addPetPage.open()
    await addPetPage.fillBasics('Rex', 'Dog')
    await addPetPage.microchip.fill('123')
    await addPetPage.save.click()
    await expect(addPetPage.microchipError).toHaveText('Enter the 15 digits of the microchip number')

    await addPetPage.back.click()
    await expect(addPetPage.name).toHaveValue('Rex')
    await expect(addPetPage.species).toHaveValue('Dog')
    await addPetPage.next.click()
    await expect(addPetPage.microchip).toHaveValue('123')
  })

  test('TC-PET-005 search by name or breed, and filter by species', async ({ loggedIn: _, petsPage }) => {
    await petsPage.open()
    await expect(petsPage.activeNames).toHaveText(['Bruno', 'Misty'])

    await petsPage.search.fill('bru')
    await expect(petsPage.activeNames).toHaveText(['Bruno'])
    await petsPage.search.fill('siam')
    await expect(petsPage.activeNames).toHaveText(['Misty'])
    await petsPage.species.selectOption('Dog')
    await expect(petsPage.empty).toHaveText('No pets match your search.')
    await petsPage.search.fill('')
    await expect(petsPage.activeNames).toHaveText(['Bruno'])
  })

  test('TC-PET-006 restore an archived pet', async ({ loggedIn: _, petsPage }) => {
    await petsPage.open()
    await expect(petsPage.archivedNames).toHaveText(['Coco'])
    await petsPage.restore('Coco')
    await expect(petsPage.activeNames).toHaveText(['Bruno', 'Coco', 'Misty'])
    await expect(petsPage.archivedNames).toHaveCount(0)
  })

  test('TC-PET-007 deleting an archived pet asks first', async ({ page, loggedIn: _, petsPage }) => {
    await petsPage.open()
    await petsPage.askToDelete('Coco')
    await expect(petsPage.confirmDialog).toContainText('Delete Coco?')
    await petsPage.confirmCancel.click()
    await expect(petsPage.confirmDialog).toHaveCount(0)
    await expect(petsPage.archivedNames).toHaveText(['Coco'])

    await petsPage.askToDelete('Coco')
    await petsPage.confirmYes.click()
    await expect(petsPage.archivedNames).toHaveCount(0)
    await page.reload()
    await expect(petsPage.activeNames).toHaveText(['Bruno', 'Misty'])
    await expect(petsPage.archivedNames).toHaveCount(0)
  })

  test('TC-PET-008 an account with no pets is invited to add one', async ({ page, signupPage, addPetPage, petsPage }) => {
    await signupPage.open()
    await signupPage.signUp('Asha', 'asha@example.com', '12345678')
    await expect(addPetPage.step).toBeVisible()
    await petsPage.open()
    await expect(petsPage.empty).toContainText('No pets yet.')
    await petsPage.empty.getByRole('link').click()
    await expect(page).toHaveURL('/add-pet')
  })

  test('TC-AUTH-015 a login that ends while using the app leads to log in', async ({ page, loggedIn: _, petsPage, loginPage }) => {
    await petsPage.open()
    await expect(petsPage.activeNames).toHaveText(['Bruno', 'Misty'])
    await page.context().clearCookies()
    await petsPage.search.fill('bruno')
    await expect(loginPage.email).toBeVisible()
    await expect(page).toHaveURL('/login')
  })
})

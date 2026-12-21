import type { Page } from '@playwright/test'

export class AddPetPage {
  readonly step
  readonly name
  readonly nameError
  readonly species
  readonly speciesError
  readonly breed
  readonly birthDate
  readonly birthDateError
  readonly gender
  readonly next
  readonly microchip
  readonly microchipError
  readonly allergies
  readonly bloodGroup
  readonly save
  readonly skip
  readonly back
  readonly done
  readonly toPets

  constructor(private readonly page: Page) {
    this.step = page.getByTestId('add-pet-step')
    this.name = page.getByTestId('pet-name-input')
    this.nameError = page.getByTestId('pet-name-input-error')
    this.species = page.getByTestId('pet-species')
    this.speciesError = page.getByTestId('pet-species-error')
    this.breed = page.getByTestId('pet-breed')
    this.birthDate = page.getByTestId('pet-birth-date')
    this.birthDateError = page.getByTestId('pet-birth-date-error')
    this.gender = page.getByTestId('pet-gender')
    this.next = page.getByTestId('add-pet-next')
    this.microchip = page.getByTestId('pet-microchip')
    this.microchipError = page.getByTestId('pet-microchip-error')
    this.allergies = page.getByTestId('pet-allergies')
    this.bloodGroup = page.getByTestId('pet-blood-group')
    this.save = page.getByTestId('add-pet-save')
    this.skip = page.getByTestId('add-pet-skip')
    this.back = page.getByTestId('add-pet-back')
    this.done = page.getByTestId('add-pet-done')
    this.toPets = page.getByTestId('add-pet-to-pets')
  }

  async open() {
    await this.page.goto('/add-pet')
  }

  /** Fills the required fields and moves to step 2. */
  async fillBasics(name: string, species: string) {
    await this.name.fill(name)
    await this.species.selectOption(species)
    await this.next.click()
  }
}

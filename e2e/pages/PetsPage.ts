import type { Page } from '@playwright/test'

export class PetsPage {
  readonly search
  readonly species
  readonly activeNames
  readonly archivedNames
  readonly empty
  readonly confirmDialog
  readonly confirmYes
  readonly confirmCancel

  constructor(private readonly page: Page) {
    this.search = page.getByTestId('pets-search')
    this.species = page.getByTestId('pets-species')
    this.activeNames = page.getByTestId('pets-active').getByTestId('pet-name')
    this.archivedNames = page.getByTestId('pets-archived').getByTestId('pet-name')
    this.empty = page.getByTestId('pets-empty')
    this.confirmDialog = page.getByTestId('confirm-dialog')
    this.confirmYes = page.getByTestId('confirm-yes')
    this.confirmCancel = page.getByTestId('confirm-cancel')
  }

  async open() {
    await this.page.goto('/pets')
  }

  card(name: string) {
    return this.page
      .getByTestId('pet-card')
      .filter({ has: this.page.getByTestId('pet-name').getByText(name, { exact: true }) })
  }

  details(name: string) {
    return this.card(name).getByTestId('pet-details')
  }

  async restore(name: string) {
    await this.card(name).getByTestId('pet-restore').click()
  }

  async askToDelete(name: string) {
    await this.card(name).getByTestId('pet-delete').click()
  }
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { type Pet, SPECIES, type Species, useDeletePet, usePets, useRestorePet } from '../api/pets'
import ConfirmDialog from '../components/ConfirmDialog'
import { useDebounced } from '../hooks/useDebounced'
import { ageText } from '../lib/age'

const ICONS: Record<Species, string> = { Dog: '🐶', Cat: '🐱', Other: '🐾' }

function PetSummary({ pet }: { pet: Pet }) {
  const details = [
    pet.breed ?? pet.species,
    pet.gender,
    pet.birth_date && ageText(pet.birth_date),
  ].filter(Boolean)

  return (
    <div className="flex min-w-0 items-center gap-4">
      <span aria-hidden="true" className="rounded-full bg-teal-50 p-3 text-2xl">
        {ICONS[pet.species]}
      </span>
      <div className="min-w-0">
        <h3 data-testid="pet-name" className="truncate text-lg font-semibold">
          {pet.name}
        </h3>
        <p data-testid="pet-details" className="text-sm text-slate-600">
          {details.join(' · ')}
        </p>
      </div>
    </div>
  )
}

export default function Pets() {
  const [searchText, setSearchText] = useState('')
  const [species, setSpecies] = useState<Species | ''>('')
  const search = useDebounced(searchText)
  const pets = usePets({ search, species })
  const isFiltered = search.trim() !== '' || species !== ''

  return (
    <>
      <h1 className="text-3xl font-bold">Pets</h1>
      <div className="mt-6 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search by name or breed"
          placeholder="Search by name or breed"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          data-testid="pets-search"
          className="min-w-0 flex-1 rounded-lg border border-slate-400 bg-white px-3 py-2 sm:max-w-xs"
        />
        <select
          aria-label="Species"
          value={species}
          onChange={(event) => setSpecies(event.target.value as Species | '')}
          data-testid="pets-species"
          className="rounded-lg border border-slate-400 bg-white px-3 py-2"
        >
          <option value="">All species</option>
          {SPECIES.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>

      {pets.isPending && <p className="mt-6">Loading...</p>}
      {pets.error && (
        <p role="alert" className="mt-6 text-red-700">
          {pets.error.message}
        </p>
      )}
      {pets.data?.length === 0 && (
        <p data-testid="pets-empty" className="mt-6 text-slate-600">
          {isFiltered ? (
            'No pets match your search.'
          ) : (
            <>
              No pets yet.{' '}
              <Link to="/add-pet" className="text-teal-700 underline">
                Add your first pet
              </Link>
            </>
          )}
        </p>
      )}
      <ul data-testid="pets-active" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {pets.data?.map((pet) => (
          <li key={pet.id} data-testid="pet-card" className="rounded-xl border border-slate-200 bg-white p-4">
            <PetSummary pet={pet} />
          </li>
        ))}
      </ul>
      <ArchivedPets />
    </>
  )
}

function ArchivedPets() {
  const { data: pets = [], error } = usePets({ archived: true })
  const restore = useRestorePet()
  const remove = useDeletePet()
  const [deleting, setDeleting] = useState<Pet | null>(null)

  if (error) {
    return (
      <p role="alert" className="mt-10 text-red-700">
        {error.message}
      </p>
    )
  }
  if (pets.length === 0) return null

  return (
    <section aria-labelledby="archived-title" className="mt-10">
      <h2 id="archived-title" className="text-xl font-semibold">
        Archived
      </h2>
      {restore.error && (
        <p role="alert" className="mt-2 text-red-700">
          {restore.error.message}
        </p>
      )}
      <ul data-testid="pets-archived" className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {pets.map((pet) => (
          <li key={pet.id} data-testid="pet-card" className="rounded-xl border border-slate-200 bg-white p-4">
            <PetSummary pet={pet} />
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => restore.mutate(pet.id)}
                disabled={restore.isPending}
                aria-label={`Restore ${pet.name}`}
                data-testid="pet-restore"
                className="rounded-lg border border-slate-400 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-60"
              >
                Restore
              </button>
              <button
                type="button"
                onClick={() => {
                  remove.reset()
                  setDeleting(pet)
                }}
                aria-label={`Delete ${pet.name}`}
                data-testid="pet-delete"
                className="rounded-lg px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          confirmLabel="Delete"
          busy={remove.isPending}
          error={remove.error?.message}
          onCancel={() => setDeleting(null)}
          onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        >
          This removes {deleting.name} and everything saved about them. It cannot be undone.
        </ConfirmDialog>
      )}
    </section>
  )
}

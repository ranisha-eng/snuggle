import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { request } from './client'

// The backend allows the same values in schemas.py. Change both together.
export const SPECIES = ['Dog', 'Cat', 'Other'] as const
export const GENDERS = ['Male', 'Female'] as const
export const BLOOD_GROUPS = ['Unknown', 'DEA 1.1+', 'DEA 1.1-', 'Type A', 'Type B'] as const

export type Species = (typeof SPECIES)[number]
export type Gender = (typeof GENDERS)[number]
export type BloodGroup = (typeof BLOOD_GROUPS)[number]

export type PetInput = {
  name: string
  species: Species
  breed: string | null
  birth_date: string | null
  gender: Gender | null
  blood_group: BloodGroup
  allergies: string | null
  microchip: string | null
}
export type Pet = PetInput & { id: number; archived: boolean }
export type PetFilters = { search?: string; species?: Species | ''; archived?: boolean }

export function usePets({ search = '', species = '', archived = false }: PetFilters = {}) {
  const params = new URLSearchParams({ archived: String(archived) })
  if (search.trim()) params.set('search', search.trim())
  if (species) params.set('species', species)
  const query = params.toString()

  return useQuery({
    queryKey: ['pets', query],
    queryFn: () => request<Pet[]>(`/pets?${query}`),
    placeholderData: keepPreviousData, // keep showing the old list while a new one loads
  })
}

/** A change to pets. Every pet list on screen reloads afterwards. */
function usePetChange<Input, Result>(change: (input: Input) => Promise<Result>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: change,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pets'] }),
  })
}

export const useAddPet = () =>
  usePetChange((input: PetInput) => request<Pet>('/pets', 'POST', input))
export const useRestorePet = () =>
  usePetChange((id: number) => request<Pet>(`/pets/${id}/restore`, 'POST'))
export const useDeletePet = () =>
  usePetChange((id: number) => request<void>(`/pets/${id}`, 'DELETE'))

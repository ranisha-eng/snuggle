import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { ApiError } from '../api/client'
import { showApiError } from '../api/formErrors'
import { BLOOD_GROUPS, GENDERS, type Pet, SPECIES, useAddPet } from '../api/pets'
import FormSubmit from '../components/FormSubmit'
import SelectField from '../components/SelectField'
import TextField from '../components/TextField'
import { todayText } from '../lib/age'

// The backend checks the same rules in schemas.py. Change both together.
const schema = z.object({
  name: z.string().trim().min(1, "Enter your pet's name").max(100, 'Use 100 characters or fewer'),
  species: z.enum(SPECIES, 'Choose a species'),
  breed: z.string().trim().max(100, 'Use 100 characters or fewer'),
  birth_date: z.string().refine((date) => date <= todayText(), 'The birth date cannot be in the future'),
  gender: z.enum([...GENDERS, '']),
  microchip: z.string().trim().regex(/^(\d{15})?$/, 'Enter the 15 digits of the microchip number'),
  allergies: z.string().trim().max(1000, 'Use 1000 characters or fewer'),
  blood_group: z.enum(BLOOD_GROUPS),
})
type PetFormInput = z.input<typeof schema>
type PetForm = z.output<typeof schema>

const BASICS = ['name', 'species', 'breed', 'birth_date', 'gender'] as const
const HEALTH = ['microchip', 'allergies', 'blood_group'] as const

export default function AddPet() {
  const [added, setAdded] = useState<Pet | null>(null)

  if (added) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6">
        <h1 role="status" data-testid="add-pet-done" className="text-xl font-semibold">
          {added.name} has been added
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link
            to="/pets"
            data-testid="add-pet-to-pets"
            className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
          >
            See your pets
          </Link>
          <button
            type="button"
            onClick={() => setAdded(null)}
            data-testid="add-pet-another"
            className="text-teal-700 underline"
          >
            Add another pet
          </button>
        </div>
      </div>
    )
  }
  return <Wizard onAdded={setAdded} />
}

function Wizard({ onAdded }: { onAdded: (pet: Pet) => void }) {
  const [step, setStep] = useState<1 | 2>(1)
  const addPet = useAddPet()
  const { register, trigger, handleSubmit, setError, resetField, formState } = useForm<
    PetFormInput,
    unknown,
    PetForm
  >({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      breed: '',
      birth_date: '',
      gender: '',
      microchip: '',
      allergies: '',
      blood_group: 'Unknown',
    },
  })
  const { errors } = formState

  const save = handleSubmit((values) =>
    addPet.mutate(
      {
        ...values,
        breed: values.breed || null,
        birth_date: values.birth_date || null,
        gender: values.gender || null,
        microchip: values.microchip || null,
        allergies: values.allergies || null,
      },
      {
        onSuccess: onAdded,
        onError: (error) => {
          // Go back to the first step if that is where the problem is.
          if (error instanceof ApiError && BASICS.some((field) => error.fields[field])) setStep(1)
          showApiError(error, [...BASICS, ...HEALTH], setError)
        },
      },
    ),
  )

  async function next() {
    if (await trigger(BASICS, { shouldFocus: true })) setStep(2)
  }

  function skipHealth() {
    HEALTH.forEach((field) => resetField(field))
    void save()
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6">
      <p data-testid="add-pet-step" className="text-sm text-slate-600">
        Step {step} of 2
      </p>
      <h1 className="mb-4 text-xl font-semibold">{step === 1 ? 'Add a pet' : 'Health basics'}</h1>
      <form
        noValidate
        onSubmit={(event) => {
          if (step === 2) return save(event)
          event.preventDefault()
          void next()
        }}
      >
        {step === 1 ? (
          <div key="basics">
            <TextField label="Name" testId="pet-name-input" error={errors.name?.message} {...register('name')} />
            <SelectField
              label="Species"
              testId="pet-species"
              options={SPECIES}
              emptyLabel="Choose"
              error={errors.species?.message}
              {...register('species')}
            />
            <TextField
              label="Breed (optional)"
              testId="pet-breed"
              error={errors.breed?.message}
              {...register('breed')}
            />
            <TextField
              label="Birth date (optional)"
              type="date"
              max={todayText()}
              testId="pet-birth-date"
              error={errors.birth_date?.message}
              {...register('birth_date')}
            />
            <SelectField
              label="Gender (optional)"
              testId="pet-gender"
              options={GENDERS}
              emptyLabel="Not set"
              error={errors.gender?.message}
              {...register('gender')}
            />
            <FormSubmit label="Next" busy={false} testId="add-pet-next" error={errors.root?.message} />
          </div>
        ) : (
          <div key="health">
            <p className="mb-4 text-sm text-slate-600">All optional. You can add these later.</p>
            <TextField
              label="Microchip number"
              inputMode="numeric"
              testId="pet-microchip"
              hint="15 digits"
              error={errors.microchip?.message}
              {...register('microchip')}
            />
            <TextField
              label="Allergies"
              testId="pet-allergies"
              error={errors.allergies?.message}
              {...register('allergies')}
            />
            <SelectField
              label="Blood group"
              testId="pet-blood-group"
              options={BLOOD_GROUPS}
              error={errors.blood_group?.message}
              {...register('blood_group')}
            />
            <FormSubmit
              label="Save pet"
              busy={addPet.isPending}
              testId="add-pet-save"
              error={errors.root?.message}
            />
            <div className="mt-4 flex justify-between text-sm">
              <button
                type="button"
                onClick={() => setStep(1)}
                data-testid="add-pet-back"
                className="text-teal-700 underline"
              >
                Back
              </button>
              <button
                type="button"
                onClick={skipHealth}
                disabled={addPet.isPending}
                data-testid="add-pet-skip"
                className="text-teal-700 underline"
              >
                Skip and save
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}

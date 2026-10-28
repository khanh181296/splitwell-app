import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage'

import { type Expense, parseMembers, type Trip } from './logic'

const newId = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`

type TripInput = { id?: string; name: string; emoji: string; currency: string; members: string }

type SplitState = {
  trips: Trip[]
  saveTrip: (input: TripInput) => string
  removeTrip: (id: string) => void
  saveExpense: (tripId: string, expense: Omit<Expense, 'id' | 'at'> & { id?: string }) => void
  removeExpense: (tripId: string, expenseId: string) => void
}

export const useSplitStore = create<SplitState>()(
  persist(
    (set, get) => ({
      trips: [],
      saveTrip: ({ id, members, ...rest }) => {
        const existing = get().trips.find((trip) => trip.id === id)
        // Keep ids for names that stay, so past expenses still point at the right person
        const byName = new Map(existing?.members.map((m) => [m.name.toLocaleLowerCase(), m.id]))
        const next: Trip = {
          id: existing?.id ?? newId(),
          createdAt: existing?.createdAt ?? Date.now(),
          expenses: existing?.expenses ?? [],
          ...rest,
          members: parseMembers(members).map((name) => ({
            id: byName.get(name.toLocaleLowerCase()) ?? newId(),
            name,
          })),
        }
        set({
          trips: existing
            ? get().trips.map((trip) => (trip.id === next.id ? next : trip))
            : [next, ...get().trips],
        })
        return next.id
      },
      removeTrip: (id) => set({ trips: get().trips.filter((trip) => trip.id !== id) }),
      saveExpense: (tripId, { id, ...expense }) =>
        set({
          trips: get().trips.map((trip) => {
            if (trip.id !== tripId) return trip
            const old = trip.expenses.find((item) => item.id === id)
            const next = { ...expense, id: old?.id ?? newId(), at: old?.at ?? Date.now() }
            return {
              ...trip,
              expenses: old
                ? trip.expenses.map((item) => (item.id === next.id ? next : item))
                : [next, ...trip.expenses],
            }
          }),
        }),
      removeExpense: (tripId, expenseId) =>
        set({
          trips: get().trips.map((trip) =>
            trip.id === tripId
              ? { ...trip, expenses: trip.expenses.filter((item) => item.id !== expenseId) }
              : trip,
          ),
        }),
    }),
    { name: 'trips', storage: createJSONStorage(() => zustandStorage) },
  ),
)

export const useTrip = (id: string | undefined) =>
  useSplitStore((state) => state.trips.find((trip) => trip.id === id))

export type Member = { id: string; name: string }
export type Expense = {
  id: string
  title: string
  /** In the trip currency */
  amount: number
  paidBy: string
  /** Member ids sharing this expense equally */
  splitAmong: string[]
  at: number
}
export type Trip = {
  id: string
  name: string
  emoji: string
  currency: string
  members: Member[]
  expenses: Expense[]
  createdAt: number
}
export type Transfer = { from: string; to: string; amount: number }

export const CURRENCIES = [
  'VND',
  'USD',
  'EUR',
  'KRW',
  'JPY',
  'CNY',
  'THB',
  'GBP',
  'MXN',
  'SGD',
] as const
export const TRIP_EMOJIS = ['✈️', '🏖️', '🏕️', '🍻', '🏠', '🎉', '🍲', '🚗', '⛰️', '🎂']
export const MAX_MEMBERS = 30

/** Decimal places a currency is normally written with */
export function currencyDigits(currency: string) {
  return ['VND', 'KRW', 'JPY'].includes(currency) ? 0 : 2
}

const toMinor = (amount: number, digits: number) => Math.round(amount * 10 ** digits)
const fromMinor = (minor: number, digits: number) => minor / 10 ** digits

/** Splits an amount equally; leftover minor units go to the first people so the total is exact */
export function splitEqually(amount: number, people: number, digits: number) {
  if (people <= 0) return []
  const total = toMinor(amount, digits)
  const base = Math.floor(total / people)
  const extra = total - base * people
  return Array.from({ length: people }, (_, i) => fromMinor(base + (i < extra ? 1 : 0), digits))
}

/** Net position per member: positive is owed money, negative owes money */
export function balances(trip: Pick<Trip, 'members' | 'expenses' | 'currency'>) {
  const digits = currencyDigits(trip.currency)
  const net = new Map(trip.members.map((member) => [member.id, 0]))
  for (const expense of trip.expenses) {
    const sharers = expense.splitAmong.filter((id) => net.has(id))
    if (!sharers.length || !net.has(expense.paidBy)) continue
    net.set(expense.paidBy, net.get(expense.paidBy)! + toMinor(expense.amount, digits))
    splitEqually(expense.amount, sharers.length, digits).forEach((share, index) => {
      const id = sharers[index]!
      net.set(id, net.get(id)! - toMinor(share, digits))
    })
  }
  return Object.fromEntries([...net].map(([id, minor]) => [id, fromMinor(minor, digits)]))
}

/** Fewest practical transfers: the biggest debtor pays the biggest creditor until everyone is even */
export function settleUp(net: Record<string, number>, digits: number): Transfer[] {
  const debtors = Object.entries(net)
    .map(([id, value]) => ({ id, minor: -toMinor(value, digits) }))
    .filter((item) => item.minor > 0)
  const creditors = Object.entries(net)
    .map(([id, value]) => ({ id, minor: toMinor(value, digits) }))
    .filter((item) => item.minor > 0)
  const transfers: Transfer[] = []
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.minor - a.minor)
    creditors.sort((a, b) => b.minor - a.minor)
    const debtor = debtors[0]!
    const creditor = creditors[0]!
    const pay = Math.min(debtor.minor, creditor.minor)
    transfers.push({ from: debtor.id, to: creditor.id, amount: fromMinor(pay, digits) })
    debtor.minor -= pay
    creditor.minor -= pay
    if (!debtor.minor) debtors.shift()
    if (!creditor.minor) creditors.shift()
  }
  return transfers
}

export function tripTotal(trip: Pick<Trip, 'expenses'>) {
  return trip.expenses.reduce((sum, expense) => sum + expense.amount, 0)
}

export function formatMoney(amount: number, currency: string, locale: string) {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: currencyDigits(currency),
      minimumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}

/** Reads what people type: "120.000", "120,000", "12,5" or "12.50" */
export function parseAmount(text: string, digits: number) {
  const cleaned = text.replace(/[^\d.,]/g, '')
  if (!cleaned) return null
  let normalized = cleaned
  if (digits === 0) normalized = cleaned.replace(/[.,]/g, '')
  else {
    const last = Math.max(cleaned.lastIndexOf('.'), cleaned.lastIndexOf(','))
    const decimals = last >= 0 ? cleaned.length - last - 1 : 0
    normalized =
      last >= 0 && decimals <= digits
        ? `${cleaned.slice(0, last).replace(/[.,]/g, '')}.${cleaned.slice(last + 1)}`
        : cleaned.replace(/[.,]/g, '')
  }
  const value = Number(normalized)
  return Number.isFinite(value) && value > 0 ? value : null
}

/** Member names one per line or comma separated, trimmed and without duplicates */
export function parseMembers(text: string) {
  const seen = new Set<string>()
  const names: string[] = []
  for (const raw of text.split(/[\n,;]+/)) {
    const name = raw.trim()
    const key = name.toLocaleLowerCase()
    if (!name || seen.has(key)) continue
    seen.add(key)
    names.push(name)
    if (names.length >= MAX_MEMBERS) break
  }
  return names
}

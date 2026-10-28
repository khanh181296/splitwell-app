import { balances, parseAmount, parseMembers, settleUp, splitEqually, type Trip } from './logic'

const trip = (expenses: Trip['expenses'], currency = 'VND'): Trip => ({
  id: 't',
  name: 'Trip',
  emoji: '✈️',
  currency,
  members: [
    { id: 'a', name: 'An' },
    { id: 'b', name: 'Bình' },
    { id: 'c', name: 'Chi' },
  ],
  expenses,
  createdAt: 0,
})
const expense = (amount: number, paidBy: string, splitAmong = ['a', 'b', 'c']) => ({
  id: `${amount}${paidBy}`,
  title: 'x',
  amount,
  paidBy,
  splitAmong,
  at: 0,
})

describe('splitEqually', () => {
  it('keeps the total exact', () => {
    expect(splitEqually(100000, 3, 0)).toEqual([33334, 33333, 33333])
    expect(splitEqually(10, 3, 2)).toEqual([3.34, 3.33, 3.33])
  })
})

describe('balances', () => {
  it('credits the payer and charges every sharer', () => {
    const net = balances(trip([expense(300000, 'a'), expense(90000, 'b', ['b', 'c'])]))
    expect(net).toEqual({ a: 200000, b: -55000, c: -145000 })
    expect(Object.values(net).reduce((sum, value) => sum + value, 0)).toBe(0)
  })

  it('ignores expenses from removed members', () => {
    expect(balances(trip([expense(100, 'z')]))).toEqual({ a: 0, b: 0, c: 0 })
  })
})

describe('settleUp', () => {
  it('evens everyone out with few transfers', () => {
    const transfers = settleUp({ a: 200000, b: -55000, c: -145000 }, 0)
    expect(transfers).toEqual([
      { from: 'c', to: 'a', amount: 145000 },
      { from: 'b', to: 'a', amount: 55000 },
    ])
  })

  it('returns nothing when already even', () => {
    expect(settleUp({ a: 0, b: 0 }, 0)).toEqual([])
  })
})

describe('parseAmount', () => {
  it('reads thousands separators and decimals', () => {
    expect(parseAmount('120.000', 0)).toBe(120000)
    expect(parseAmount('120,000', 0)).toBe(120000)
    expect(parseAmount('12,5', 2)).toBe(12.5)
    expect(parseAmount('1,234.50', 2)).toBe(1234.5)
    expect(parseAmount('abc', 2)).toBeNull()
    expect(parseAmount('0', 0)).toBeNull()
  })
})

describe('parseMembers', () => {
  it('splits, trims and removes duplicates', () => {
    expect(parseMembers(' An\nbình, an\n\nChi')).toEqual(['An', 'bình', 'Chi'])
  })
})

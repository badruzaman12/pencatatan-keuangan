import assert from 'node:assert/strict';
import test from 'node:test';
import {
  convertExchangeAmount,
  evaluateCalculator,
  formatAmountInput,
  formatCurrency,
  mergeBackup,
  parseExchangeRateResponse
} from './finance.js';

test('calculator respects operator precedence and rejects division by zero', () => {
  assert.equal(evaluateCalculator('1 + 2 * 3'), 7);
  assert.equal(evaluateCalculator('(2 + 1) * 3'), 9);
  assert.throws(() => evaluateCalculator('1 / 0'), /nol/);
});

test('currency formatting supports regular and compact dashboard values', () => {
  assert.equal(formatCurrency(1250000), 'Rp1.250.000');
  assert.equal(formatCurrency(1250000, true), 'Rp1,3jt');
});

test('amount entry groups thousands with Indonesian separators', () => {
  assert.equal(formatAmountInput('20000000000000000'), '20.000.000.000.000.000');
  assert.equal(formatAmountInput('1.250.000'), '1.250.000');
});

test('exchange rate response accepts a valid USD/IDR quote only', () => {
  assert.deepEqual(
    parseExchangeRateResponse({ base: 'USD', date: '2026-11-30', rates: { IDR: 18395 } }),
    { rate: 18395, date: '2026-11-30' }
  );
  assert.equal(parseExchangeRateResponse({ base: 'EUR', date: '2026-11-30', rates: { IDR: 19000 } }), null);
  assert.equal(parseExchangeRateResponse({ base: 'USD', date: '2026-11-30', rates: { IDR: 0 } }), null);
});

test('exchange conversion works from either currency and rejects invalid values', () => {
  assert.equal(convertExchangeAmount(18395, '1', 'USD'), '18395');
  assert.equal(convertExchangeAmount(18395, '1000', 'IDR'), '0.05');
  assert.equal(convertExchangeAmount(0, '1', 'USD'), '');
  assert.equal(convertExchangeAmount(18395, '', 'IDR'), '');
});

test('backup merge deduplicates existing records and leaves the input unchanged', () => {
  const current = {
    transactions: [{
      id: 'existing',
      sourceId: 'bank-1',
      type: 'expense',
      amount: 1000,
      title: 'Kopi',
      category: 'Makanan',
      date: '2026-11-30'
    }],
    budgets: [],
    goals: []
  };
  const result = mergeBackup(current, {
    version: 1,
    transactions: [
      {
        id: 'bank-1',
        type: 'expense',
        amount: 1000,
        title: 'Duplikat',
        category: 'Makanan',
        date: '2026-11-30'
      },
      {
        id: 'new',
        type: 'income',
        amount: 5000,
        title: 'Bonus',
        category: 'Bonus',
        date: '2026-11-30'
      },
      { id: 'invalid', type: 'other', amount: 1 }
    ]
  });

  assert.deepEqual(result.added, { transactions: 1, budgets: 0, goals: 0 });
  assert.equal(result.data.transactions.length, 2);
  assert.equal(current.transactions.length, 1);
});

import { STORAGE_KEY } from '../constants.js';

export function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      transactions: Array.isArray(saved.transactions) ? saved.transactions : [],
      budgets: Array.isArray(saved.budgets) ? saved.budgets : [],
      goals: Array.isArray(saved.goals) ? saved.goals : []
    };
  } catch (error) {
    console.error('Data keuangan lokal tidak dapat dibaca.', error);
    return { transactions: [], budgets: [], goals: [] };
  }
}

export function formatCurrency(value, compact = false) {
  const amount = Math.round(Number(value) || 0);
  if (compact && amount >= 1000000000) {
    return `Rp${(amount / 1000000000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}M`;
  }
  if (compact && amount >= 1000000) {
    return `Rp${(amount / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt`;
  }
  if (compact && amount >= 10000) {
    return `Rp${Math.round(amount / 1000).toLocaleString('id-ID')}rb`;
  }
  return `Rp${amount.toLocaleString('id-ID')}`;
}

export function formatAmountInput(value) {
  const digits = String(value).replace(/\D/g, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDate(value, today) {
  const date = new Date(`${value}T00:00:00`);
  if (dateKey(date) === dateKey(today)) return 'Hari ini';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (dateKey(date) === dateKey(yesterday)) return 'Kemarin';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(date);
}

export function filterMonthTransactions(transactions, month) {
  return transactions.filter(item => {
    const date = new Date(`${item.date}T00:00:00`);
    return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
  });
}

export function monthTotals(transactions) {
  return transactions.reduce((totals, item) => {
    totals[item.type] += Number(item.amount);
    return totals;
  }, { income: 0, expense: 0 });
}

export function evaluateCalculator(source) {
  if (!source || source.length > 100) throw new Error('Perhitungan tidak valid.');
  let position = 0;
  const skipSpaces = () => {
    while (position < source.length && /\s/.test(source[position])) position++;
  };
  const parsePrimary = () => {
    skipSpaces();
    let value;
    if (source[position] === '(') {
      position++;
      value = parseAddition();
      skipSpaces();
      if (source[position] !== ')') throw new Error('Kurung belum lengkap.');
      position++;
    } else {
      const match = source.slice(position).match(/^(?:\d+\.?\d*|\.\d+)/);
      if (!match) throw new Error('Masukkan angka yang valid.');
      value = Number(match[0]);
      position += match[0].length;
    }
    skipSpaces();
    if (source[position] === '%') {
      value /= 100;
      position++;
    }
    return value;
  };
  const parseUnary = () => {
    skipSpaces();
    if (source[position] === '+') {
      position++;
      return parseUnary();
    }
    if (source[position] === '-') {
      position++;
      return -parseUnary();
    }
    return parsePrimary();
  };
  const parseMultiplication = () => {
    let value = parseUnary();
    while (true) {
      skipSpaces();
      const operator = source[position];
      if (operator !== '*' && operator !== '/') break;
      position++;
      const next = parseUnary();
      if (operator === '/' && next === 0) throw new Error('Tidak bisa membagi dengan nol.');
      value = operator === '*' ? value * next : value / next;
    }
    return value;
  };
  const parseAddition = () => {
    let value = parseMultiplication();
    while (true) {
      skipSpaces();
      const operator = source[position];
      if (operator !== '+' && operator !== '-') break;
      position++;
      const next = parseMultiplication();
      value = operator === '+' ? value + next : value - next;
    }
    return value;
  };
  const result = parseAddition();
  skipSpaces();
  if (position !== source.length || !Number.isFinite(result)) {
    throw new Error('Perhitungan tidak valid.');
  }
  return result;
}

export function formatToolNumber(value, maximumFractionDigits = 2) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits }).format(value);
}

export function convertExchangeAmount(rate, amount, fromCurrency) {
  const numericAmount = Number(amount);
  if (
    !Number.isFinite(rate) || rate <= 0
    || typeof amount !== 'string' || !amount.trim()
    || !Number.isFinite(numericAmount) || numericAmount < 0
    || (fromCurrency !== 'USD' && fromCurrency !== 'IDR')
  ) return '';

  const converted = fromCurrency === 'USD'
    ? numericAmount * rate
    : numericAmount / rate;
  if (!Number.isFinite(converted)) return '';
  return fromCurrency === 'USD'
    ? String(Math.round(converted))
    : converted.toFixed(2);
}

export function parseExchangeRateResponse(payload) {
  const rate = payload?.rates?.IDR;
  const date = payload?.date;
  return payload?.base === 'USD'
    && Number.isFinite(rate)
    && rate > 0
    && typeof date === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? { rate, date }
    : null;
}

export function mergeBackup(current, rawBackup) {
  const backup = typeof rawBackup === 'string' ? JSON.parse(rawBackup) : rawBackup;
  if (!backup || backup.version !== 1 || typeof backup !== 'object') {
    throw new Error('Format cadangan tidak didukung.');
  }

  const incoming = {
    transactions: Array.isArray(backup.transactions) ? backup.transactions.slice(0, 10000) : [],
    budgets: Array.isArray(backup.budgets) ? backup.budgets.slice(0, 100) : [],
    goals: Array.isArray(backup.goals) ? backup.goals.slice(0, 1000) : []
  };
  const next = {
    transactions: [...current.transactions],
    budgets: [...current.budgets],
    goals: [...current.goals]
  };
  const ids = {
    transactions: new Set(next.transactions.flatMap(item => [item.id, item.sourceId].filter(Boolean))),
    budgets: new Set(next.budgets.map(item => item.id)),
    goals: new Set(next.goals.map(item => item.id))
  };
  const added = { transactions: 0, budgets: 0, goals: 0 };

  for (const item of incoming.transactions) {
    if (!item || !['income', 'expense'].includes(item.type) ||
      !Number.isSafeInteger(Number(item.amount)) || Number(item.amount) <= 0 ||
      typeof item.title !== 'string' || item.title.length > 100 ||
      typeof item.category !== 'string' || item.category.length > 40 ||
      typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
      typeof item.id !== 'string' || !item.id || item.id.length > 120) continue;
    if (ids.transactions.has(item.id) || (item.sourceId && ids.transactions.has(item.sourceId))) continue;
    next.transactions.push({ ...item, amount: Number(item.amount) });
    ids.transactions.add(item.id);
    if (item.sourceId) ids.transactions.add(item.sourceId);
    added.transactions++;
  }

  for (const item of incoming.budgets) {
    if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 120 ||
      typeof item.category !== 'string' || !Number.isSafeInteger(Number(item.limit)) ||
      Number(item.limit) <= 0 || ids.budgets.has(item.id)) continue;
    next.budgets.push({ ...item, limit: Number(item.limit) });
    ids.budgets.add(item.id);
    added.budgets++;
  }

  for (const item of incoming.goals) {
    if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 120 ||
      typeof item.name !== 'string' || item.name.length > 40 ||
      !Number.isSafeInteger(Number(item.target)) || Number(item.target) <= 0 ||
      !Number.isSafeInteger(Number(item.saved || 0)) || Number(item.saved || 0) < 0 ||
      ids.goals.has(item.id)) continue;
    next.goals.push({ ...item, target: Number(item.target), saved: Number(item.saved || 0) });
    ids.goals.add(item.id);
    added.goals++;
  }

  return { data: next, added };
}

export function createId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

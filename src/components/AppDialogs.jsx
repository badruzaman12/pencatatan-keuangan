import { useEffect, useRef, useState } from 'react';
import { CATEGORY_META, EXCHANGE_RATE_KEY } from '../constants.js';
import {
  evaluateCalculator,
  formatExchange,
  formatAmountInput,
  formatToolNumber
} from '../utils/finance.js';

function AppDialog({ open, onClose, className = '', id, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      id={id}
      className={`app-dialog ${className}`.trim()}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}

function DialogHeading({ eyebrow, title, onClose }) {
  return (
    <div className="dialog-heading">
      <div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>
      <button className="close-button" type="button" aria-label="Tutup" onClick={onClose}>×</button>
    </div>
  );
}

export function TransactionDialog({
  open,
  onClose,
  onSave,
  transactionType,
  onChangeType,
  initialDate
}) {
  const formRef = useRef(null);
  const amountInputRef = useRef(null);
  const [amount, setAmount] = useState('');
  const categories = CATEGORY_META[transactionType];

  useEffect(() => {
    if (!open || !formRef.current) return;
    formRef.current.reset();
    formRef.current.elements.date.value = initialDate;
    setAmount('');
  }, [initialDate, open]);

  const handleSubmit = event => {
    event.preventDefault();
    const amountField = amountInputRef.current;
    const amountValue = Number(amountField.value.replace(/\./g, ''));
    amountField.setCustomValidity(
      Number.isSafeInteger(amountValue) && amountValue > 0
        ? ''
        : 'Masukkan jumlah positif yang tidak melebihi batas aman.'
    );
    if (!event.currentTarget.reportValidity()) return;
    const fields = new FormData(event.currentTarget);
    onSave({
      amount: amountValue,
      title: String(fields.get('title')).trim(),
      category: String(fields.get('category')),
      date: String(fields.get('date'))
    });
  };

  return (
    <AppDialog id="transaction-dialog" open={open} onClose={onClose}>
      <form ref={formRef} id="transaction-form" onSubmit={handleSubmit}>
        <DialogHeading eyebrow="CATAT KEUANGAN" title="Transaksi baru" onClose={onClose} />
        <div className="segmented-control">
          <button type="button" className={`segment ${transactionType === 'expense' ? 'selected' : ''}`} onClick={() => onChangeType('expense')}>Pengeluaran</button>
          <button type="button" className={`segment ${transactionType === 'income' ? 'selected' : ''}`} onClick={() => onChangeType('income')}>Pemasukan</button>
        </div>
        <label className="field-label" htmlFor="transaction-amount">Jumlah</label>
        <div className="amount-input">
          <span>Rp</span>
          <input
            ref={amountInputRef}
            id="transaction-amount"
            name="amount"
            type="text"
            placeholder="0"
            value={amount}
            onChange={event => {
              amountInputRef.current.setCustomValidity('');
              setAmount(formatAmountInput(event.target.value.replace(/\D/g, '').slice(0, 16)));
            }}
            required
            inputMode="numeric"
            aria-label="Jumlah transaksi dalam rupiah"
          />
          <button
            className="amount-reset"
            type="button"
            aria-label="Reset jumlah"
            title="Reset jumlah"
            onClick={() => {
              setAmount('');
              amountInputRef.current?.setCustomValidity('');
              amountInputRef.current?.focus();
            }}
          >Reset</button>
        </div>
        <label className="field-label" htmlFor="transaction-title">Nama transaksi</label>
        <input className="text-input" id="transaction-title" name="title" type="text" placeholder="Contoh: Makan siang" maxLength="60" required />
        <div className="field-row">
          <div>
            <label className="field-label" htmlFor="transaction-category">Kategori</label>
            <select className="text-input" id="transaction-category" name="category">
              {categories.map(category => <option value={category.name} key={category.name}>{category.name}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="transaction-date">Tanggal</label>
            <input className="text-input" id="transaction-date" name="date" type="date" required />
          </div>
        </div>
        <button className="primary-button" id="save-transaction-button" type="submit">Simpan transaksi</button>
      </form>
    </AppDialog>
  );
}

export function BudgetDialog({ open, onClose, onSave, existingBudgets }) {
  const formRef = useRef(null);
  const available = CATEGORY_META.expense.filter(category =>
    !existingBudgets.some(budget => budget.category === category.name)
  );

  useEffect(() => {
    if (open) formRef.current?.reset();
  }, [open]);

  const handleSubmit = event => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    const fields = new FormData(event.currentTarget);
    onSave({
      category: String(fields.get('category')),
      limit: Number(fields.get('limit'))
    });
  };

  return (
    <AppDialog id="budget-dialog" open={open} onClose={onClose}>
      <form ref={formRef} id="budget-form" onSubmit={handleSubmit}>
        <DialogHeading eyebrow="ATUR BATAS BELANJA" title="Buat anggaran" onClose={onClose} />
        <label className="field-label" htmlFor="budget-category">Kategori pengeluaran</label>
        <select className="text-input" id="budget-category" name="category" required>
          {available.map(category => <option value={category.name} key={category.name}>{category.name}</option>)}
        </select>
        <label className="field-label" htmlFor="budget-limit">Batas per bulan</label>
        <div className="amount-input"><span>Rp</span><input id="budget-limit" name="limit" type="number" min="1" step="1" placeholder="0" required inputMode="numeric" /></div>
        <button className="primary-button" type="submit">Simpan anggaran</button>
      </form>
    </AppDialog>
  );
}

export function GoalDialog({ open, onClose, onSave }) {
  const formRef = useRef(null);

  useEffect(() => {
    if (open) formRef.current?.reset();
  }, [open]);

  const handleSubmit = event => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    const fields = new FormData(event.currentTarget);
    onSave({
      name: String(fields.get('name')).trim(),
      target: Number(fields.get('target'))
    });
  };

  return (
    <AppDialog id="goal-dialog" open={open} onClose={onClose}>
      <form ref={formRef} id="goal-form" onSubmit={handleSubmit}>
        <DialogHeading eyebrow="SELANGKAH LEBIH DEKAT" title="Target baru" onClose={onClose} />
        <label className="field-label" htmlFor="goal-name">Nama impian</label>
        <input className="text-input" id="goal-name" name="name" type="text" placeholder="Contoh: Liburan ke Bali" maxLength="40" required />
        <label className="field-label" htmlFor="goal-target">Target tabungan</label>
        <div className="amount-input"><span>Rp</span><input id="goal-target" name="target" type="number" min="1" step="1" placeholder="0" required inputMode="numeric" /></div>
        <button className="primary-button" type="submit">Simpan target</button>
      </form>
    </AppDialog>
  );
}

export function SavingsDialog({ open, onClose, onSave, goal }) {
  const formRef = useRef(null);

  useEffect(() => {
    if (open) formRef.current?.reset();
  }, [open]);

  const handleSubmit = event => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    const fields = new FormData(event.currentTarget);
    onSave(Number(fields.get('amount')));
  };

  return (
    <AppDialog id="savings-dialog" open={open} onClose={onClose}>
      <form ref={formRef} id="savings-form" onSubmit={handleSubmit}>
        <DialogHeading eyebrow="SEDIKIT DEMI SEDIKIT" title="Tambah tabungan" onClose={onClose} />
        <p className="savings-goal-name">{goal?.name || ''}</p>
        <label className="field-label" htmlFor="savings-amount">Jumlah yang ditabung</label>
        <div className="amount-input"><span>Rp</span><input id="savings-amount" name="amount" type="number" min="1" step="1" placeholder="0" required inputMode="numeric" /></div>
        <button className="primary-button" type="submit">Simpan tabungan</button>
      </form>
    </AppDialog>
  );
}

export function TransferDialog({ open, onClose, onExport, onImportFile }) {
  const fileRef = useRef(null);
  return (
    <AppDialog id="data-transfer-dialog" open={open} onClose={onClose}>
      <div className="dialog-heading">
        <div><p className="eyebrow">DATA MILIKMU</p><h2>Cadangkan data</h2></div>
        <button className="close-button" id="close-transfer-dialog" type="button" aria-label="Tutup" onClick={onClose}>×</button>
      </div>
      <p className="transfer-copy">Simpan salinan transaksi, anggaran, dan targetmu untuk memindahkannya ke aplikasi Android. Impor menggabungkan data dan tidak menghapus catatan yang sudah ada.</p>
      <button className="primary-button transfer-action" id="export-data-button" type="button" onClick={onExport}>Simpan cadangan</button>
      <button className="secondary-button transfer-action" id="import-data-button" type="button" onClick={() => fileRef.current?.click()}>Impor cadangan</button>
      <input ref={fileRef} id="import-data-file" type="file" accept="application/json,.json" hidden onChange={onImportFile} />
    </AppDialog>
  );
}

export function BankAppsDialog({
  open,
  onClose,
  apps,
  selectedPackages,
  onToggle,
  onSave
}) {
  const [search, setSearch] = useState('');
  useEffect(() => {
    if (open) setSearch('');
  }, [open]);

  const query = search.trim().toLocaleLowerCase('id-ID');
  const visibleApps = apps.filter(app =>
    `${app.label} ${app.packageName}`.toLocaleLowerCase('id-ID').includes(query)
  );

  return (
    <AppDialog id="bank-app-dialog" open={open} onClose={onClose} className="bank-app-dialog">
      <div className="dialog-heading">
        <div><p className="eyebrow">PILIH SUMBER TRANSAKSI</p><h2>Aplikasi bank</h2></div>
        <button className="close-button" id="close-bank-dialog" type="button" aria-label="Tutup" onClick={onClose}>×</button>
      </div>
      <p className="transfer-copy">Pilih aplikasi yang boleh diproses. Android memberi izin notifikasi perangkat, tetapi RuangUang hanya membaca aplikasi yang dicentang.</p>
      <label className="field-label" htmlFor="bank-app-search">Cari aplikasi</label>
      <input className="text-input" id="bank-app-search" type="search" placeholder="Ketik nama bank" value={search} onChange={event => setSearch(event.target.value)} />
      <div className="bank-app-list" id="bank-app-list">
        {visibleApps.length ? visibleApps.map(app => (
          <label className="bank-app-option" key={app.packageName}>
            <input
              type="checkbox"
              value={app.packageName}
              checked={selectedPackages.includes(app.packageName)}
              onChange={() => onToggle(app.packageName)}
            />
            <span>{app.label}</span>
          </label>
        )) : <p className="bank-app-empty">Tidak ada aplikasi yang cocok.</p>}
      </div>
      <button className="primary-button" id="save-bank-apps-button" type="button" onClick={onSave}>Simpan pilihan</button>
    </AppDialog>
  );
}

function Calculator() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('0');
  const [hasResult, setHasResult] = useState(false);

  const pressKey = key => {
    if (key === 'clear') {
      setExpression('');
      setHasResult(false);
      setResult('0');
      return;
    }
    if (key === 'backspace') {
      const next = expression.slice(0, -1);
      setExpression(next);
      setHasResult(false);
      try {
        setResult(next ? formatToolNumber(evaluateCalculator(next), 8) : '0');
      } catch {
        setResult('—');
      }
      return;
    }
    if (key === '=') {
      try {
        const value = evaluateCalculator(expression);
        setExpression(String(Number(value.toPrecision(12))));
        setHasResult(true);
        setResult(formatToolNumber(value, 8));
      } catch {
        setHasResult(false);
        setResult('—');
      }
      return;
    }
    const next = hasResult && /[0-9.(]/.test(key) ? key : `${expression}${key}`;
    if (next.length > 100) return;
    setExpression(next);
    setHasResult(false);
    try {
      setResult(formatToolNumber(evaluateCalculator(next), 8));
    } catch {
      setResult('—');
    }
  };

  const keys = [
    ['clear', 'AC', 'calc-function'], ['backspace', '⌫', 'calc-function'],
    ['(', '(', 'calc-function'], [')', ')', 'calc-function'],
    ['7', '7', ''], ['8', '8', ''], ['9', '9', ''], ['/', '÷', ''],
    ['4', '4', ''], ['5', '5', ''], ['6', '6', ''], ['*', '×', ''],
    ['1', '1', ''], ['2', '2', ''], ['3', '3', ''], ['-', '−', ''],
    ['%', '%', ''], ['0', '0', ''], ['.', '.', ''], ['+', '+', '']
  ];

  return (
    <section className="calculator-tool" id="calculator-tool" role="tabpanel" aria-labelledby="calculator-tab">
      <div className="calculator-display">
        <span id="calculator-expression" aria-label="Perhitungan">{expression || ' '}</span>
        <output id="calculator-result" aria-live="polite">{result}</output>
      </div>
      <div className="calculator-keys" id="calculator-keys">
        {keys.map(([key, label, className]) => (
          <button className={className} type="button" data-calc-key={key} key={key} aria-label={key === 'backspace' ? 'Hapus satu karakter' : undefined} onClick={() => pressKey(key)}>
            {label}
          </button>
        ))}
        <button type="button" data-calc-key="=" className="calc-equals" onClick={() => pressKey('=')}>Hitung</button>
      </div>
    </section>
  );
}

function CurrencyConverter({ onRateError }) {
  const [rate, setRate] = useState(() => {
    try {
      return localStorage.getItem(EXCHANGE_RATE_KEY) || '';
    } catch (error) {
      console.error('Kurs manual tidak dapat dibaca.', error);
      return '';
    }
  });
  const [amount, setAmount] = useState('1');
  const [direction, setDirection] = useState('USD_TO_IDR');
  const rateNumber = Number(rate);
  const amountNumber = Number(amount);
  const result = rate.trim() && amount.trim()
    ? formatExchange(rateNumber, amountNumber, direction)
    : '—';
  const usdToIdr = direction === 'USD_TO_IDR';

  useEffect(() => {
    try {
      if (rate.trim()) localStorage.setItem(EXCHANGE_RATE_KEY, rate);
      else localStorage.removeItem(EXCHANGE_RATE_KEY);
    } catch (error) {
      console.error('Kurs manual tidak dapat disimpan.', error);
      onRateError();
    }
  }, [onRateError, rate]);

  return (
    <section className="currency-tool" id="currency-tool" role="tabpanel" aria-labelledby="currency-tab">
      <label className="field-label" htmlFor="exchange-rate">Kurs manual — 1 USD = berapa rupiah?</label>
      <div className="rate-input"><span>Rp</span><input id="exchange-rate" type="number" min="0.01" step="any" placeholder="Contoh: 16.500" inputMode="decimal" value={rate} onChange={event => setRate(event.target.value)} /></div>
      <p className="rate-note">Masukkan kurs yang ingin dipakai. Nilai ini tidak diperbarui otomatis.</p>
      <div className="currency-converter">
        <div className="currency-field">
          <label htmlFor="exchange-amount">Dari · {usdToIdr ? 'USD' : 'IDR'}</label>
          <div className="currency-amount"><span>{usdToIdr ? '$' : 'Rp'}</span><input id="exchange-amount" type="number" min="0" step="any" inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} /></div>
        </div>
        <button
          id="swap-currency-button"
          className="swap-currency-button"
          type="button"
          aria-label="Tukar arah konversi"
          title="Tukar arah"
          onClick={() => {
            setDirection(current => current === 'USD_TO_IDR' ? 'IDR_TO_USD' : 'USD_TO_IDR');
            setAmount('');
          }}
        >⇅</button>
        <div className="currency-field">
          <label htmlFor="exchange-result">Ke · {usdToIdr ? 'IDR' : 'USD'}</label>
          <div className="currency-output"><span>{usdToIdr ? 'Rp' : '$'}</span><output id="exchange-result" aria-live="polite">{result}</output></div>
        </div>
      </div>
      <p className="conversion-caption">
        {rateNumber > 0 && Number.isFinite(rateNumber)
          ? `1 USD = Rp${formatToolNumber(rateNumber)} · kurs manual`
          : 'Masukkan kurs manual untuk menghitung konversi.'}
      </p>
    </section>
  );
}

function ToolsDialogContent({ onClose, onRateError }) {
  const [activeTab, setActiveTab] = useState('calculator');
  return (
    <>
      <div className="dialog-heading">
        <div><p className="eyebrow">ALAT BANTU</p><h2>Kalkulator & kurs</h2></div>
        <button className="close-button" type="button" aria-label="Tutup" onClick={onClose}>×</button>
      </div>
      <div className="segmented-control tool-tabs" role="tablist" aria-label="Pilih alat">
        <button className={`segment ${activeTab === 'calculator' ? 'selected' : ''}`} id="calculator-tab" type="button" role="tab" aria-selected={activeTab === 'calculator'} onClick={() => setActiveTab('calculator')}>Kalkulator</button>
        <button className={`segment ${activeTab === 'currency' ? 'selected' : ''}`} id="currency-tab" type="button" role="tab" aria-selected={activeTab === 'currency'} onClick={() => setActiveTab('currency')}>USD ↔ IDR</button>
      </div>
      <div hidden={activeTab !== 'calculator'}><Calculator /></div>
      <div hidden={activeTab !== 'currency'}><CurrencyConverter onRateError={onRateError} /></div>
    </>
  );
}

export function ToolsDialog({ open, onClose, onRateError }) {
  return (
    <AppDialog id="tools-dialog" open={open} onClose={onClose} className="tools-dialog">
      <ToolsDialogContent onClose={onClose} onRateError={onRateError} />
    </AppDialog>
  );
}

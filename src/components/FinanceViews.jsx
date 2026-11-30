import { CATEGORY_COLORS, CATEGORY_ICONS, CATEGORY_META } from '../constants.js';
import {
  dateKey,
  filterMonthTransactions,
  formatCurrency,
  formatDate,
  monthTotals
} from '../utils/finance.js';

export function AppHeader() {
  return (
    <header className="topbar">
      <a className="brand" href="#" aria-label="RuangUang, beranda">
        <span className="brand-mark" aria-hidden="true">r.</span>
        <span>ruang<span className="brand-light">uang</span></span>
      </a>
    </header>
  );
}

export function HeaderActions({
  installAvailable,
  onOpenTools,
  onOpenBackup,
  onInstall
}) {
  return (
    <div className="dashboard-actions">
      <button
        id="install-button"
        className="icon-button install-button"
        type="button"
        aria-label="Pasang aplikasi"
        hidden={!installAvailable}
        onClick={onInstall}
      >
        <span className="dashboard-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M5 19v2h14v-2" /></svg></span>
        <span>Pasang</span>
      </button>
      <button id="tools-button" className="icon-button" type="button" aria-label="Kalkulator dan konversi mata uang" title="Buka kalkulator dan konversi mata uang" onClick={onOpenTools}>
        <span className="dashboard-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01M16 18h.01" /></svg></span>
        <span>Kalkulator</span>
      </button>
      <button id="data-transfer-button" className="icon-button transfer-button" type="button" aria-label="Cadangkan atau pindahkan data" title="Cadangkan atau pindahkan data" onClick={onOpenBackup}>
        <span className="dashboard-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 8h6l2 2h8v9H4zM12 3v8m-3-3 3 3 3-3" /></svg></span>
        <span>Cadangkan</span>
      </button>
    </div>
  );
}

export function NotificationPanel({ status, enabled, onEnable, onChooseApps }) {
  return (
    <section className="notification-connect" id="notification-connect">
      <span className="notification-connect-icon" aria-hidden="true">⌁</span>
      <div className="notification-connect-copy">
        <strong>Catat otomatis dari aplikasi bank</strong>
        <span id="notification-connect-status" role="status">{status}</span>
        <span className="notification-connect-privacy">
          Izin Android mencakup notifikasi perangkat. Hanya aplikasi pilihan yang diproses; catatan transaksi tersimpan di perangkat.
        </span>
      </div>
      <div className="notification-connect-actions">
        <button id="notification-access-button" className="notification-connect-button" type="button" onClick={onEnable}>
          {enabled ? 'Pengaturan' : 'Aktifkan'}
        </button>
        {enabled && (
          <button id="bank-picker-button" className="notification-connect-button secondary-connect-button" type="button" onClick={onChooseApps}>
            Pilih bank
          </button>
        )}
      </div>
    </section>
  );
}

export function WelcomeRow({ today, selectedMonth, onChooseMonth }) {
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(today).toLocaleUpperCase('id-ID');
  const monthLabel = selectedMonth.getMonth() === today.getMonth() &&
    selectedMonth.getFullYear() === today.getFullYear()
    ? 'Bulan ini'
    : new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(selectedMonth);

  return (
    <section className="welcome-row">
      <div>
        <p className="eyebrow">{todayLabel}</p>
        <h1>Halo, <span className="text-accent">teman.</span> <span aria-hidden="true">✦</span></h1>
        <p className="subheading">Yuk, cek kondisi keuanganmu hari ini.</p>
      </div>
      <button
        className="date-picker"
        id="month-picker"
        type="button"
        aria-label={`Periode ${new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(selectedMonth)}`}
        onClick={onChooseMonth}
      >
        <span aria-hidden="true">▦</span>
        <span id="month-label">{monthLabel}</span>
        <span className="chevron" aria-hidden="true">⌄</span>
      </button>
    </section>
  );
}

export function OverviewCards({ allTransactions, monthTransactions, hideBalance, onToggleBalance }) {
  const lifetimeTotals = monthTotals(allTransactions);
  const selectedTotals = monthTotals(monthTransactions);
  const balance = lifetimeTotals.income - lifetimeTotals.expense;
  const display = value => hideBalance ? '••••••••' : formatCurrency(value);

  return (
    <section className="overview-grid" id="overview">
      <article className="balance-card">
        <div className="card-orb orb-one" />
        <div className="card-orb orb-two" />
        <div className="balance-topline">
          <div className="balance-heading-group">
            <span className="balance-label">Total saldo</span>
            <button
              id="privacy-button"
              className="balance-visibility-button"
              type="button"
              aria-label={hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
              aria-pressed={hideBalance}
              title={hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
              onClick={onToggleBalance}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                <circle cx="12" cy="12" r="2.5" />
                {hideBalance && <path d="m3 3 18 18" />}
              </svg>
            </button>
          </div>
          <span className="balance-chip"><span className="live-dot" /> KEUANGANMU</span>
        </div>
        <p className="balance-value" id="balance-value">{display(balance)}</p>
        <div className="balance-footer">
          <span>Semua akun · diperbarui hari ini</span>
          <span className="balance-sparkle" aria-hidden="true">✳</span>
        </div>
      </article>
      <article className="flow-card income-card">
        <div className="flow-heading"><span className="flow-icon income-icon" aria-hidden="true">↙</span><span>Pemasukan</span></div>
        <p id="income-value">{display(selectedTotals.income)}</p>
        <span className="flow-caption">Bulan ini</span>
        <span className="flow-decoration" aria-hidden="true">↗</span>
      </article>
      <article className="flow-card expense-card">
        <div className="flow-heading"><span className="flow-icon expense-icon" aria-hidden="true">↗</span><span>Pengeluaran</span></div>
        <p id="expense-value">{display(selectedTotals.expense)}</p>
        <span className="flow-caption">Bulan ini</span>
        <span className="flow-decoration expense-decoration" aria-hidden="true">↘</span>
      </article>
    </section>
  );
}

export function CashflowChart({ transactions, today }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - 6 + index);
    return date;
  });
  const totals = days.map(date => transactions.reduce((result, item) => {
    if (item.date === dateKey(date)) result[item.type] += Number(item.amount);
    return result;
  }, { income: 0, expense: 0 }));
  const weekTotals = totals.reduce((result, item) => ({
    income: result.income + item.income,
    expense: result.expense + item.expense
  }), { income: 0, expense: 0 });
  const net = weekTotals.income - weekTotals.expense;
  const hasRecentTransactions = transactions.some(item => days.some(date => item.date === dateKey(date)));
  const max = Math.max(1, ...totals.flatMap(item => [item.income, item.expense]));
  const labels = days.map(date => new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(date).slice(0, 2));
  const width = 560;
  const baseline = 106;
  const plotHeight = 87;
  const step = width / 7;

  return (
    <section className="panel activity-panel" id="activity">
      <div className="section-heading">
        <div>
          <p className="eyebrow">PERJALANAN UANGMU</p>
          <h2>Arus kas</h2>
        </div>
        <span className="legend"><i /> Pemasukan <i className="legend-expense" /> Pengeluaran</span>
      </div>
      <div className="chart-summary">
        <strong id="chart-total">{weekTotals.income || weekTotals.expense ? `${net < 0 ? '−' : '+'} ${formatCurrency(Math.abs(net), true)}` : 'Belum ada transaksi'}</strong>
        <span>Bersih 7 hari</span>
      </div>
      <div className="chart-wrap" id="cashflow-chart" role="img" aria-label="Grafik arus kas 7 hari terakhir">
        {hasRecentTransactions ? (
          <svg className="chart-svg" viewBox={`0 0 ${width} 115`} preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="19" x2={width} y2="19" stroke="#f0f1f5" strokeDasharray="3 5" />
            <line x1="0" y1="62" x2={width} y2="62" stroke="#f0f1f5" strokeDasharray="3 5" />
            <line x1="0" y1={baseline} x2={width} y2={baseline} stroke="#f0f1f5" />
            {totals.map((item, index) => {
              const x = step * index + step / 2;
              const incomeHeight = Math.max(item.income ? 3 : 0, item.income / max * plotHeight);
              const expenseHeight = Math.max(item.expense ? 3 : 0, item.expense / max * plotHeight);
              return (
                <g key={dateKey(days[index])}>
                  <rect x={x - 9} y={baseline - incomeHeight} width="8" height={incomeHeight} rx="4" fill="#c5ed70" />
                  <rect x={x + 2} y={baseline - expenseHeight} width="8" height={expenseHeight} rx="4" fill="#f28e86" />
                </g>
              );
            })}
          </svg>
        ) : <div className="chart-empty">Catat transaksi untuk melihat arus kasmu</div>}
      </div>
      <div className="chart-days">{labels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>
    </section>
  );
}

export function TransactionsPanel({ transactions, today, showAll, onToggleAll, onDelete }) {
  const sorted = [...transactions].sort((a, b) =>
    b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)
  );
  const visible = showAll ? sorted : sorted.slice(0, 5);

  return (
    <section className="panel transactions-panel" id="transactions">
      <div className="section-heading">
        <div>
          <p className="eyebrow">CATATAN TERBARU</p>
          <h2>Transaksi</h2>
        </div>
        {sorted.length > 5 && (
          <button className="text-button" type="button" onClick={onToggleAll}>
            {showAll ? 'Ringkas' : 'Lihat semua'} <span aria-hidden="true">{showAll ? '↑' : '→'}</span>
          </button>
        )}
      </div>
      <div className="transaction-list" id="transaction-list">
        {visible.length ? visible.map(item => {
          const income = item.type === 'income';
          return (
            <div className="transaction-row" key={item.id}>
              <span className={`transaction-icon ${income ? 'income' : ''}`} aria-hidden="true">
                {CATEGORY_ICONS[item.category] || '•'}
              </span>
              <div>
                <p className="transaction-name">{item.title}</p>
                <span className="transaction-meta">{item.category} · {formatDate(item.date, today)}</span>
              </div>
              <span className={`transaction-value ${income ? 'income' : ''}`}>
                {income ? '+' : '−'}{formatCurrency(item.amount)}
              </span>
              <button className="transaction-delete" type="button" data-delete-transaction={item.id} aria-label="Hapus transaksi" onClick={() => onDelete(item.id)}>×</button>
            </div>
          );
        }) : (
          <div className="empty-state"><strong>Belum ada transaksi</strong>Catat pemasukan atau pengeluaran pertamamu.</div>
        )}
      </div>
    </section>
  );
}

export function CategoryPanel({ transactions, onPreviousMonth }) {
  const expenses = transactions.filter(item => item.type === 'expense');
  const groups = expenses.reduce((result, item) => {
    result[item.category] = (result[item.category] || 0) + Number(item.amount);
    return result;
  }, {});
  const entries = Object.entries(groups).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, item) => sum + item[1], 0);
  let start = 0;
  const slices = entries.map((entry, index) => {
    const end = start + entry[1] / total * 100;
    const slice = `${CATEGORY_COLORS[index % CATEGORY_COLORS.length]} ${start}% ${end}%`;
    start = end;
    return slice;
  });
  const donutStyle = entries.length
    ? { background: `conic-gradient(${slices.join(',')})` }
    : { background: 'conic-gradient(#edf0f5 0 100%)' };

  return (
    <section className="panel category-panel" id="categories">
      <div className="section-heading">
        <div><p className="eyebrow">KE MANA UANGMU?</p><h2>Pengeluaran</h2></div>
        <button className="icon-button small-icon" type="button" aria-label="Lihat bulan sebelumnya" title="Lihat bulan sebelumnya" onClick={onPreviousMonth}>···</button>
      </div>
      <div className="category-summary">
        <div className="donut" id="category-donut" style={donutStyle}>
          <div><strong id="category-total">{formatCurrency(total, true)}</strong><span>Total keluar</span></div>
        </div>
        {entries.length ? (
          <div className="category-list" id="category-list">
            {entries.slice(0, 5).map(([name, amount], index) => (
              <div className="category-row" key={name}>
                <span className="category-name">
                  <i className="category-dot" style={{ background: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }} />
                  {name}
                </span>
                <span className="category-amount">{formatCurrency(amount, true)}</span>
              </div>
            ))}
          </div>
        ) : <p className="empty-category" id="category-list">Belum ada pengeluaran</p>}
      </div>
    </section>
  );
}

export function BudgetsPanel({ budgets, transactions, onAdd, onDelete }) {
  const currentSpending = transactions.filter(item => item.type === 'expense').reduce((result, item) => {
    result[item.category] = (result[item.category] || 0) + Number(item.amount);
    return result;
  }, {});

  return (
    <section className="panel budgets-panel" id="budgets">
      <div className="section-heading">
        <div><p className="eyebrow">TETAP DI JALUR</p><h2>Anggaran</h2></div>
        <button className="text-button" type="button" onClick={onAdd}>+ Buat anggaran</button>
      </div>
      <div className="budget-list" id="budget-list">
        {budgets.length ? budgets.map(budget => {
          const spent = currentSpending[budget.category] || 0;
          const percent = Math.min(100, Math.round(spent / budget.limit * 100));
          const over = spent > budget.limit;
          const category = CATEGORY_META.expense.find(item => item.name === budget.category);
          return (
            <div className="budget-row" key={budget.id}>
              <div className="budget-info">
                <strong>{category?.icon || '•'} &nbsp;{budget.category}</strong>
                <span>{formatCurrency(spent, true)} / {formatCurrency(budget.limit, true)}</span>
              </div>
              <div className="progress-track"><div className={`progress-fill ${over ? 'over' : ''}`} style={{ width: `${percent}%` }} /></div>
              <div className="budget-actions">
                <span>{over ? `Melebihi ${formatCurrency(spent - budget.limit, true)}` : `${percent}% terpakai`}</span>
                <button className="delete-button" type="button" data-delete-budget={budget.id} aria-label={`Hapus anggaran ${budget.category}`} onClick={() => onDelete(budget.id)}>×</button>
              </div>
            </div>
          );
        }) : <div className="empty-state"><strong>Belum ada anggaran</strong>Tetapkan batas belanja bulanan per kategori.</div>}
      </div>
    </section>
  );
}

export function GoalsPanel({ goals, onAdd, onAddSavings, onDelete }) {
  return (
    <section className="goal-card" id="goals">
      <div className="goal-glow" />
      <div className="goal-card-top"><span className="goal-icon" aria-hidden="true">✳</span><span className="goal-label">LANGKAH KECIL, IMPIAN BESAR</span></div>
      <h2>Target tabungan</h2>
      {!goals.length && <p className="goal-copy" id="goal-copy">Mulai sisihkan uang untuk hal yang kamu impikan.</p>}
      <div className="goal-list" id="goal-list">
        {goals.map(goal => {
          const percent = Math.min(100, Math.round(Number(goal.saved || 0) / goal.target * 100));
          return (
            <div className="goal-row" key={goal.id}>
              <div className="goal-row-heading">
                <span>{goal.name}</span>
                <span>{formatCurrency(goal.saved || 0, true)} / {formatCurrency(goal.target, true)}</span>
              </div>
              <div className="goal-track"><span style={{ width: `${percent}%` }} /></div>
              <div className="goal-row-actions">
                <span>{percent}% tercapai</span>
                <span>
                  <button className="text-button" type="button" data-add-savings={goal.id} onClick={() => onAddSavings(goal)}>+ Tambah</button>
                  <button className="delete-button" type="button" data-delete-goal={goal.id} aria-label="Hapus target" onClick={() => onDelete(goal.id)}>×</button>
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <button className="goal-button" type="button" onClick={onAdd}>+ Buat target <span aria-hidden="true">→</span></button>
    </section>
  );
}

export function Dashboard({
  headerActions,
  notificationPanel,
  data,
  today,
  selectedMonth,
  hideBalance,
  onToggleBalance,
  showAllTransactions,
  onChooseMonth,
  onDeleteTransaction,
  onToggleAllTransactions,
  onPreviousMonth,
  onAddBudget,
  onDeleteBudget,
  onAddGoal,
  onAddSavings,
  onDeleteGoal
}) {
  const monthTransactions = filterMonthTransactions(data.transactions, selectedMonth);

  return (
    <main>
      <WelcomeRow today={today} selectedMonth={selectedMonth} onChooseMonth={onChooseMonth} />
      {headerActions}
      <OverviewCards
        allTransactions={data.transactions}
        monthTransactions={monthTransactions}
        hideBalance={hideBalance}
        onToggleBalance={onToggleBalance}
      />
      {notificationPanel}
      <div className="content-grid">
        <div className="main-column">
          <CashflowChart transactions={data.transactions} today={today} />
          <TransactionsPanel
            transactions={monthTransactions}
            today={today}
            showAll={showAllTransactions}
            onToggleAll={onToggleAllTransactions}
            onDelete={onDeleteTransaction}
          />
          <BudgetsPanel
            budgets={data.budgets}
            transactions={monthTransactions}
            onAdd={onAddBudget}
            onDelete={onDeleteBudget}
          />
        </div>
        <aside className="side-column">
          <CategoryPanel transactions={monthTransactions} onPreviousMonth={onPreviousMonth} />
          <GoalsPanel
            goals={data.goals}
            onAdd={onAddGoal}
            onAddSavings={onAddSavings}
            onDelete={onDeleteGoal}
          />
          <div className="tip-card"><span aria-hidden="true">✦</span><p><strong>Tips hari ini</strong><br />Catat pengeluaran kecil juga, ya. Lama-lama jumlahnya bisa bikin kaget!</p></div>
        </aside>
      </div>
    </main>
  );
}

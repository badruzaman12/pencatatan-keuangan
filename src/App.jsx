import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BankAppsDialog,
  BudgetDialog,
  GoalDialog,
  SavingsDialog,
  ToolsDialog,
  TransactionDialog,
  TransferDialog
} from './components/AppDialogs.jsx';
import {
  AppHeader,
  Dashboard,
  HeaderActions,
  NotificationPanel
} from './components/FinanceViews.jsx';
import { CATEGORY_META, STORAGE_KEY } from './constants.js';
import {
  createId,
  dateKey,
  loadData,
  mergeBackup
} from './utils/finance.js';

const today = new Date();
const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
const emptyDialogs = {
  transaction: false,
  budget: false,
  goal: false,
  savings: false,
  transfer: false,
  tools: false,
  banks: false
};

function App() {
  const [data, setData] = useState(loadData);
  const dataRef = useRef(data);
  dataRef.current = data;
  const [selectedMonth, setSelectedMonth] = useState(firstOfMonth);
  const [transactionType, setTransactionType] = useState('expense');
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);
  const [activeNav, setActiveNav] = useState('#overview');
  const [dialogs, setDialogs] = useState(emptyDialogs);
  const [savingsGoal, setSavingsGoal] = useState(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  const [bankApps, setBankApps] = useState([]);
  const [selectedBankPackages, setSelectedBankPackages] = useState([]);
  const [notificationAccess, setNotificationAccess] = useState({
    enabled: false,
    status: 'Pilih aplikasi bank yang ingin dicatat.'
  });
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  const showToast = useCallback(message => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, []);
  const showRateStorageError = useCallback(() => {
    showToast('Kurs belum tersimpan di perangkat.');
  }, [showToast]);

  const commitData = useCallback(nextData => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
      dataRef.current = nextData;
      setData(nextData);
      return true;
    } catch (error) {
      console.error('Data keuangan tidak dapat disimpan.', error);
      showToast('Penyimpanan gagal. Periksa ruang penyimpanan browser.');
      return false;
    }
  }, [showToast]);

  const setDialogOpen = useCallback((name, open) => {
    setDialogs(current => ({ ...current, [name]: open }));
  }, []);

  const importBackup = useCallback(rawBackup => {
    try {
      const { data: nextData, added } = mergeBackup(dataRef.current, rawBackup);
      const totalAdded = added.transactions + added.budgets + added.goals;
      if (!totalAdded) {
        showToast('Tidak ada data baru untuk diimpor.');
        return true;
      }
      if (!commitData(nextData)) return false;
      showToast(`${added.transactions} transaksi, ${added.budgets} anggaran, ${added.goals} target ditambahkan.`);
      return true;
    } catch (error) {
      console.error('Cadangan tidak dapat diimpor.', error);
      showToast('File cadangan tidak valid atau tidak dapat dibaca.');
      return false;
    }
  }, [commitData, showToast]);

  useEffect(() => {
    window.ruangUangShowToast = showToast;
    window.ruangUangImportBackup = importBackup;
    return () => {
      delete window.ruangUangShowToast;
      delete window.ruangUangImportBackup;
    };
  }, [importBackup, showToast]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const addTransaction = useCallback(fields => {
    const transaction = {
      id: createId(),
      type: transactionType,
      ...fields,
      createdAt: Date.now()
    };
    const nextData = {
      ...dataRef.current,
      transactions: [...dataRef.current.transactions, transaction]
    };
    if (!commitData(nextData)) return;
    setSelectedMonth(new Date(`${fields.date}T00:00:00`));
    setShowAllTransactions(false);
    setDialogOpen('transaction', false);
    showToast('Transaksi berhasil disimpan.');
  }, [commitData, setDialogOpen, showToast, transactionType]);

  const deleteTransaction = useCallback(id => {
    if (!window.confirm('Hapus transaksi ini?')) return;
    commitData({
      ...dataRef.current,
      transactions: dataRef.current.transactions.filter(item => item.id !== id)
    });
  }, [commitData]);

  const openBudgetDialog = useCallback(() => {
    const available = CATEGORY_META.expense.filter(category =>
      !dataRef.current.budgets.some(budget => budget.category === category.name)
    );
    if (!available.length) {
      showToast('Semua kategori sudah memiliki anggaran.');
      return;
    }
    setDialogOpen('budget', true);
  }, [setDialogOpen, showToast]);

  const addBudget = useCallback(fields => {
    const nextData = {
      ...dataRef.current,
      budgets: [...dataRef.current.budgets, { id: createId(), ...fields }]
    };
    if (!commitData(nextData)) return;
    setDialogOpen('budget', false);
    showToast('Anggaran berhasil dibuat.');
  }, [commitData, setDialogOpen, showToast]);

  const deleteBudget = useCallback(id => {
    commitData({
      ...dataRef.current,
      budgets: dataRef.current.budgets.filter(item => item.id !== id)
    });
  }, [commitData]);

  const addGoal = useCallback(fields => {
    const nextData = {
      ...dataRef.current,
      goals: [...dataRef.current.goals, { id: createId(), ...fields, saved: 0 }]
    };
    if (!commitData(nextData)) return;
    setDialogOpen('goal', false);
    showToast('Target tabungan berhasil dibuat.');
  }, [commitData, setDialogOpen, showToast]);

  const deleteGoal = useCallback(id => {
    commitData({
      ...dataRef.current,
      goals: dataRef.current.goals.filter(item => item.id !== id)
    });
  }, [commitData]);

  const addGoalSavings = useCallback(amount => {
    const goal = dataRef.current.goals.find(item => item.id === savingsGoal?.id);
    if (!goal) {
      setDialogOpen('savings', false);
      showToast('Target tabungan tidak ditemukan.');
      return;
    }
    const nextData = {
      ...dataRef.current,
      goals: dataRef.current.goals.map(item =>
        item.id === goal.id ? { ...item, saved: Number(item.saved || 0) + amount } : item
      )
    };
    if (!commitData(nextData)) return;
    setDialogOpen('savings', false);
    showToast('Tabungan target berhasil diperbarui.');
  }, [commitData, savingsGoal, setDialogOpen, showToast]);

  const chooseMonth = useCallback(() => {
    const monthInput = document.createElement('input');
    monthInput.type = 'month';
    monthInput.value = `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, '0')}`;
    monthInput.style.position = 'fixed';
    monthInput.style.opacity = '0';
    monthInput.style.pointerEvents = 'none';
    document.body.append(monthInput);
    monthInput.addEventListener('change', () => {
      const [year, month] = monthInput.value.split('-').map(Number);
      if (year && month) {
        setSelectedMonth(new Date(year, month - 1, 1));
        setShowAllTransactions(false);
      }
      monthInput.remove();
    }, { once: true });
    monthInput.addEventListener('blur', () => monthInput.remove(), { once: true });
    if (monthInput.showPicker) monthInput.showPicker();
    else monthInput.click();
  }, [selectedMonth]);

  const showPreviousMonth = useCallback(() => {
    setSelectedMonth(current => new Date(current.getFullYear(), current.getMonth() - 1, 1));
    setShowAllTransactions(false);
  }, []);

  const exportBackup = useCallback(() => {
    const backup = JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      ...dataRef.current
    });
    const nativeBridge = window.RuangUangAndroid;
    if (nativeBridge) {
      nativeBridge.exportBackup(backup);
      return;
    }
    const file = new Blob([JSON.stringify(JSON.parse(backup), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ruanguang-${dateKey(today)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('File cadangan berhasil dibuat.');
  }, [showToast]);

  const importFile = useCallback(event => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran file cadangan maksimal 5 MB.');
      event.currentTarget.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => importBackup(reader.result);
    reader.onerror = error => {
      console.error('File cadangan tidak dapat dibaca.', error);
      showToast('File cadangan tidak dapat dibaca.');
    };
    reader.readAsText(file);
    event.currentTarget.value = '';
  }, [importBackup, showToast]);

  const openBankPicker = useCallback(() => {
    try {
      const nativeBridge = window.RuangUangAndroid;
      setBankApps(JSON.parse(nativeBridge.getLaunchableBankApps()));
      setSelectedBankPackages(JSON.parse(nativeBridge.getSelectedBankApps()).map(app => app.packageName));
      setDialogOpen('banks', true);
    } catch (error) {
      console.error('Daftar aplikasi bank tidak dapat dibuka.', error);
      showToast('Daftar aplikasi tidak tersedia.');
    }
  }, [setDialogOpen, showToast]);

  const toggleBankPackage = useCallback(packageName => {
    setSelectedBankPackages(current => current.includes(packageName)
      ? current.filter(item => item !== packageName)
      : [...current, packageName]);
  }, []);

  const saveBankApps = useCallback(() => {
    const nativeBridge = window.RuangUangAndroid;
    if (!nativeBridge.saveSelectedBankApps(JSON.stringify(selectedBankPackages))) {
      showToast('Pilihan aplikasi gagal disimpan.');
      return;
    }
    const selectedNames = bankApps
      .filter(app => selectedBankPackages.includes(app.packageName))
      .map(app => app.label)
      .filter(Boolean);
    const selectedSummary = selectedNames.length > 3
      ? `${selectedNames.slice(0, 3).join(', ')} dan ${selectedNames.length - 3} lainnya`
      : selectedNames.join(', ');
    setNotificationAccess(current => ({
      ...current,
      status: selectedSummary
        ? `Aktif untuk ${selectedSummary}.`
        : 'Izin aktif. Pilih aplikasi bank untuk mulai mencatat.'
    }));
    setDialogOpen('banks', false);
    showToast(`${selectedBankPackages.length} aplikasi dipilih.`);
  }, [bankApps, selectedBankPackages, setDialogOpen, showToast]);

  const syncNativeNotifications = useCallback(() => {
    const nativeBridge = window.RuangUangAndroid;
    if (!nativeBridge) return;
    try {
      const pending = JSON.parse(nativeBridge.getPendingTransactions());
      if (!Array.isArray(pending) || pending.length === 0) return;
      const current = dataRef.current;
      let nextTransactions = [...current.transactions];
      let latestTransactionDate = null;
      let addedCount = 0;

      for (const item of pending) {
        if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 120 ||
          !Number.isSafeInteger(Number(item.amount)) || Number(item.amount) <= 0 ||
          !['income', 'expense'].includes(item.type) ||
          typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) continue;
        if (nextTransactions.some(saved => saved.sourceId === item.id || saved.id === item.id)) continue;
        const bankName = typeof item.bankName === 'string' && item.bankName.trim()
          ? item.bankName.trim().slice(0, 60)
          : 'Bank';
        nextTransactions.push({
          id: `bank-${item.id}`,
          sourceId: item.id,
          type: item.type,
          amount: Number(item.amount),
          title: `${item.type === 'income' ? 'Pemasukan' : 'Pengeluaran'} ${bankName}`,
          category: 'Lainnya',
          date: item.date,
          createdAt: Date.now()
        });
        latestTransactionDate = item.date;
        addedCount++;
      }

      if (addedCount) {
        const nextData = { ...current, transactions: nextTransactions };
        if (!commitData(nextData)) return;
        if (latestTransactionDate) setSelectedMonth(new Date(`${latestTransactionDate}T00:00:00`));
      }
      for (const item of pending) {
        if (item && typeof item.id === 'string' && item.id.length <= 120) {
          nativeBridge.acknowledgeTransaction(item.id);
        }
      }
      if (addedCount) {
        setShowAllTransactions(false);
        showToast(`${addedCount} transaksi dari notifikasi bank ditambahkan.`);
      }
    } catch (error) {
      console.error('Transaksi dari notifikasi Android tidak dapat diproses.', error);
      showToast('Transaksi notifikasi belum berhasil disinkronkan.');
    }
  }, [commitData, showToast]);

  useEffect(() => {
    const nativeBridge = window.RuangUangAndroid;
    if (!nativeBridge) return undefined;
    const refreshNotificationAccess = () => {
      try {
        const enabled = nativeBridge.hasNotificationAccess();
        const selectedApps = JSON.parse(nativeBridge.getSelectedBankApps());
        const selectedNames = selectedApps.map(app => app.label).filter(Boolean);
        const selectedSummary = selectedNames.length > 3
          ? `${selectedNames.slice(0, 3).join(', ')} dan ${selectedNames.length - 3} lainnya`
          : selectedNames.join(', ');
        setNotificationAccess({
          enabled,
          status: enabled
            ? selectedSummary
              ? `Aktif untuk ${selectedSummary}.`
              : 'Izin aktif. Pilih aplikasi bank untuk mulai mencatat.'
            : 'Izin Android mencakup notifikasi perangkat; hanya aplikasi pilihan yang diproses.'
        });
      } catch (error) {
        console.error('Status akses notifikasi tidak dapat dibaca.', error);
        showToast('Status akses notifikasi belum tersedia.');
      }
    };

    window.ruangUangSyncNotifications = syncNativeNotifications;
    refreshNotificationAccess();
    window.addEventListener('focus', refreshNotificationAccess);
    const interval = window.setInterval(syncNativeNotifications, 2500);
    return () => {
      window.removeEventListener('focus', refreshNotificationAccess);
      window.clearInterval(interval);
      delete window.ruangUangSyncNotifications;
    };
  }, [showToast, syncNativeNotifications]);

  useEffect(() => {
    const registerServiceWorker = () => {
      if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('./sw.js').catch(error => {
          console.error('Service worker tidak dapat didaftarkan.', error);
        });
      }
    };
    const handleInstallPrompt = event => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
      showToast('RuangUang berhasil dipasang.');
    };
    if (document.readyState === 'complete') registerServiceWorker();
    else window.addEventListener('load', registerServiceWorker);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('load', registerServiceWorker);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [showToast]);

  const installApp = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  const openSavings = useCallback(goal => {
    setSavingsGoal(goal);
    setDialogOpen('savings', true);
  }, [setDialogOpen]);

  return (
    <div className="app-shell">
      <AppHeader />
      <Dashboard
        headerActions={(
          <HeaderActions
            installAvailable={Boolean(deferredPrompt)}
            onOpenTools={() => setDialogOpen('tools', true)}
            onOpenBackup={() => setDialogOpen('transfer', true)}
            onInstall={installApp}
          />
        )}
        notificationPanel={window.RuangUangAndroid ? (
          <NotificationPanel
          enabled={notificationAccess.enabled}
          status={notificationAccess.status}
          onEnable={() => window.RuangUangAndroid.openNotificationSettings()}
          onChooseApps={openBankPicker}
          />
        ) : null}
        data={data}
        today={today}
        selectedMonth={selectedMonth}
        hideBalance={hideBalance}
        onToggleBalance={() => setHideBalance(current => !current)}
        showAllTransactions={showAllTransactions}
        onChooseMonth={chooseMonth}
        onDeleteTransaction={deleteTransaction}
        onToggleAllTransactions={() => setShowAllTransactions(current => !current)}
        onPreviousMonth={showPreviousMonth}
        onAddBudget={openBudgetDialog}
        onDeleteBudget={deleteBudget}
        onAddGoal={() => setDialogOpen('goal', true)}
        onAddSavings={openSavings}
        onDeleteGoal={deleteGoal}
      />
      <footer className="app-footer">Keuangan lebih tenang <span>·</span> by ABZ</footer>
      <button id="add-transaction-button" className="add-transaction" type="button" onClick={() => {
        setTransactionType('expense');
        setDialogOpen('transaction', true);
      }}>
        <span aria-hidden="true">＋</span><span>Tambah transaksi</span>
      </button>
      <nav className="bottom-nav" aria-label="Navigasi utama">
        {[
          ['#overview', '◫', 'Beranda'],
          ['#transactions', '⇄', 'Aktivitas'],
          ['#budgets', '▤', 'Anggaran'],
          ['#goals', '◎', 'Target']
        ].map(([href, icon, label]) => (
          <a
            href={href}
            className={`nav-item ${activeNav === href ? 'active' : ''}`}
            key={href}
            onClick={() => setActiveNav(href)}
          >
            <span aria-hidden="true">{icon}</span><span>{label}</span>
          </a>
        ))}
      </nav>

      <TransactionDialog
        open={dialogs.transaction}
        onClose={() => setDialogOpen('transaction', false)}
        onSave={addTransaction}
        transactionType={transactionType}
        onChangeType={setTransactionType}
        initialDate={dateKey(today)}
      />
      <BudgetDialog
        open={dialogs.budget}
        onClose={() => setDialogOpen('budget', false)}
        onSave={addBudget}
        existingBudgets={data.budgets}
      />
      <GoalDialog
        open={dialogs.goal}
        onClose={() => setDialogOpen('goal', false)}
        onSave={addGoal}
      />
      <SavingsDialog
        open={dialogs.savings}
        onClose={() => setDialogOpen('savings', false)}
        onSave={addGoalSavings}
        goal={savingsGoal}
      />
      <TransferDialog
        open={dialogs.transfer}
        onClose={() => setDialogOpen('transfer', false)}
        onExport={exportBackup}
        onImportFile={importFile}
      />
      <BankAppsDialog
        open={dialogs.banks}
        onClose={() => setDialogOpen('banks', false)}
        apps={bankApps}
        selectedPackages={selectedBankPackages}
        onToggle={toggleBankPackage}
        onSave={saveBankApps}
      />
      <ToolsDialog
        open={dialogs.tools}
        onClose={() => setDialogOpen('tools', false)}
        onRateError={showRateStorageError}
      />
      <div id="toast" className={`toast ${toast ? 'show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}

export default App;

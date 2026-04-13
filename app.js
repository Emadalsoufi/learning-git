/**
 * app.js - التطبيق الرئيسي
 * يتضمن: تسجيل الدخول، التنقل، التصدير، الإعدادات
 */

let currentSection = 'dashboard';
const APP_PASSWORD = '1234'; // كلمة المرور الافتراضية

/**
 * تهيئة التطبيق
 */
async function initApp() {
  try {
    await openDatabase();
    const isNew = await seedDatabase();
    if (isNew) {
      console.log('Database seeded successfully');
    }

    // التحقق من تسجيل الدخول
    const isLoggedIn = sessionStorage.getItem('loggedIn');
    if (!isLoggedIn) {
      showLoginScreen();
    } else {
      hideLoginScreen();
      await navigateTo('dashboard');
    }

    // تسجيل Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(err => {
        console.log('SW registration failed:', err);
      });
    }
  } catch (err) {
    console.error('Init error:', err);
    showToast('خطأ في تهيئة التطبيق', 'error');
  }
}

/**
 * إظهار شاشة تسجيل الدخول
 */
function showLoginScreen() {
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('appContainer').style.display = 'none';
  document.getElementById('loginPassword').value = '';
  document.getElementById('loginError').textContent = '';
  // تركيز على حقل كلمة المرور
  setTimeout(() => document.getElementById('loginPassword').focus(), 300);
}

/**
 * إخفاء شاشة تسجيل الدخول
 */
function hideLoginScreen() {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('appContainer').style.display = 'block';
}

/**
 * محاولة تسجيل الدخول
 */
async function attemptLogin() {
  const password = document.getElementById('loginPassword').value;
  const savedPassword = await getSetting('appPassword');
  const correctPassword = savedPassword || APP_PASSWORD;

  if (password === correctPassword) {
    sessionStorage.setItem('loggedIn', 'true');
    hideLoginScreen();
    await navigateTo('dashboard');
    showToast('مرحباً بك! 👋', 'success');
  } else {
    document.getElementById('loginError').textContent = 'كلمة المرور غير صحيحة';
    document.getElementById('loginPassword').value = '';
    document.getElementById('loginPassword').classList.add('shake');
    setTimeout(() => document.getElementById('loginPassword').classList.remove('shake'), 500);
  }
}

/**
 * تسجيل الخروج
 */
function logout() {
  sessionStorage.removeItem('loggedIn');
  showLoginScreen();
  showToast('تم تسجيل الخروج', 'info');
}

/**
 * التنقل بين الأقسام
 */
async function navigateTo(section) {
  hideMoreMenu();

  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  
  const sectionEl = document.getElementById(`section-${section}`);
  if (sectionEl) {
    sectionEl.classList.add('active');
  }

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navItem = document.querySelector(`.nav-item[data-section="${section}"]`);
  if (navItem) navItem.classList.add('active');

  updateHeader(section);

  currentSection = section;
  switch (section) {
    case 'dashboard': await loadDashboard(); break;
    case 'sales': await initSalesPage(); break;
    case 'payments': await initPaymentsPage(); break;
    case 'customers': await initCustomersPage(); break;
    case 'custody': await initCustodyPage(); break;
    case 'expenses': await initExpensesPage(); break;
    case 'suppliers': await initSuppliersPage(); break;
    case 'rewards': await initRewardsPage(); break;
    case 'summary': await initSummaryPage(); break;
    case 'settings': await initSettingsPage(); break;
  }
}

/**
 * تحديث عنوان الهيدر
 */
function updateHeader(section) {
  const titles = {
    'dashboard': '🏠 الرئيسية',
    'sales': '🛒 إدخال مبيعات',
    'payments': '💰 المدفوعات',
    'customers': '👤 كشف حساب',
    'custody': '📦 أرصدة العهدة',
    'expenses': '💸 المصروفات',
    'suppliers': '🏭 مدفوعات الموردين',
    'rewards': '🎁 المكافآت',
    'summary': '📊 الملخص المالي',
    'settings': '⚙️ الإعدادات'
  };
  document.getElementById('headerTitle').textContent = titles[section] || 'نظام كروت الشبكة';
}

/**
 * تحميل لوحة التحكم
 */
async function loadDashboard() {
  const sales = await getAllRecords('sales');
  const payments = await getAllRecords('payments');
  const expenses = await getAllRecords('expenses');
  const supplierPayments = await getAllRecords('supplierPayments');

  const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalSupplierPayments = supplierPayments.reduce((sum, p) => sum + p.amount, 0);
  const netProfit = totalPayments - totalExpenses - totalSupplierPayments;

  document.getElementById('dashSales').textContent = formatCurrency(totalSales);
  document.getElementById('dashPayments').textContent = formatCurrency(totalPayments);
  document.getElementById('dashExpenses').textContent = formatCurrency(totalExpenses);
  document.getElementById('dashProfit').textContent = formatCurrency(netProfit);
  document.getElementById('dashProfitCard').style.borderColor = netProfit >= 0 ? 'var(--success)' : 'var(--danger)';

  await loadRecentActivity(sales, payments, expenses);
}

/**
 * تحميل آخر العمليات
 */
async function loadRecentActivity(sales, payments, expenses) {
  const container = document.getElementById('recentActivity');
  const allOps = [];

  sales.forEach(s => allOps.push({
    type: 'sale', icon: '🛒', iconClass: 'sale',
    title: `بيع لـ ${s.customer}`,
    amount: s.total, amountClass: '', date: s.date
  }));

  payments.forEach(p => allOps.push({
    type: 'payment', icon: '💰', iconClass: 'payment',
    title: `دفعة من ${p.customer}`,
    amount: p.amount, amountClass: 'positive', date: p.date
  }));

  expenses.forEach(e => allOps.push({
    type: 'expense', icon: '💸', iconClass: 'expense',
    title: `مصروف - ${e.category}`,
    amount: e.amount, amountClass: 'negative', date: e.date
  }));

  allOps.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (allOps.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">📋</div>
        <div class="text">لا توجد عمليات بعد<br><small style="color:var(--text-muted)">ابدأ بإضافة عملية بيع جديدة</small></div>
      </div>
    `;
    return;
  }

  let html = '';
  allOps.slice(0, 10).forEach(op => {
    html += `
      <div class="recent-item">
        <div class="recent-icon ${op.iconClass}">${op.icon}</div>
        <div class="recent-info">
          <div class="recent-title">${op.title}</div>
          <div class="recent-date">${formatDateTime(op.date)}</div>
        </div>
        <div class="recent-amount ${op.amountClass}">${formatCurrency(op.amount)}</div>
      </div>
    `;
  });

  container.innerHTML = html;
}

/**
 * إظهار/إخفاء القائمة الإضافية
 */
function toggleMoreMenu() {
  const menu = document.getElementById('moreMenu');
  const overlay = document.getElementById('moreOverlay');
  if (menu.classList.contains('show')) {
    hideMoreMenu();
  } else {
    menu.classList.add('show');
    overlay.classList.add('show');
  }
}

function hideMoreMenu() {
  document.getElementById('moreMenu').classList.remove('show');
  document.getElementById('moreOverlay').classList.remove('show');
}

/**
 * إظهار إشعار Toast
 */
function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

/**
 * تهيئة صفحة الإعدادات
 */
async function initSettingsPage() {
  const savedPass = await getSetting('appPassword');
  document.getElementById('settingsPassword').value = savedPass || APP_PASSWORD;
}

/**
 * حفظ كلمة المرور الجديدة
 */
async function savePassword() {
  const newPass = document.getElementById('settingsPassword').value.trim();
  if (!newPass || newPass.length < 4) {
    showToast('كلمة المرور يجب أن تكون 4 أحرف على الأقل', 'error');
    return;
  }
  await setSetting('appPassword', newPass);
  showToast('تم تحديث كلمة المرور بنجاح ✅', 'success');
}

// ============================
// تصدير البيانات
// ============================

/**
 * تصدير JSON (نسخة احتياطية)
 */
async function exportData() {
  try {
    const data = await exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `نسخة_احتياطية_${new Date().toISOString().split('T')[0]}.json`);
    showToast('تم تصدير النسخة الاحتياطية بنجاح ✅', 'success');
  } catch (err) {
    showToast('خطأ في التصدير', 'error');
  }
}

/**
 * تصدير Excel (CSV)
 */
async function exportExcel() {
  try {
    const sales = await getAllRecords('sales');
    const payments = await getAllRecords('payments');
    const expenses = await getAllRecords('expenses');
    const supplierPayments = await getAllRecords('supplierPayments');
    const custody = await getAllRecords('custody');
    const rewards = await getAllRecords('rewards');

    let csv = '\uFEFF'; // BOM for Arabic
    
    // المبيعات
    csv += '=== سجل المبيعات ===\n';
    csv += 'التاريخ,العميل,الصنف,الكمية,سعر الحبة,الإجمالي\n';
    sales.forEach(s => {
      csv += `${formatDate(s.date)},${s.customer},${s.product},${s.quantity},${s.price},${s.total}\n`;
    });

    csv += '\n=== سجل المدفوعات ===\n';
    csv += 'التاريخ,العميل,المبلغ,ملاحظة\n';
    payments.forEach(p => {
      csv += `${formatDate(p.date)},${p.customer},${p.amount},${p.note || ''}\n`;
    });

    csv += '\n=== المصروفات ===\n';
    csv += 'التاريخ,النوع,المبلغ,الوصف\n';
    expenses.forEach(e => {
      csv += `${formatDate(e.date)},${e.category},${e.amount},${e.description || ''}\n`;
    });

    csv += '\n=== مدفوعات الموردين ===\n';
    csv += 'التاريخ,المورد,المبلغ,الوصف\n';
    supplierPayments.forEach(p => {
      csv += `${formatDate(p.date)},${p.supplier},${p.amount},${p.description || ''}\n`;
    });

    csv += '\n=== أرصدة العهدة ===\n';
    csv += 'العميل,الصنف,الكمية المتبقية,الكمية الأصلية\n';
    custody.forEach(c => {
      csv += `${c.customer},${c.product},${c.quantity},${c.initialQuantity || c.quantity}\n`;
    });

    csv += '\n=== المكافآت ===\n';
    csv += 'التاريخ,العميل,الصنف,الكمية,السبب\n';
    rewards.forEach(r => {
      csv += `${formatDate(r.date)},${r.customer},${r.product},${r.quantity},${r.reason || ''}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    downloadBlob(blob, `تقرير_كروت_الشبكة_${new Date().toISOString().split('T')[0]}.csv`);
    showToast('تم تصدير ملف Excel بنجاح 📊', 'success');
  } catch (err) {
    console.error(err);
    showToast('خطأ في التصدير', 'error');
  }
}

/**
 * تصدير PDF (طباعة)
 */
async function exportPDF() {
  try {
    const sales = await getAllRecords('sales');
    const payments = await getAllRecords('payments');
    const expenses = await getAllRecords('expenses');
    const supplierPayments = await getAllRecords('supplierPayments');
    const custody = await getAllRecords('custody');

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalSupplier = supplierPayments.reduce((sum, p) => sum + p.amount, 0);
    const netProfit = totalPayments - totalExpenses - totalSupplier;

    // حساب أرصدة العملاء
    const customerSales = {};
    const customerPaymentsMap = {};
    sales.forEach(s => { customerSales[s.customer] = (customerSales[s.customer] || 0) + s.total; });
    payments.forEach(p => { customerPaymentsMap[p.customer] = (customerPaymentsMap[p.customer] || 0) + p.amount; });

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8">
<title>تقرير نظام كروت الشبكة</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Tajawal', sans-serif; direction: rtl; padding: 30px; color: #1a1a1a; background: white; }
  h1 { text-align: center; margin-bottom: 5px; color: #6366f1; font-size: 1.6rem; }
  .date { text-align: center; color: #666; margin-bottom: 25px; font-size: 0.9rem; }
  h2 { color: #6366f1; border-bottom: 2px solid #6366f1; padding-bottom: 5px; margin: 25px 0 12px 0; font-size: 1.1rem; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 0.85rem; }
  th { background: #f0f0ff; padding: 8px; text-align: right; border: 1px solid #ddd; font-weight: 700; }
  td { padding: 7px 8px; border: 1px solid #ddd; }
  .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 20px; }
  .summary-box { padding: 15px; border: 2px solid #e0e0e0; border-radius: 8px; text-align: center; }
  .summary-box .label { font-size: 0.85rem; color: #666; }
  .summary-box .value { font-size: 1.3rem; font-weight: 800; color: #333; margin-top: 4px; }
  .profit-box { border-color: ${netProfit >= 0 ? '#22c55e' : '#ef4444'}; }
  .profit-box .value { color: ${netProfit >= 0 ? '#22c55e' : '#ef4444'}; }
  .positive { color: #22c55e; } .negative { color: #ef4444; }
  @media print { body { padding: 15px; } }
</style>
</head>
<body>
<h1>📊 تقرير نظام كروت الشبكة</h1>
<div class="date">تاريخ التقرير: ${formatDateTime(getCurrentDate())} | العملة: ${CURRENCY_FULL}</div>

<div class="summary-grid">
  <div class="summary-box"><div class="label">إجمالي المبيعات</div><div class="value">${formatNumber(totalSales)} ${CURRENCY}</div></div>
  <div class="summary-box"><div class="label">المدفوعات المحصلة</div><div class="value">${formatNumber(totalPayments)} ${CURRENCY}</div></div>
  <div class="summary-box"><div class="label">المصروفات</div><div class="value">${formatNumber(totalExpenses)} ${CURRENCY}</div></div>
  <div class="summary-box profit-box"><div class="label">صافي الربح</div><div class="value">${formatNumber(netProfit)} ${CURRENCY}</div></div>
</div>

<h2>👥 أرصدة العملاء</h2>
<table>
<tr><th>العميل</th><th>المبيعات</th><th>المدفوع</th><th>المتبقي</th></tr>
${Object.keys(customerSales).map(c => {
  const s = customerSales[c] || 0;
  const p = customerPaymentsMap[c] || 0;
  const b = s - p;
  return `<tr><td>${c}</td><td>${formatNumber(s)}</td><td>${formatNumber(p)}</td><td class="${b > 0 ? 'negative' : 'positive'}">${formatNumber(b)}</td></tr>`;
}).join('')}
</table>

<h2>📦 أرصدة العهدة</h2>
<table>
<tr><th>العميل</th><th>الصنف</th><th>الكمية المتبقية</th></tr>
${custody.map(c => `<tr><td>${c.customer}</td><td>${c.product}</td><td>${c.quantity}</td></tr>`).join('')}
</table>

<h2>🛒 سجل المبيعات (آخر 50)</h2>
<table>
<tr><th>التاريخ</th><th>العميل</th><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>
${sales.sort((a,b) => new Date(b.date)-new Date(a.date)).slice(0,50).map(s =>
  `<tr><td>${formatDate(s.date)}</td><td>${s.customer}</td><td>${s.product}</td><td>${s.quantity}</td><td>${formatNumber(s.price)}</td><td>${formatNumber(s.total)}</td></tr>`
).join('')}
</table>

<h2>💰 سجل المدفوعات (آخر 50)</h2>
<table>
<tr><th>التاريخ</th><th>العميل</th><th>المبلغ</th><th>ملاحظة</th></tr>
${payments.sort((a,b) => new Date(b.date)-new Date(a.date)).slice(0,50).map(p =>
  `<tr><td>${formatDate(p.date)}</td><td>${p.customer}</td><td>${formatNumber(p.amount)}</td><td>${p.note || '-'}</td></tr>`
).join('')}
</table>

</body></html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
    showToast('تم فتح نافذة الطباعة/PDF 🖨️', 'info');
  } catch (err) {
    console.error(err);
    showToast('خطأ في إنشاء التقرير', 'error');
  }
}

/**
 * تحميل ملف
 */
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * استيراد بيانات
 */
function importData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (confirm('هل أنت متأكد؟ سيتم استبدال جميع البيانات الحالية.')) {
        await importAllData(data);
        showToast('تم استيراد البيانات بنجاح! 🔄', 'success');
        await navigateTo('dashboard');
      }
    } catch (err) {
      showToast('خطأ في قراءة الملف', 'error');
    }
  };
  input.click();
}

/**
 * إعادة تعيين البيانات
 */
async function resetData() {
  if (confirm('⚠️ هل أنت متأكد من حذف جميع البيانات؟\nلا يمكن التراجع عن هذا الإجراء!')) {
    if (confirm('تأكيد نهائي: سيتم حذف كل البيانات. هل تستمر؟')) {
      const stores = ['sales', 'payments', 'custody', 'expenses', 'supplierPayments', 'rewards'];
      for (const store of stores) {
        await clearStore(store);
      }
      await setSetting('isSeeded', false);
      await seedDatabase();
      showToast('تم إعادة تعيين البيانات 🔄', 'warning');
      await navigateTo('dashboard');
    }
  }
}

// تشغيل التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', initApp);

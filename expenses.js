/**
 * expenses.js - سجل المصروفات
 */

/**
 * تهيئة صفحة المصروفات
 */
async function initExpensesPage() {
  document.getElementById('expenseDate').textContent = formatDateTime(getCurrentDate());
  document.getElementById('expenseAmount').value = '';
  document.getElementById('expenseDesc').value = '';
  document.getElementById('expenseCategory').value = '';

  await loadExpensesList();
}

/**
 * حفظ المصروف
 */
async function saveExpense() {
  const category = document.getElementById('expenseCategory').value;
  const amount = parseFloat(document.getElementById('expenseAmount').value);
  const description = document.getElementById('expenseDesc').value.trim();

  if (!category) {
    showToast('يرجى اختيار نوع المصروف', 'error');
    return;
  }
  if (!amount || amount <= 0) {
    showToast('يرجى إدخال مبلغ صحيح', 'error');
    return;
  }

  await addRecord('expenses', {
    category,
    amount,
    description,
    date: getCurrentDate()
  });

  showToast(`تم تسجيل مصروف: ${formatNumber(amount)} - ${category}`, 'success');

  document.getElementById('expenseAmount').value = '';
  document.getElementById('expenseDesc').value = '';
  document.getElementById('expenseCategory').value = '';
  await loadExpensesList();
}

/**
 * تحميل قائمة المصروفات
 */
async function loadExpensesList() {
  const expenses = await getAllRecords('expenses');
  const container = document.getElementById('expensesList');

  if (expenses.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">💸</div>
        <div class="text">لا توجد مصروفات مسجلة</div>
      </div>
    `;
    return;
  }

  expenses.sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  let html = `
    <div class="grand-total" style="margin-bottom: 16px; margin-top: 0;">
      <span class="label">إجمالي المصروفات</span>
      <span class="value">${formatCurrency(totalExpenses)}</span>
    </div>
    <div class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>النوع</th>
            <th>المبلغ</th>
            <th>الوصف</th>
          </tr>
        </thead>
        <tbody>
  `;

  expenses.slice(0, 50).forEach(e => {
    html += `
      <tr>
        <td>${formatDate(e.date)}</td>
        <td><span class="badge badge-warning">${e.category}</span></td>
        <td class="amount negative">${formatCurrency(e.amount)}</td>
        <td>${e.description || '-'}</td>
      </tr>
    `;
  });

  html += '</tbody></table></div>';
  container.innerHTML = html;
}

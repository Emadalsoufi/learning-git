/**
 * customers.js - كشف حساب العميل
 */

/**
 * تهيئة صفحة كشف الحساب
 */
async function initCustomersPage() {
  const customers = await getAllRecords('customers');
  const select = document.getElementById('statementCustomer');
  select.innerHTML = '<option value="">-- اختر العميل --</option>';
  customers.forEach(c => {
    select.innerHTML += `<option value="${c.name}">${c.name}</option>`;
  });

  document.getElementById('customerStatement').innerHTML = `
    <div class="empty-state">
      <div class="icon">👤</div>
      <div class="text">اختر عميلاً لعرض كشف حسابه</div>
    </div>
  `;
}

/**
 * تحميل كشف حساب العميل
 */
async function loadCustomerStatement() {
  const customer = document.getElementById('statementCustomer').value;
  if (!customer) return;

  const sales = await getByIndex('sales', 'customer', customer);
  const payments = await getByIndex('payments', 'customer', customer);

  const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);
  const balance = totalSales - totalPayments;

  let balanceClass = 'zero';
  let balanceLabel = 'لا يوجد رصيد';
  if (balance > 0) {
    balanceClass = 'debt';
    balanceLabel = 'مبلغ مستحق';
  } else if (balance < 0) {
    balanceClass = 'credit';
    balanceLabel = 'رصيد زائد';
  }

  // دمج وترتيب العمليات
  const allOps = [];
  sales.forEach(s => allOps.push({
    date: s.date,
    type: 'sale',
    description: `${s.product} × ${s.quantity}`,
    debit: s.total,
    credit: 0
  }));
  payments.forEach(p => allOps.push({
    date: p.date,
    type: 'payment',
    description: p.note || 'دفعة',
    debit: 0,
    credit: p.amount
  }));

  allOps.sort((a, b) => new Date(a.date) - new Date(b.date));

  let html = `
    <div class="balance-card">
      <div class="balance-label">${balanceLabel}</div>
      <div class="balance-amount ${balanceClass}">${formatCurrency(Math.abs(balance))}</div>
      <div style="display: flex; justify-content: space-around; margin-top: 12px;">
        <div>
          <div style="color: var(--text-muted); font-size: 0.78rem;">إجمالي المبيعات</div>
          <div style="font-weight: 700; color: var(--danger);">${formatCurrency(totalSales)}</div>
        </div>
        <div>
          <div style="color: var(--text-muted); font-size: 0.78rem;">إجمالي المدفوعات</div>
          <div style="font-weight: 700; color: var(--success);">${formatCurrency(totalPayments)}</div>
        </div>
      </div>
    </div>
  `;

  if (allOps.length > 0) {
    html += `
      <div class="card">
        <div class="card-header">
          <span class="card-title">📋 تفاصيل الحركات</span>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>البيان</th>
                <th>مدين</th>
                <th>دائن</th>
              </tr>
            </thead>
            <tbody>
    `;

    let runningBalance = 0;
    allOps.forEach(op => {
      runningBalance += op.debit - op.credit;
      html += `
        <tr>
          <td>${formatDate(op.date)}</td>
          <td>${op.description}</td>
          <td class="amount ${op.debit > 0 ? 'negative' : ''}">${op.debit > 0 ? formatCurrency(op.debit) : '-'}</td>
          <td class="amount ${op.credit > 0 ? 'positive' : ''}">${op.credit > 0 ? formatCurrency(op.credit) : '-'}</td>
        </tr>
      `;
    });

    html += '</tbody></table></div></div>';
  } else {
    html += `
      <div class="empty-state">
        <div class="icon">📄</div>
        <div class="text">لا توجد حركات لهذا العميل</div>
      </div>
    `;
  }

  document.getElementById('customerStatement').innerHTML = html;
}

/**
 * summary.js - الملخص المالي العام
 * العملة: ريال يمني (ر.ي)
 */

/**
 * تهيئة صفحة الملخص المالي
 */
async function initSummaryPage() {
  await loadFinancialSummary();
}

/**
 * تحميل الملخص المالي
 */
async function loadFinancialSummary() {
  const sales = await getAllRecords('sales');
  const payments = await getAllRecords('payments');
  const expenses = await getAllRecords('expenses');
  const supplierPayments = await getAllRecords('supplierPayments');
  const rewards = await getAllRecords('rewards');
  const custody = await getAllRecords('custody');

  const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalSupplierPayments = supplierPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalRewards = rewards.reduce((sum, r) => sum + r.quantity, 0);
  const totalCustody = custody.reduce((sum, c) => sum + c.quantity, 0);
  const outstandingBalance = totalSales - totalPayments;
  const netProfit = totalPayments - totalExpenses - totalSupplierPayments;

  const customerSales = {};
  const customerPayments = {};
  sales.forEach(s => {
    customerSales[s.customer] = (customerSales[s.customer] || 0) + s.total;
  });
  payments.forEach(p => {
    customerPayments[p.customer] = (customerPayments[p.customer] || 0) + p.amount;
  });

  let debtorsCount = 0;
  for (const customer of Object.keys(customerSales)) {
    const debt = (customerSales[customer] || 0) - (customerPayments[customer] || 0);
    if (debt > 0) debtorsCount++;
  }

  const container = document.getElementById('summaryContent');

  container.innerHTML = `
    <div class="stats-grid" style="grid-template-columns: repeat(2, 1fr);">
      <div class="stat-card sales">
        <div class="stat-icon">🛒</div>
        <div class="stat-value">${formatCurrency(totalSales)}</div>
        <div class="stat-label">إجمالي المبيعات</div>
      </div>
      <div class="stat-card payments">
        <div class="stat-icon">💰</div>
        <div class="stat-value">${formatCurrency(totalPayments)}</div>
        <div class="stat-label">المدفوعات المحصلة</div>
      </div>
      <div class="stat-card expenses">
        <div class="stat-icon">💸</div>
        <div class="stat-value">${formatCurrency(totalExpenses)}</div>
        <div class="stat-label">المصروفات</div>
      </div>
      <div class="stat-card" style="position:relative; overflow:hidden;">
        <div style="position:absolute; top:0; left:0; right:0; height:3px; background: linear-gradient(135deg, #f97316, #ea580c); border-radius: var(--radius-lg) var(--radius-lg) 0 0;"></div>
        <div class="stat-icon">🏭</div>
        <div class="stat-value">${formatCurrency(totalSupplierPayments)}</div>
        <div class="stat-label">مدفوعات الموردين</div>
      </div>
    </div>

    <div class="card" style="text-align: center; border: 2px solid ${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'}; box-shadow: 0 0 20px ${netProfit >= 0 ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)'};">
      <div style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 8px;">صافي الربح</div>
      <div style="font-size: 2.2rem; font-weight: 900; color: ${netProfit >= 0 ? 'var(--success)' : 'var(--danger)'};">
        ${formatCurrency(netProfit)}
      </div>
      <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 8px;">
        المدفوعات - المصروفات - مدفوعات الموردين
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">📊 تفاصيل إضافية</span>
      </div>
      <div style="display: grid; gap: 12px;">
        <div class="custody-item">
          <span class="custody-product">💳 أرصدة مستحقة على العملاء</span>
          <span class="custody-qty ${outstandingBalance > 0 ? 'low' : 'ok'}">${formatCurrency(outstandingBalance)}</span>
        </div>
        <div class="custody-item">
          <span class="custody-product">👥 عملاء مدينون</span>
          <span class="custody-qty low">${debtorsCount}</span>
        </div>
        <div class="custody-item">
          <span class="custody-product">📦 إجمالي كروت العهدة المتبقية</span>
          <span class="custody-qty">${totalCustody}</span>
        </div>
        <div class="custody-item">
          <span class="custody-product">🎁 كروت مجانية ممنوحة</span>
          <span class="custody-qty">${totalRewards}</span>
        </div>
        <div class="custody-item">
          <span class="custody-product">📝 عدد عمليات البيع</span>
          <span class="custody-qty">${sales.length}</span>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <span class="card-title">👥 أرصدة العملاء</span>
      </div>
      ${generateCustomerBalancesTable(customerSales, customerPayments)}
    </div>
  `;
}

/**
 * إنشاء جدول أرصدة العملاء
 */
function generateCustomerBalancesTable(customerSales, customerPayments) {
  const allCustomers = new Set([...Object.keys(customerSales), ...Object.keys(customerPayments)]);
  
  if (allCustomers.size === 0) {
    return '<div class="empty-state"><div class="text">لا توجد بيانات بعد</div></div>';
  }

  let html = `
    <div class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            <th>العميل</th>
            <th>المبيعات</th>
            <th>المدفوع</th>
            <th>المتبقي</th>
          </tr>
        </thead>
        <tbody>
  `;

  allCustomers.forEach(customer => {
    const sales = customerSales[customer] || 0;
    const paid = customerPayments[customer] || 0;
    const balance = sales - paid;

    html += `
      <tr>
        <td>${customer}</td>
        <td class="amount">${formatCurrency(sales)}</td>
        <td class="amount positive">${formatCurrency(paid)}</td>
        <td class="amount ${balance > 0 ? 'negative' : balance < 0 ? 'positive' : ''}">${formatCurrency(balance)}</td>
      </tr>
    `;
  });

  html += '</tbody></table></div>';
  return html;
}

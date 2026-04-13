/**
 * suppliers.js - مدفوعات الموردين
 */

/**
 * تهيئة صفحة مدفوعات الموردين
 */
async function initSuppliersPage() {
  document.getElementById('supplierDate').textContent = formatDateTime(getCurrentDate());
  document.getElementById('supplierName').value = '';
  document.getElementById('supplierAmount').value = '';
  document.getElementById('supplierDesc').value = '';

  await loadSuppliersList();
}

/**
 * حفظ مدفوعة مورد
 */
async function saveSupplierPayment() {
  const supplier = document.getElementById('supplierName').value.trim();
  const amount = parseFloat(document.getElementById('supplierAmount').value);
  const description = document.getElementById('supplierDesc').value.trim();

  if (!supplier) {
    showToast('يرجى إدخال اسم المورد', 'error');
    return;
  }
  if (!amount || amount <= 0) {
    showToast('يرجى إدخال مبلغ صحيح', 'error');
    return;
  }

  await addRecord('supplierPayments', {
    supplier,
    amount,
    description,
    date: getCurrentDate()
  });

  showToast(`تم تسجيل مدفوعة: ${formatNumber(amount)} لـ ${supplier}`, 'success');

  document.getElementById('supplierName').value = '';
  document.getElementById('supplierAmount').value = '';
  document.getElementById('supplierDesc').value = '';
  await loadSuppliersList();
}

/**
 * تحميل قائمة مدفوعات الموردين
 */
async function loadSuppliersList() {
  const payments = await getAllRecords('supplierPayments');
  const container = document.getElementById('suppliersList');

  if (payments.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">🏭</div>
        <div class="text">لا توجد مدفوعات للموردين</div>
      </div>
    `;
    return;
  }

  payments.sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);

  let html = `
    <div class="grand-total" style="margin-bottom: 16px; margin-top: 0;">
      <span class="label">إجمالي المدفوعات</span>
      <span class="value">${formatCurrency(totalPayments)}</span>
    </div>
    <div class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>المورد</th>
            <th>المبلغ</th>
            <th>الوصف</th>
          </tr>
        </thead>
        <tbody>
  `;

  payments.slice(0, 50).forEach(p => {
    html += `
      <tr>
        <td>${formatDate(p.date)}</td>
        <td>${p.supplier}</td>
        <td class="amount negative">${formatCurrency(p.amount)}</td>
        <td>${p.description || '-'}</td>
      </tr>
    `;
  });

  html += '</tbody></table></div>';
  container.innerHTML = html;
}

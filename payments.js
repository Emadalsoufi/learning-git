/**
 * payments.js - سجل المدفوعات
 */

/**
 * تهيئة صفحة المدفوعات
 */
async function initPaymentsPage() {
  const customers = await getAllRecords('customers');
  const select = document.getElementById('paymentCustomer');
  select.innerHTML = '<option value="">-- اختر العميل --</option>';
  customers.forEach(c => {
    select.innerHTML += `<option value="${c.name}">${c.name}</option>`;
  });
  
  document.getElementById('paymentAmount').value = '';
  document.getElementById('paymentNote').value = '';
  document.getElementById('paymentDate').textContent = formatDateTime(getCurrentDate());

  await loadPaymentsList();
}

/**
 * حفظ الدفعة
 */
async function savePayment() {
  const customer = document.getElementById('paymentCustomer').value;
  const amount = parseFloat(document.getElementById('paymentAmount').value);
  const note = document.getElementById('paymentNote').value.trim();

  if (!customer) {
    showToast('يرجى اختيار العميل', 'error');
    return;
  }
  if (!amount || amount <= 0) {
    showToast('يرجى إدخال مبلغ صحيح', 'error');
    return;
  }

  await addRecord('payments', {
    customer,
    amount,
    note,
    date: getCurrentDate()
  });

  showToast(`تم تسجيل دفعة ${formatNumber(amount)} من ${customer}`, 'success');

  document.getElementById('paymentAmount').value = '';
  document.getElementById('paymentNote').value = '';
  await loadPaymentsList();
}

/**
 * تحميل قائمة المدفوعات
 */
async function loadPaymentsList() {
  const payments = await getAllRecords('payments');
  const container = document.getElementById('paymentsList');

  if (payments.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">💰</div>
        <div class="text">لا توجد مدفوعات مسجلة</div>
      </div>
    `;
    return;
  }

  // ترتيب من الأحدث
  payments.sort((a, b) => new Date(b.date) - new Date(a.date));

  let html = `
    <div class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>العميل</th>
            <th>المبلغ</th>
            <th>ملاحظة</th>
          </tr>
        </thead>
        <tbody>
  `;

  payments.slice(0, 50).forEach(p => {
    html += `
      <tr>
        <td>${formatDate(p.date)}</td>
        <td>${p.customer}</td>
        <td class="amount positive">${formatCurrency(p.amount)}</td>
        <td>${p.note || '-'}</td>
      </tr>
    `;
  });

  html += '</tbody></table></div>';
  container.innerHTML = html;
}

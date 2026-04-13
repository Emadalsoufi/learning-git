/**
 * rewards.js - سجل المكافآت
 * المكافأة: كرت فئة 300 إذا العهدة >= 60، وفئة 200 إذا أقل
 */

/**
 * تهيئة صفحة المكافآت
 */
async function initRewardsPage() {
  await loadRewardsList();
}

/**
 * تأكيد منح المكافأة (تلقائية عند تصفية العهدة)
 */
async function confirmReward() {
  const customer = document.getElementById('rewardModalCustomer').value;
  
  if (!customer) {
    showToast('خطأ في بيانات المكافأة', 'error');
    return;
  }

  // حساب إجمالي العهدة الأولية لتحديد فئة المكافأة
  const custodyRecords = await getByIndex('custody', 'customer', customer);
  const totalInitial = custodyRecords.reduce((sum, c) => sum + (c.initialQuantity || c.quantity), 0);
  const rewardProduct = getRewardCardType(totalInitial);

  await addRecord('rewards', {
    customer,
    product: rewardProduct,
    quantity: 1,
    reason: 'تصفية عهدة كاملة (إجمالي العهدة: ' + totalInitial + ')',
    date: getCurrentDate()
  });

  showToast(`تم منح ${rewardProduct} مجاني لـ ${customer} 🎁`, 'success');
  document.getElementById('rewardModal').classList.remove('show');
  
  if (document.getElementById('section-rewards').classList.contains('active')) {
    await loadRewardsList();
  }
}

/**
 * إلغاء المكافأة
 */
function cancelReward() {
  document.getElementById('rewardModal').classList.remove('show');
}

/**
 * إضافة مكافأة يدوية
 */
async function addManualReward() {
  const customer = document.getElementById('manualRewardCustomer').value;
  const product = document.getElementById('manualRewardProduct').value;
  const quantity = parseInt(document.getElementById('manualRewardQty').value) || 1;
  const reason = document.getElementById('manualRewardReason').value.trim() || 'مكافأة يدوية';

  if (!customer || !product) {
    showToast('يرجى ملء جميع الحقول', 'error');
    return;
  }

  await addRecord('rewards', {
    customer,
    product,
    quantity,
    reason,
    date: getCurrentDate()
  });

  showToast(`تم تسجيل المكافأة بنجاح 🎁`, 'success');
  document.getElementById('addRewardModal').classList.remove('show');
  await loadRewardsList();
}

/**
 * فتح نافذة إضافة مكافأة يدوية
 */
async function openAddRewardModal() {
  const customers = await getAllRecords('customers');
  const products = await getAllRecords('products');

  const customerSelect = document.getElementById('manualRewardCustomer');
  customerSelect.innerHTML = '<option value="">-- اختر العميل --</option>';
  customers.forEach(c => {
    customerSelect.innerHTML += `<option value="${c.name}">${c.name}</option>`;
  });

  const productSelect = document.getElementById('manualRewardProduct');
  productSelect.innerHTML = '<option value="">-- اختر الصنف --</option>';
  products.forEach(p => {
    productSelect.innerHTML += `<option value="${p.name}">${p.name}</option>`;
  });

  document.getElementById('manualRewardQty').value = 1;
  document.getElementById('manualRewardReason').value = '';
  document.getElementById('addRewardModal').classList.add('show');
}

/**
 * تحميل قائمة المكافآت
 */
async function loadRewardsList() {
  const rewards = await getAllRecords('rewards');
  const container = document.getElementById('rewardsList');

  if (rewards.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">🎁</div>
        <div class="text">لا توجد مكافآت مسجلة</div>
      </div>
    `;
    return;
  }

  rewards.sort((a, b) => new Date(b.date) - new Date(a.date));

  let html = `
    <div class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>العميل</th>
            <th>الصنف</th>
            <th>الكمية</th>
            <th>السبب</th>
          </tr>
        </thead>
        <tbody>
  `;

  rewards.forEach(r => {
    html += `
      <tr>
        <td>${formatDate(r.date)}</td>
        <td>${r.customer}</td>
        <td>${r.product}</td>
        <td>${r.quantity}</td>
        <td>${r.reason || '-'}</td>
      </tr>
    `;
  });

  html += '</tbody></table></div>';
  container.innerHTML = html;
}

/**
 * custody.js - أرصدة العهدة
 */

/**
 * تهيئة صفحة أرصدة العهدة
 */
async function initCustodyPage() {
  const customers = await getAllRecords('customers');
  const select = document.getElementById('custodyCustomer');
  select.innerHTML = '<option value="">-- جميع العملاء --</option>';
  customers.forEach(c => {
    select.innerHTML += `<option value="${c.name}">${c.name}</option>`;
  });

  await loadCustodyData();
}

/**
 * تحميل بيانات العهدة
 */
async function loadCustodyData() {
  const selectedCustomer = document.getElementById('custodyCustomer').value;
  let custodyRecords = await getAllRecords('custody');
  const container = document.getElementById('custodyList');

  if (selectedCustomer) {
    custodyRecords = custodyRecords.filter(c => c.customer === selectedCustomer);
  }

  if (custodyRecords.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">📦</div>
        <div class="text">لا توجد أرصدة عهدة</div>
      </div>
    `;
    return;
  }

  // تجميع حسب العميل
  const grouped = {};
  custodyRecords.forEach(c => {
    if (!grouped[c.customer]) grouped[c.customer] = [];
    grouped[c.customer].push(c);
  });

  let html = '';
  for (const [customer, items] of Object.entries(grouped)) {
    const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
    const hasLow = items.some(i => i.quantity > 0 && i.quantity <= 5);
    const allZero = items.every(i => i.quantity === 0);

    html += `
      <div class="card" style="animation-delay: 0.05s;">
        <div class="card-header">
          <span class="card-title">👤 ${customer}</span>
          ${allZero ? '<span class="badge badge-danger">تمت التصفية</span>' : 
            hasLow ? '<span class="badge badge-warning">كمية منخفضة</span>' :
            `<span class="badge badge-success">إجمالي: ${totalQty}</span>`}
        </div>
        <div class="custody-grid">
    `;

    items.forEach(item => {
      let qtyClass = 'ok';
      if (item.quantity === 0) qtyClass = 'zero';
      else if (item.quantity <= 5) qtyClass = 'low';

      html += `
        <div class="custody-item">
          <span class="custody-product">${item.product}</span>
          <span class="custody-qty ${qtyClass}">${item.quantity}</span>
        </div>
      `;
    });

    html += '</div></div>';
  }

  container.innerHTML = html;
}

/**
 * إضافة عهدة جديدة
 */
async function addNewCustody() {
  const customer = document.getElementById('newCustodyCustomer').value;
  const product = document.getElementById('newCustodyProduct').value;
  const quantity = parseInt(document.getElementById('newCustodyQty').value) || 0;

  if (!customer || !product || quantity <= 0) {
    showToast('يرجى ملء جميع الحقول', 'error');
    return;
  }

  // التحقق من وجود سجل
  const existing = await getOneByIndex('custody', 'customer_product', [customer, product]);
  if (existing) {
    existing.quantity += quantity;
    existing.updatedAt = getCurrentDate();
    await updateRecord('custody', existing);
    showToast(`تم تحديث عهدة ${customer} - ${product}: +${quantity}`, 'success');
  } else {
    await addRecord('custody', {
      customer,
      product,
      quantity,
      initialQuantity: quantity,
      createdAt: getCurrentDate()
    });
    showToast(`تمت إضافة عهدة جديدة لـ ${customer}`, 'success');
  }

  document.getElementById('addCustodyModal').classList.remove('show');
  await loadCustodyData();
}

/**
 * فتح نافذة إضافة عهدة
 */
async function openAddCustodyModal() {
  const customers = await getAllRecords('customers');
  const products = await getAllRecords('products');

  const customerSelect = document.getElementById('newCustodyCustomer');
  customerSelect.innerHTML = '<option value="">-- اختر العميل --</option>';
  customers.forEach(c => {
    customerSelect.innerHTML += `<option value="${c.name}">${c.name}</option>`;
  });

  const productSelect = document.getElementById('newCustodyProduct');
  productSelect.innerHTML = '<option value="">-- اختر الصنف --</option>';
  products.forEach(p => {
    productSelect.innerHTML += `<option value="${p.name}">${p.name}</option>`;
  });

  document.getElementById('newCustodyQty').value = '';
  document.getElementById('addCustodyModal').classList.add('show');
}

/**
 * sales.js - نموذج إدخال المبيعات
 */

let saleItems = [];
let saleItemCounter = 0;

/**
 * تهيئة صفحة المبيعات
 */
async function initSalesPage() {
  const customers = await getAllRecords('customers');
  const products = await getAllRecords('products');

  const customerSelect = document.getElementById('saleCustomer');
  customerSelect.innerHTML = '<option value="">-- اختر العميل --</option>';
  customers.forEach(c => {
    customerSelect.innerHTML += `<option value="${c.name}">${c.name}</option>`;
  });

  // تعيين التاريخ
  document.getElementById('saleDate').textContent = formatDateTime(getCurrentDate());

  // تفريغ البنود
  saleItems = [];
  saleItemCounter = 0;
  document.getElementById('saleItemsList').innerHTML = '';
  document.getElementById('saleGrandTotal').textContent = '0';

  // إضافة أول بند تلقائياً
  addSaleItem();
}

/**
 * إضافة بند جديد
 */
async function addSaleItem() {
  saleItemCounter++;
  const products = await getAllRecords('products');
  const itemId = `saleItem_${saleItemCounter}`;

  const itemHtml = `
    <div class="sale-item" id="${itemId}">
      <div class="sale-item-header">
        <span class="sale-item-number">صنف ${saleItemCounter}</span>
        <button class="btn-icon btn-danger" onclick="removeSaleItem('${itemId}')" title="حذف">✕</button>
      </div>
      <div class="sale-item-row">
        <div class="form-group">
          <label class="form-label">الصنف</label>
          <select class="form-control" onchange="calculateItemTotal('${itemId}')" id="${itemId}_product">
            <option value="">اختر الصنف</option>
            ${products.map(p => `<option value="${p.name}" data-price="${p.price}">${p.name}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">الكمية</label>
          <input type="number" class="form-control" id="${itemId}_qty" min="1" value="1" 
                 oninput="calculateItemTotal('${itemId}')" inputmode="numeric">
        </div>
      </div>
      <div class="sale-item-total">
        <span class="total-label">سعر الحبة: <span id="${itemId}_price">0</span></span>
        <span class="total-value" id="${itemId}_total">0</span>
      </div>
    </div>
  `;

  document.getElementById('saleItemsList').insertAdjacentHTML('beforeend', itemHtml);
  saleItems.push(itemId);
}

/**
 * حذف بند
 */
function removeSaleItem(itemId) {
  if (saleItems.length <= 1) {
    showToast('يجب وجود صنف واحد على الأقل', 'warning');
    return;
  }
  document.getElementById(itemId).remove();
  saleItems = saleItems.filter(id => id !== itemId);
  calculateGrandTotal();
}

/**
 * حساب إجمالي البند
 */
function calculateItemTotal(itemId) {
  const productSelect = document.getElementById(`${itemId}_product`);
  const qtyInput = document.getElementById(`${itemId}_qty`);
  const priceSpan = document.getElementById(`${itemId}_price`);
  const totalSpan = document.getElementById(`${itemId}_total`);

  const selectedOption = productSelect.options[productSelect.selectedIndex];
  const price = selectedOption ? parseFloat(selectedOption.getAttribute('data-price')) || 0 : 0;
  const qty = parseInt(qtyInput.value) || 0;
  const total = price * qty;

  priceSpan.textContent = formatNumber(price);
  totalSpan.textContent = formatNumber(total);

  calculateGrandTotal();
}

/**
 * حساب الإجمالي الكلي
 */
function calculateGrandTotal() {
  let grandTotal = 0;
  saleItems.forEach(itemId => {
    const el = document.getElementById(`${itemId}_total`);
    if (el) {
      grandTotal += parseFloat(el.textContent.replace(/[,٬]/g, '')) || 0;
    }
  });
  document.getElementById('saleGrandTotal').textContent = formatNumber(grandTotal);
}

/**
 * حفظ المبيعات
 */
async function saveSale() {
  const customer = document.getElementById('saleCustomer').value;
  if (!customer) {
    showToast('يرجى اختيار العميل', 'error');
    return;
  }

  const items = [];
  let hasError = false;

  for (const itemId of saleItems) {
    const productEl = document.getElementById(`${itemId}_product`);
    const qtyEl = document.getElementById(`${itemId}_qty`);

    if (!productEl || !qtyEl) continue;

    const product = productEl.value;
    const qty = parseInt(qtyEl.value) || 0;
    const selectedOption = productEl.options[productEl.selectedIndex];
    const price = selectedOption ? parseFloat(selectedOption.getAttribute('data-price')) || 0 : 0;

    if (!product) {
      showToast('يرجى اختيار جميع الأصناف', 'error');
      hasError = true;
      break;
    }

    if (qty <= 0) {
      showToast('الكمية يجب أن تكون أكبر من صفر', 'error');
      hasError = true;
      break;
    }

    items.push({ product, quantity: qty, price, total: price * qty });
  }

  if (hasError || items.length === 0) return;

  // حفظ كل بند كسجل مبيعات منفصل
  const date = getCurrentDate();
  let allSaved = true;

  for (const item of items) {
    try {
      await addRecord('sales', {
        customer,
        product: item.product,
        quantity: item.quantity,
        price: item.price,
        total: item.total,
        date
      });

      // تحديث أرصدة العهدة (خصم الكمية المباعة)
      await updateCustodyAfterSale(customer, item.product, item.quantity);
    } catch (err) {
      console.error('Error saving sale:', err);
      allSaved = false;
    }
  }

  if (allSaved) {
    const grandTotal = items.reduce((sum, item) => sum + item.total, 0);
    showToast(`تم حفظ المبيعات بنجاح - المبلغ: ${formatNumber(grandTotal)}`, 'success');
    
    // التحقق من تصفية العهدة
    await checkCustodyCleared(customer);
    
    // إعادة تهيئة النموذج
    initSalesPage();
  } else {
    showToast('حدث خطأ أثناء الحفظ', 'error');
  }
}

/**
 * تحديث أرصدة العهدة بعد البيع
 */
async function updateCustodyAfterSale(customer, product, soldQty) {
  try {
    const custodyRecord = await getOneByIndex('custody', 'customer_product', [customer, product]);
    if (custodyRecord) {
      custodyRecord.quantity = Math.max(0, custodyRecord.quantity - soldQty);
      custodyRecord.updatedAt = getCurrentDate();
      await updateRecord('custody', custodyRecord);
    }
  } catch (err) {
    console.error('Error updating custody:', err);
  }
}

/**
 * التحقق من تصفية العهدة بالكامل
 */
async function checkCustodyCleared(customer) {
  const custodyRecords = await getByIndex('custody', 'customer', customer);
  if (custodyRecords.length === 0) return;

  const allCleared = custodyRecords.every(c => c.quantity <= 0);
  if (allCleared) {
    // تنبيه المدير
    showRewardAlert(customer);
  }
}

/**
 * تنبيه المكافأة
 */
function showRewardAlert(customer) {
  const modalBody = document.getElementById('rewardModalBody');
  modalBody.innerHTML = `
    <div style="text-align: center; padding: 20px;">
      <div style="font-size: 3rem; margin-bottom: 16px;">🎉</div>
      <h3 style="margin-bottom: 8px;">تصفية عهدة كاملة!</h3>
      <p style="color: var(--text-secondary); margin-bottom: 16px;">
        العميل <strong>${customer}</strong> قام بتصفية جميع العهدة.
      </p>
      <p style="color: var(--warning);">هل تريد منح كرت مجاني كمكافأة؟</p>
    </div>
  `;
  document.getElementById('rewardModalCustomer').value = customer;
  document.getElementById('rewardModal').classList.add('show');
}

/**
 * data.js - البيانات الأولية للنظام
 * يحتوي على العملاء، المنتجات، وأرصدة العهد
 */

const INITIAL_CUSTOMERS = [
  'ينابيع الخير',
  'ابو سمير',
  'السامعي',
  'مكتبة الزهور',
  'بقالة البركة',
  'بقالة غزة',
  'ابو معتز'
];

const INITIAL_PRODUCTS = [
  { name: 'كرت فئة 100', price: 90 },
  { name: 'كرت فئة 200', price: 180 },
  { name: 'كرت فئة 300', price: 270 },
  { name: 'كرت فئة 500', price: 450 },
  { name: 'كرت فئة 1000', price: 900 }
];

const INITIAL_CUSTODY = [
  { customer: 'السامعي', product: 'كرت فئة 100', quantity: 100 },
  { customer: 'السامعي', product: 'كرت فئة 200', quantity: 100 },
  { customer: 'السامعي', product: 'كرت فئة 300', quantity: 100 },
  { customer: 'السامعي', product: 'كرت فئة 500', quantity: 15 },
  { customer: 'ابو سمير', product: 'كرت فئة 100', quantity: 60 },
  { customer: 'ابو سمير', product: 'كرت فئة 200', quantity: 60 },
  { customer: 'ابو سمير', product: 'كرت فئة 300', quantity: 60 },
  { customer: 'ابو سمير', product: 'كرت فئة 500', quantity: 30 },
  { customer: 'مكتبة الزهور', product: 'كرت فئة 100', quantity: 20 },
  { customer: 'مكتبة الزهور', product: 'كرت فئة 200', quantity: 20 },
  { customer: 'مكتبة الزهور', product: 'كرت فئة 300', quantity: 10 },
  { customer: 'بقالة غزة', product: 'كرت فئة 100', quantity: 10 },
  { customer: 'بقالة غزة', product: 'كرت فئة 200', quantity: 10 },
  { customer: 'بقالة غزة', product: 'كرت فئة 300', quantity: 10 },
  { customer: 'بقالة غزة', product: 'كرت فئة 500', quantity: 5 },
  { customer: 'بقالة البركة', product: 'كرت فئة 100', quantity: 10 },
  { customer: 'بقالة البركة', product: 'كرت فئة 200', quantity: 10 },
  { customer: 'بقالة البركة', product: 'كرت فئة 300', quantity: 10 },
  { customer: 'بقالة البركة', product: 'كرت فئة 500', quantity: 5 }
];

const EXPENSE_CATEGORIES = ['عمال', 'إيجار', 'كهرباء', 'مواصلات', 'صيانة', 'أخرى'];
const CURRENCY = 'ر.ي';
const CURRENCY_FULL = 'ريال يمني';

/**
 * تحديد فئة كرت المكافأة بناءً على حجم العهدة الأولية
 * إذا العهدة 100 أو 60 => كرت فئة 300
 * إذا أقل => كرت فئة 200
 */
function getRewardCardType(totalInitialCustody) {
  if (totalInitialCustody >= 60) {
    return 'كرت فئة 300';
  } else {
    return 'كرت فئة 200';
  }
}

/**
 * تحميل البيانات الأولية عند أول استخدام
 */
async function seedDatabase() {
  const isSeeded = await getSetting('isSeeded');
  if (isSeeded) return false;

  // إضافة العملاء
  for (const name of INITIAL_CUSTOMERS) {
    await addRecord('customers', { name, createdAt: new Date().toISOString() });
  }

  // إضافة المنتجات
  for (const product of INITIAL_PRODUCTS) {
    await addRecord('products', { name: product.name, price: product.price, createdAt: new Date().toISOString() });
  }

  // إضافة أرصدة العهد
  for (const custody of INITIAL_CUSTODY) {
    await addRecord('custody', {
      customer: custody.customer,
      product: custody.product,
      quantity: custody.quantity,
      initialQuantity: custody.quantity,
      createdAt: new Date().toISOString()
    });
  }

  await setSetting('isSeeded', true);
  return true;
}

/**
 * تنسيق التاريخ بالعربي
 */
function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
}

/**
 * تنسيق التاريخ والوقت
 */
function formatDateTime(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * الحصول على التاريخ الحالي بتنسيق ISO
 */
function getCurrentDate() {
  return new Date().toISOString();
}

/**
 * تنسيق الأرقام بفواصل
 */
function formatNumber(num) {
  return Number(num).toLocaleString('ar-EG');
}

/**
 * تنسيق المبلغ مع العملة
 */
function formatCurrency(num) {
  return formatNumber(num) + ' ' + CURRENCY;
}

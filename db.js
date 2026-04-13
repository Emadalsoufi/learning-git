/**
 * db.js - قاعدة البيانات المحلية (IndexedDB)
 * نظام إدارة مبيعات كروت الشبكة
 */

const DB_NAME = 'CardSalesDB';
const DB_VERSION = 1;
let db = null;

/**
 * فتح/إنشاء قاعدة البيانات
 */
function openDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      // العملاء
      if (!database.objectStoreNames.contains('customers')) {
        const customerStore = database.createObjectStore('customers', { keyPath: 'id', autoIncrement: true });
        customerStore.createIndex('name', 'name', { unique: true });
      }

      // المنتجات
      if (!database.objectStoreNames.contains('products')) {
        const productStore = database.createObjectStore('products', { keyPath: 'id', autoIncrement: true });
        productStore.createIndex('name', 'name', { unique: true });
      }

      // المبيعات
      if (!database.objectStoreNames.contains('sales')) {
        const salesStore = database.createObjectStore('sales', { keyPath: 'id', autoIncrement: true });
        salesStore.createIndex('customer', 'customer', { unique: false });
        salesStore.createIndex('date', 'date', { unique: false });
        salesStore.createIndex('product', 'product', { unique: false });
      }

      // المدفوعات
      if (!database.objectStoreNames.contains('payments')) {
        const paymentStore = database.createObjectStore('payments', { keyPath: 'id', autoIncrement: true });
        paymentStore.createIndex('customer', 'customer', { unique: false });
        paymentStore.createIndex('date', 'date', { unique: false });
      }

      // أرصدة العهدة
      if (!database.objectStoreNames.contains('custody')) {
        const custodyStore = database.createObjectStore('custody', { keyPath: 'id', autoIncrement: true });
        custodyStore.createIndex('customer', 'customer', { unique: false });
        custodyStore.createIndex('product', 'product', { unique: false });
        custodyStore.createIndex('customer_product', ['customer', 'product'], { unique: true });
      }

      // المصروفات
      if (!database.objectStoreNames.contains('expenses')) {
        const expenseStore = database.createObjectStore('expenses', { keyPath: 'id', autoIncrement: true });
        expenseStore.createIndex('category', 'category', { unique: false });
        expenseStore.createIndex('date', 'date', { unique: false });
      }

      // مدفوعات الموردين
      if (!database.objectStoreNames.contains('supplierPayments')) {
        const supplierStore = database.createObjectStore('supplierPayments', { keyPath: 'id', autoIncrement: true });
        supplierStore.createIndex('supplier', 'supplier', { unique: false });
        supplierStore.createIndex('date', 'date', { unique: false });
      }

      // المكافآت
      if (!database.objectStoreNames.contains('rewards')) {
        const rewardStore = database.createObjectStore('rewards', { keyPath: 'id', autoIncrement: true });
        rewardStore.createIndex('customer', 'customer', { unique: false });
        rewardStore.createIndex('date', 'date', { unique: false });
      }

      // الإعدادات
      if (!database.objectStoreNames.contains('settings')) {
        database.createObjectStore('settings', { keyPath: 'key' });
      }
    };
  });
}

/**
 * إضافة سجل جديد
 */
async function addRecord(storeName, data) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.add(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * تحديث سجل
 */
async function updateRecord(storeName, data) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * حذف سجل
 */
async function deleteRecord(storeName, id) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * جلب سجل بالمعرف
 */
async function getRecord(storeName, id) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * جلب جميع السجلات
 */
async function getAllRecords(storeName) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * جلب سجلات بالفهرس
 */
async function getByIndex(storeName, indexName, value) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index(indexName);
    const request = index.getAll(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * جلب سجل واحد بالفهرس
 */
async function getOneByIndex(storeName, indexName, value) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index(indexName);
    const request = index.get(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * عد السجلات
 */
async function countRecords(storeName) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.count();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * مسح جميع السجلات من store
 */
async function clearStore(storeName) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * جلب إعداد
 */
async function getSetting(key) {
  const result = await getRecord('settings', key);
  return result ? result.value : null;
}

/**
 * حفظ إعداد
 */
async function setSetting(key, value) {
  return updateRecord('settings', { key, value });
}

/**
 * تصدير جميع البيانات كـ JSON
 */
async function exportAllData() {
  const stores = ['customers', 'products', 'sales', 'payments', 'custody', 'expenses', 'supplierPayments', 'rewards', 'settings'];
  const data = {};
  for (const store of stores) {
    data[store] = await getAllRecords(store);
  }
  return data;
}

/**
 * استيراد البيانات من JSON
 */
async function importAllData(data) {
  const stores = ['customers', 'products', 'sales', 'payments', 'custody', 'expenses', 'supplierPayments', 'rewards', 'settings'];
  for (const storeName of stores) {
    if (data[storeName]) {
      await clearStore(storeName);
      for (const record of data[storeName]) {
        await addRecord(storeName, record);
      }
    }
  }
}

/**
 * Code.gs
 * Backend untuk Aplikasi KasirPro menggunakan Google Spreadsheet.
 * 
 * CARA SETUP DATABASE OTOMATIS:
 * 1. Buka file Spreadsheet kosong baru.
 * 2. Buka menu Ekstensi > Apps Script.
 * 3. Hapus kode default, paste seluruh kode ini.
 * 4. Ganti 'ID_SPREADSHEET_ANDA_DISINI' dengan ID Spreadsheet Anda (di baris bawah).
 * 5. Di bagian atas editor (toolbar), pilih fungsi "setupDatabase", lalu klik tombol "Jalankan" (Run).
 * 6. Beri izin (Review Permissions) jika diminta.
 * 7. Cek Spreadsheet Anda, tab dan header-nya sudah terbuat otomatis!
 * 8. Lakukan "Deploy as Web App" dan salin URL Web App ke js/api.js.
 */

const SHEET_ID = 'ID_SPREADSHEET_ANDA_DISINI';

/**
 * FUNGSI SETUP: Jalankan fungsi ini SATU KALI dari editor Apps Script
 * untuk membuat semua sheet dan header yang dibutuhkan secara otomatis.
 */
function setupDatabase() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  
  // Definisi struktur Sheet dan Header
  const schema = {
    'Produk': ['id', 'nama_produk', 'kategori', 'harga_modal', 'harga_jual', 'stok', 'foto'],
    'Transactions': ['id_transaksi', 'tanggal', 'pelanggan', 'items', 'subtotal', 'pajak', 'diskon', 'total', 'pembayaran', 'status', 'kasir'],
    'StockHistory': ['id', 'tanggal', 'produk_id', 'nama_produk', 'tipe', 'qty', 'keterangan', 'petugas'],
    'Customers': ['id', 'nama', 'whatsapp', 'poin_member'],
    'Settings': ['key', 'value'],
    'User': ['id', 'username', 'password', 'role', 'nama_lengkap']
  };

  // Iterasi dan buat Sheet serta Header
  for (const sheetName in schema) {
    let sheet = ss.getSheetByName(sheetName);
    
    // Jika sheet belum ada, buat sheet baru
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    
    // Set Header di baris pertama
    const headers = schema[sheetName];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f3f3");
      
      // Khusus untuk sheet User, isikan akun admin default pertama kali
      if (sheetName === 'User') {
        sheet.appendRow(['U-001', 'admin', 'admin123', 'admin', 'Administrator']);
      }
    }
  }
  
  // Hapus "Sheet1" bawaan jika masih ada
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }
  
  Logger.log("Setup Database Selesai! Semua sheet dan header telah berhasil dibuat.");
}

// =====================================================================
// API ROUTES (GET / POST)
// =====================================================================

function doGet(e) {
  const action = e.parameter.action;
  
  if (action === 'getProducts') {
    return ContentService.createTextOutput(JSON.stringify({
      status: 'success',
      data: getProducts()
    })).setMimeType(ContentService.MimeType.JSON);
  }
  
  return ContentService.createTextOutput(JSON.stringify({
    status: 'error',
    message: 'Action not valid'
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    
    if (action === 'saveTransaction') {
      const result = saveTransaction(data.data);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'addProduct') {
      const result = addProduct(data.data);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'login') {
      const result = checkLogin(data.data);
      return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({
      status: 'error',
      message: 'Action not valid'
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: 'error',
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// =====================================================================
// FUNGSI DATABASE
// =====================================================================

function checkLogin(loginData) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('User');
  
  if (!sheet) {
    return { status: 'error', message: 'Sheet User tidak ditemukan' };
  }
  
  const data = sheet.getDataRange().getValues();
  // Format: id, username, password, role, nama_lengkap
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] == loginData.username && data[i][2] == loginData.password) {
      return { 
        status: 'success', 
        message: 'Login berhasil', 
        user: {
          id: data[i][0],
          username: data[i][1],
          role: data[i][3],
          nama: data[i][4]
        }
      };
    }
  }
  
  return { status: 'error', message: 'Username atau password salah' };
}

function getProducts() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('Produk');
  
  if (!sheet) return [];
  
  const data = sheet.getDataRange().getValues();
  const products = [];
  
  for (let i = 1; i < data.length; i++) {
    products.push({
      id: data[i][0],
      name: data[i][1],
      category: data[i][2],
      capital_price: data[i][3],
      price: data[i][4],
      stock: data[i][5],
      photo: data[i][6]
    });
  }
  
  return products;
}

function saveTransaction(trxData) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  
  const sheetTrx = ss.getSheetByName('Transactions');
  if (!sheetTrx) return { status: 'error', message: 'Sheet Transactions tidak ditemukan' };

  const trxId = 'TRX-' + new Date().getTime();
  const dateStr = new Date().toLocaleString('id-ID');
  
  // trxData.items adalah array of object. Kita ubah ke JSON string
  const itemsJson = JSON.stringify(trxData.items || []);
  
  sheetTrx.appendRow([
    trxId,
    dateStr,
    trxData.customer || 'Umum',
    itemsJson,
    trxData.subtotal || 0,
    trxData.tax || 0,
    trxData.discount || 0,
    trxData.total || 0,
    trxData.paymentMethod || 'cash',
    'Selesai',
    trxData.cashier || 'Admin'
  ]);
  
  // Update stok & catat ke riwayat
  if (trxData.items && trxData.items.length > 0) {
    trxData.items.forEach(function(item) {
      updateStock(item.id, item.qty, trxId, trxData.cashier || 'Admin');
    });
  }
  
  return { status: 'success', message: 'Transaksi berhasil disimpan', trxId: trxId };
}

function updateStock(productId, qtySold, trxId, cashier) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheetProd = ss.getSheetByName('Produk');
  const data = sheetProd.getDataRange().getValues();
  let productName = "Unknown";
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] == productId) {
      productName = data[i][1];
      const currentStock = data[i][5];
      const newStock = parseInt(currentStock) - parseInt(qtySold);
      sheetProd.getRange(i + 1, 6).setValue(newStock);
      break;
    }
  }

  // Catat ke StockHistory
  const sheetHistory = ss.getSheetByName('StockHistory');
  if (sheetHistory) {
    const historyId = 'STK-' + new Date().getTime();
    const dateStr = new Date().toLocaleString('id-ID');
    sheetHistory.appendRow([
      historyId,
      dateStr,
      productId,
      productName,
      'Keluar',
      '-' + qtySold,
      'Penjualan ' + trxId,
      cashier
    ]);
  }
}

function addProduct(productData) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName('Produk');
  
  const prodId = 'PROD-' + new Date().getTime();
  let imageUrl = '';
  
  if (productData.imageFile && productData.imageFilename) {
    imageUrl = uploadImageToDrive(productData.imageFile, productData.imageFilename, productData.imageMime);
  }
  
  sheet.appendRow([
    prodId,
    productData.name,
    productData.category,
    productData.capital || 0,
    productData.price,
    productData.stock || 0,
    imageUrl
  ]);
  
  return { status: 'success', message: 'Produk berhasil ditambahkan', prodId: prodId };
}

function uploadImageToDrive(base64Data, filename, mimeType) {
  const folderName = "KasirPro_Images";
  let folder;
  const folders = DriveApp.getFoldersByName(folderName);
  
  if (folders.hasNext()) {
    folder = folders.next();
  } else {
    folder = DriveApp.createFolder(folderName);
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  }
  
  const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType || 'image/png', filename);
  const file = folder.createFile(blob);
  
  return file.getUrl();
}

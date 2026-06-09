/**
 * api.js
 * Menangani komunikasi dengan Google Apps Script Backend.
 */

// URL default (Aman, tidak mengandung data sensitif)
let GAS_WEB_APP_URL = "https://script.google.com/macros/s/ISI_DENGAN_URL/exec";

// Coba ambil dari localStorage (berguna untuk versi website live GitHub Pages)
const savedUrl = localStorage.getItem('kasirProGasUrl');
if (savedUrl && savedUrl.includes('script.google.com')) {
    GAS_WEB_APP_URL = savedUrl;
} else if (!GAS_WEB_APP_URL.includes("AKfyc")) {
    // Jika belum diatur dan sedang diakses dari web browser, minta pengguna memasukkan URL
    // (Ini hanya muncul sekali sampai mereka mengatur URL di pengaturan)
    console.warn("URL Google Apps Script belum diatur!");
}

const api = {
    // Mode offline sederhana: Jika URL belum diisi atau fetch gagal, gunakan mock/offline data
    async fetchProducts() {
        if (GAS_WEB_APP_URL.includes("ISI_DENGAN_URL")) {
            console.log("Menggunakan data lokal (GAS URL belum diatur).");
            return posApp.products; // Fallback to local mock data
        }

        try {
            const response = await fetch(`${GAS_WEB_APP_URL}?action=getProducts`);
            const data = await response.json();
            if (data.status === 'success') {
                return data.data;
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            console.error("Gagal mengambil data produk:", error);
            // Fallback to local data
            return posApp.products;
        }
    },

    async saveTransaction(transactionData) {
        if (GAS_WEB_APP_URL.includes("ISI_DENGAN_URL")) {
            console.log("Menyimpan transaksi secara lokal (Offline mode).", transactionData);
            return { status: 'success', message: 'Disimpan lokal' };
        }

        try {
            const response = await fetch(GAS_WEB_APP_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8',
                },
                // Menggunakan JSON.stringify karena Google Apps Script membutuhkan text/plain untuk CORS yang mudah
                body: JSON.stringify({
                    action: 'saveTransaction',
                    data: transactionData
                })
            });
            const data = await response.json();
            return data;
        } catch (error) {
            console.error("Gagal menyimpan transaksi:", error);
            return { status: 'error', message: error.message };
        }
    },

    async addProduct(productData) {
        if (GAS_WEB_APP_URL.includes("ISI_DENGAN_URL")) {
            console.log("Mode offline: Menambahkan produk lokal.", productData);
            return { status: 'success', message: 'Disimpan lokal' };
        }

        try {
            const response = await fetch(GAS_WEB_APP_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8',
                },
                body: JSON.stringify({
                    action: 'addProduct',
                    data: productData
                })
            });
            const data = await response.json();
            return data;
        } catch (error) {
            console.error("Gagal menyimpan produk:", error);
            return { status: 'error', message: error.message };
        }
    },

    async login(username, password) {
        if (GAS_WEB_APP_URL.includes("ISI_DENGAN_URL")) {
            console.log("Mode offline: simulasi login lokal.");
            if (username === 'admin' && password === 'admin123') {
                return { status: 'success', user: { nama: 'Admin Offline' } };
            }
            return { status: 'error', message: 'Offline Mode: Gunakan admin/admin123' };
        }

        try {
            const response = await fetch(GAS_WEB_APP_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8',
                },
                body: JSON.stringify({
                    action: 'login',
                    data: { username, password }
                })
            });
            const data = await response.json();
            return data;
        } catch (error) {
            console.error("Gagal login:", error);
            return { status: 'error', message: error.message };
        }
    }
};

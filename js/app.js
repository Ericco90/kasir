/**
 * app.js
 * Menangani logic utama UI: Navigasi SPA, Sidebar, Tema, dan Chart.
 */

const app = {
    init() {
        this.cacheDOM();
        this.bindEvents();
        this.initTheme();
        this.initChart();
    },

    cacheDOM() {
        this.sidebar = document.getElementById('sidebar');
        this.toggleBtn = document.getElementById('toggleSidebar');
        this.navItems = document.querySelectorAll('.nav-item');
        this.viewSections = document.querySelectorAll('.view-section');
        this.pageTitle = document.getElementById('pageTitle');
        this.themeToggleBtn = document.getElementById('themeToggle');
    },

    bindEvents() {
        // Toggle Sidebar
        if (this.toggleBtn) {
            this.toggleBtn.addEventListener('click', () => {
                this.sidebar.classList.toggle('collapsed');
            });
        }

        // Navigation
        this.navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const targetView = item.getAttribute('data-target');
                if (targetView) {
                    this.navigate(targetView, item);
                }
            });
        });

        // Theme Toggle
        if (this.themeToggleBtn) {
            this.themeToggleBtn.addEventListener('click', () => {
                this.toggleTheme();
            });
        }
    },

    navigate(viewId, activeNavItem) {
        // Update Nav Active State
        this.navItems.forEach(nav => nav.classList.remove('active'));
        activeNavItem.classList.add('active');

        // Update View
        this.viewSections.forEach(section => {
            section.classList.remove('active');
        });
        const targetSection = document.getElementById(`view-${viewId}`);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Update Title
        const titleText = activeNavItem.querySelector('.nav-text').innerText;
        this.pageTitle.innerText = titleText;
    },

    initTheme() {
        // Check local storage for theme preference
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-mode');
            this.themeToggleBtn.querySelector('.material-symbols-rounded').innerText = 'light_mode';
        }
    },

    toggleTheme() {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        
        if (isDark) {
            localStorage.setItem('theme', 'dark');
            this.themeToggleBtn.querySelector('.material-symbols-rounded').innerText = 'light_mode';
        } else {
            localStorage.setItem('theme', 'light');
            this.themeToggleBtn.querySelector('.material-symbols-rounded').innerText = 'dark_mode';
        }
        
        // Update Chart colors if needed
        this.initChart();
    },

    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
        }
    },

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
        }
    },

    formatCurrency(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    },

    initChart() {
        const ctx = document.getElementById('salesChart');
        if (!ctx) return;

        // Destroy existing chart if re-initializing (for theme change)
        if (window.salesChartInstance) {
            window.salesChartInstance.destroy();
        }

        const isDark = document.body.classList.contains('dark-mode');
        const textColor = isDark ? '#CBD5E1' : '#64748B';
        const gridColor = isDark ? '#334155' : '#E2E8F0';

        window.salesChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
                datasets: [{
                    label: 'Penjualan',
                    data: [1200000, 1900000, 1500000, 2100000, 1800000, 2500000, 2800000],
                    borderColor: '#14B8A6',
                    backgroundColor: 'rgba(20, 184, 166, 0.1)',
                    borderWidth: 2,
                    pointBackgroundColor: '#14B8A6',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return app.formatCurrency(context.raw);
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: gridColor, drawBorder: false },
                        ticks: {
                            color: textColor,
                            callback: function(value) {
                                return value / 1000 + 'k';
                            }
                        }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: textColor }
                    }
                }
            }
        });
    },

    async doLogin() {
        const user = document.getElementById('loginUsername').value;
        const pass = document.getElementById('loginPassword').value;
        const btn = document.querySelector('#loginScreen button');

        if (!user || !pass) {
            alert('Username dan password harus diisi!');
            return;
        }

        // Cek apakah URL Apps Script sudah diset (mencegah error di versi GitHub Pages)
        if (typeof GAS_WEB_APP_URL !== 'undefined' && GAS_WEB_APP_URL.includes("ISI_DENGAN_URL")) {
            const promptUrl = prompt("SISTEM KEAMANAN: URL Database belum ditemukan!\n\nSilakan masukkan URL Web App Google Apps Script Anda (Berakhiran /exec) untuk menghubungkan aplikasi ke Spreadsheet Anda:");
            if (promptUrl && promptUrl.includes("script.google.com") && promptUrl.endsWith("/exec")) {
                localStorage.setItem('kasirProGasUrl', promptUrl);
                GAS_WEB_APP_URL = promptUrl;
                alert("URL berhasil disimpan! Silakan klik Login lagi.");
                return;
            } else {
                alert("URL tidak valid. Login dibatalkan.");
                return;
            }
        }

        btn.innerText = "Memeriksa...";
        btn.disabled = true;

        const result = await api.login(user, pass);

        if (result && result.status === 'success') {
            document.getElementById('loginScreen').classList.remove('active');
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('userName', result.user.nama || 'Admin Toko');
            
            const userNameEl = document.querySelector('.user-name');
            if (userNameEl) userNameEl.innerText = result.user.nama || 'Admin Toko';
        } else {
            alert(result ? result.message : 'Gagal terhubung ke server.');
        }

        btn.innerText = "Login Sekarang";
        btn.disabled = false;
    },

    checkLogin() {
        const isLoggedIn = localStorage.getItem('isLoggedIn');
        if (isLoggedIn === 'true') {
            const loginScreen = document.getElementById('loginScreen');
            if (loginScreen) loginScreen.classList.remove('active');
            
            const savedName = localStorage.getItem('userName');
            if (savedName) {
                const userNameEl = document.querySelector('.user-name');
                if (userNameEl) userNameEl.innerText = savedName;
                const avatarEl = document.getElementById('userAvatarInitials');
                if (avatarEl) avatarEl.innerText = savedName.charAt(0).toUpperCase();
            }
        }
    },

    doLogout() {
        if (confirm("Apakah Anda yakin ingin keluar (Logout)?")) {
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('userName');
            
            document.getElementById('loginUsername').value = '';
            document.getElementById('loginPassword').value = '';
            
            const loginScreen = document.getElementById('loginScreen');
            if (loginScreen) loginScreen.classList.add('active');
        }
    },

    bindProductImagePreview() {
        const fileInput = document.getElementById('prodImage');
        if (fileInput) {
            fileInput.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (file) {
                    if (file.size > 2 * 1024 * 1024) {
                        alert("Ukuran file maksimal 2MB!");
                        fileInput.value = '';
                        return;
                    }
                    const reader = new FileReader();
                    reader.onload = function(evt) {
                        document.getElementById('imgPreview').src = evt.target.result;
                        document.getElementById('uploadPreviewContainer').style.display = 'block';
                        
                        // Save data for later upload
                        app.currentProductBase64 = evt.target.result;
                        app.currentProductMime = file.type;
                        app.currentProductName = file.name;
                    }
                    reader.readAsDataURL(file);
                }
            });
        }
    },

    async saveProduct() {
        const name = document.getElementById('prodName').value;
        const category = document.getElementById('prodCategory').value;
        const stock = document.getElementById('prodStock').value;
        const capital = document.getElementById('prodCapital').value;
        const price = document.getElementById('prodPrice').value;
        
        if (!name || !price) {
            alert("Nama produk dan Harga jual harus diisi!");
            return;
        }

        const btn = document.getElementById('btnSaveProduct');
        btn.innerText = "Menyimpan... (Bisa butuh 5-10 dtk)";
        btn.disabled = true;

        const payload = {
            name, category, stock, capital, price,
            imageFile: app.currentProductBase64 ? app.currentProductBase64.split(',')[1] : null,
            imageMime: app.currentProductMime,
            imageFilename: app.currentProductName
        };

        const result = await api.addProduct(payload);
        if (result && result.status === 'success') {
            alert("Produk berhasil ditambahkan!");
            this.closeModal('productModal');
            
            // reset form
            document.getElementById('prodName').value = '';
            document.getElementById('prodStock').value = '';
            document.getElementById('prodCapital').value = '';
            document.getElementById('prodPrice').value = '';
            document.getElementById('prodImage').value = '';
            document.getElementById('imgPreview').src = '';
            document.getElementById('uploadPreviewContainer').style.display = 'none';
            app.currentProductBase64 = null;
        } else {
            alert("Gagal menyimpan produk: " + (result ? result.message : 'Error'));
        }
        
        btn.innerText = "Simpan Produk";
        btn.disabled = false;
    }
};

// Initialize App on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    app.init();
    app.checkLogin();
    app.bindProductImagePreview();
});

/**
 * pos.js
 * Menangani logic spesifik untuk fitur Kasir (Point of Sale).
 */

const posApp = {
    products: [],
    cart: [],
    taxRate: 0.11, // 11% Tax
    isTaxEnabled: true,
    discount: 0,
    currentPaymentMethod: 'cash',
    currentCashAmount: 0,

    async init() {
        this.cacheDOM();
        this.bindEvents();
        await this.loadProductsFromAPI();
    },

    async loadProductsFromAPI() {
        // Tampilkan loading state
        if (this.productGrid) {
            this.productGrid.innerHTML = '<p style="padding: 20px;">Memuat data produk...</p>';
        }
        
        try {
            const fetchedProducts = await api.fetchProducts();
            if (fetchedProducts && Array.isArray(fetchedProducts)) {
                this.products = fetchedProducts;
                this.renderProducts();
                this.renderProductTable();
            } else {
                this.productGrid.innerHTML = '<p style="padding: 20px; color: red;">Gagal memuat produk.</p>';
            }
        } catch(e) {
            console.error(e);
        }
    },

    cacheDOM() {
        this.productGrid = document.getElementById('posProductGrid');
        this.cartItemsContainer = document.getElementById('cartItems');
        this.emptyCartState = document.getElementById('emptyCart');
        
        // Summary elements
        this.elSubtotal = document.getElementById('cartSubtotal');
        this.elTax = document.getElementById('cartTax');
        this.elDiscount = document.getElementById('cartDiscount');
        this.elTotal = document.getElementById('cartTotal');
        this.elBtnPayTotal = document.getElementById('btnPayTotal');
        
        // Payment Modal
        this.payMethodBtns = document.querySelectorAll('.pay-method');
        this.cashInputSection = document.getElementById('cashInputSection');
        this.cashAmountInput = document.getElementById('cashAmount');
        this.cashChangeDisplay = document.getElementById('cashChange');
        this.quickCashBtns = document.querySelectorAll('.quick-cash-btn');
    },

    bindEvents() {
        // Payment Methods Toggle
        if (this.payMethodBtns) {
            this.payMethodBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    this.payMethodBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    this.currentPaymentMethod = btn.getAttribute('data-method');
                    
                    if (this.currentPaymentMethod === 'cash') {
                        this.cashInputSection.style.display = 'block';
                    } else {
                        this.cashInputSection.style.display = 'none';
                    }
                });
            });
        }

        // Cash Input Calculation
        if (this.cashAmountInput) {
            this.cashAmountInput.addEventListener('input', (e) => {
                this.calculateChange();
            });
        }

        // Quick Cash Buttons
        if (this.quickCashBtns) {
            this.quickCashBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const val = btn.getAttribute('data-val');
                    if (val === 'exact') {
                        const total = this.calculateTotals().total;
                        this.cashAmountInput.value = total;
                    } else {
                        this.cashAmountInput.value = val;
                    }
                    this.calculateChange();
                });
            });
        }
    },

    renderProducts() {
        if (!this.productGrid) return;
        this.productGrid.innerHTML = '';
        
        if (this.products.length === 0) {
            this.productGrid.innerHTML = '<p style="padding: 20px;">Belum ada produk. Tambahkan di menu Produk.</p>';
            return;
        }

        this.products.forEach(p => {
            const card = document.createElement('div');
            card.className = 'pos-product-card';
            card.onclick = () => this.addToCart(p.id);
            
            // Tampilkan gambar jika ada, jika tidak pakai placeholder
            let imgHtml = '<div class="img-placeholder"><span class="material-symbols-rounded">image</span></div>';
            if (p.photo && p.photo.trim() !== '') {
                let photoUrl = p.photo;
                let fileId = null;
                
                // Ekstraksi ID dari berbagai format Google Drive URL
                if (photoUrl.includes('drive.google.com')) {
                    const matchD = photoUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
                    const matchId = photoUrl.match(/id=([a-zA-Z0-9_-]+)/);
                    if (matchD && matchD[1]) fileId = matchD[1];
                    else if (matchId && matchId[1]) fileId = matchId[1];
                }
                
                if (fileId) {
                    // Gunakan URL thumbnail/lh3 yang lebih aman dari blokir Google
                    photoUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
                }
                
                imgHtml = `<img src="${photoUrl}" alt="${p.name}" style="width: 100%; height: 120px; object-fit: cover; border-radius: var(--radius-sm) var(--radius-sm) 0 0;" onerror="this.onerror=null; this.src='https://via.placeholder.com/400x300?text=Gambar+Gagal+Dimuat';">`;
            }
            
            card.innerHTML = `
                ${imgHtml}
                <div class="details">
                    <h4>${p.name}</h4>
                    <p class="price">${app.formatCurrency(p.price)}</p>
                    <p class="stock">Stok: ${p.stock}</p>
                </div>
            `;
            this.productGrid.appendChild(card);
        });
    },

    renderProductTable() {
        const tbody = document.getElementById('productTableBody');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        if (this.products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">Belum ada data produk</td></tr>';
            return;
        }

        this.products.forEach(p => {
            let imgHtml = '<div class="table-img"><span class="material-symbols-rounded">image</span></div>';
            if (p.photo && p.photo.trim() !== '') {
                let photoUrl = p.photo;
                let fileId = null;
                
                if (photoUrl.includes('drive.google.com')) {
                    const matchD = photoUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
                    const matchId = photoUrl.match(/id=([a-zA-Z0-9_-]+)/);
                    if (matchD && matchD[1]) fileId = matchD[1];
                    else if (matchId && matchId[1]) fileId = matchId[1];
                }
                
                if (fileId) {
                    photoUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w200`;
                }
                
                imgHtml = `<img src="${photoUrl}" style="width:40px; height:40px; border-radius:8px; object-fit:cover;" onerror="this.onerror=null; this.src='https://via.placeholder.com/40x40?text=x';">`;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${imgHtml}</td>
                <td>${p.id}</td>
                <td>${p.name}</td>
                <td>${p.category}</td>
                <td>${app.formatCurrency(p.capital_price || 0)}</td>
                <td>${app.formatCurrency(p.price)}</td>
                <td>${p.stock}</td>
                <td>
                    <button class="btn-icon-small edit"><span class="material-symbols-rounded">edit</span></button>
                    <button class="btn-icon-small delete"><span class="material-symbols-rounded">delete</span></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const existingItem = this.cart.find(item => item.id === productId);
        if (existingItem) {
            existingItem.qty += 1;
        } else {
            this.cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                qty: 1
            });
        }
        this.updateCartUI();
    },

    updateItemQty(productId, delta) {
        const itemIndex = this.cart.findIndex(item => item.id === productId);
        if (itemIndex > -1) {
            this.cart[itemIndex].qty += delta;
            if (this.cart[itemIndex].qty <= 0) {
                this.cart.splice(itemIndex, 1);
            }
            this.updateCartUI();
        }
    },

    clearCart() {
        if(confirm("Kosongkan keranjang?")) {
            this.cart = [];
            this.updateCartUI();
        }
    },

    calculateTotals() {
        let subtotal = 0;
        this.cart.forEach(item => {
            subtotal += (item.price * item.qty);
        });
        
        const tax = this.isTaxEnabled ? (subtotal * this.taxRate) : 0;
        const total = subtotal + tax - this.discount;
        
        return { subtotal, tax, total };
    },

    toggleTax() {
        const cb = document.getElementById('toggleTax');
        if (cb) {
            this.isTaxEnabled = cb.checked;
            this.updateCartUI();
        }
    },

    updateCartUI() {
        if (!this.cartItemsContainer) return;

        if (this.cart.length === 0) {
            this.emptyCartState.style.display = 'flex';
            const items = this.cartItemsContainer.querySelectorAll('.cart-item');
            items.forEach(i => i.remove());
        } else {
            this.emptyCartState.style.display = 'none';
            // Clear existing
            const items = this.cartItemsContainer.querySelectorAll('.cart-item');
            items.forEach(i => i.remove());

            // Render new
            this.cart.forEach(item => {
                const itemTotal = item.price * item.qty;
                const div = document.createElement('div');
                div.className = 'cart-item';
                div.innerHTML = `
                    <div class="cart-item-info">
                        <div class="cart-item-name">${item.name}</div>
                        <div class="cart-item-price">${app.formatCurrency(item.price)} x ${item.qty}</div>
                    </div>
                    <div class="cart-item-controls">
                        <div class="cart-item-total">${app.formatCurrency(itemTotal)}</div>
                        <div class="qty-control">
                            <button class="qty-btn" onclick="posApp.updateItemQty('${item.id}', -1)">-</button>
                            <input type="text" class="qty-input" value="${item.qty}" readonly>
                            <button class="qty-btn" onclick="posApp.updateItemQty('${item.id}', 1)">+</button>
                        </div>
                    </div>
                `;
                this.cartItemsContainer.appendChild(div);
            });
        }

        // Update Summary
        const totals = this.calculateTotals();
        this.elSubtotal.innerText = app.formatCurrency(totals.subtotal);
        this.elTax.innerText = app.formatCurrency(totals.tax);
        this.elTotal.innerText = app.formatCurrency(totals.total);
        this.elBtnPayTotal.innerText = app.formatCurrency(totals.total);
    },

    showPaymentModal() {
        if (this.cart.length === 0) {
            alert("Keranjang masih kosong!");
            return;
        }
        
        const total = this.calculateTotals().total;
        document.getElementById('paymentTotalDisplay').innerText = app.formatCurrency(total);
        this.cashAmountInput.value = '';
        this.cashChangeDisplay.innerText = 'Rp 0';
        app.openModal('paymentModal');
    },

    calculateChange() {
        const total = this.calculateTotals().total;
        const cash = parseFloat(this.cashAmountInput.value) || 0;
        const change = cash - total;
        
        if (change >= 0) {
            this.cashChangeDisplay.innerText = app.formatCurrency(change);
            this.cashChangeDisplay.style.color = 'var(--success)';
        } else {
            this.cashChangeDisplay.innerText = 'Uang Kurang!';
            this.cashChangeDisplay.style.color = 'var(--danger)';
        }
    },

    async processPayment() {
        const totals = this.calculateTotals();
        const total = totals.total;
        let change = 0;

        if (this.currentPaymentMethod === 'cash') {
            const cash = parseFloat(this.cashAmountInput.value) || 0;
            if (cash < total) {
                alert("Nominal uang tunai kurang!");
                return;
            }
            change = cash - total;
        }

        const btn = document.querySelector('#paymentModal .modal-footer .btn-primary');
        const origText = btn.innerText;
        btn.innerText = "Memproses...";
        btn.disabled = true;

        const customerName = document.querySelector('.cart-customer input').value;
        const trxData = {
            customer: customerName || 'Umum',
            items: this.cart,
            subtotal: totals.subtotal,
            tax: totals.tax,
            discount: totals.discount,
            total: totals.total,
            paymentMethod: this.currentPaymentMethod,
            cashier: localStorage.getItem('userName') || 'Admin'
        };

        const result = await api.saveTransaction(trxData);
        
        btn.innerText = origText;
        btn.disabled = false;

        if (result && result.status === 'success') {
            app.closeModal('paymentModal');
            this.showReceipt(change, this.currentPaymentMethod === 'cash' ? parseFloat(this.cashAmountInput.value) : total);
            // Reload produk untuk update stok di background
            this.loadProductsFromAPI();
        } else {
            alert("Gagal menyimpan transaksi: " + (result ? result.message : "Error koneksi"));
        }
    },

    showReceipt(change, cashReceived) {
        const totals = this.calculateTotals();
        
        // Update tanggal dan waktu struk
        const now = new Date();
        const dateStr = now.toLocaleDateString('id-ID', {day: '2-digit', month: '2-digit', year: 'numeric'}) + ' ' + 
                        now.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'});
        const elDate = document.getElementById('receiptDate');
        if (elDate) elDate.innerText = dateStr;
        
        // Populate receipt content
        const receiptItemsList = document.getElementById('receiptItemsList');
        receiptItemsList.innerHTML = '';
        this.cart.forEach(item => {
            const itemTotal = item.price * item.qty;
            const div = document.createElement('div');
            div.className = 'receipt-item';
            div.innerHTML = `
                <div>${item.name} x${item.qty}</div>
                <div>${app.formatCurrency(itemTotal)}</div>
            `;
            receiptItemsList.appendChild(div);
        });
        
        document.getElementById('receiptTotalVal').innerText = app.formatCurrency(totals.total);
        document.getElementById('receiptCashVal').innerText = app.formatCurrency(cashReceived);
        document.getElementById('receiptChangeVal').innerText = app.formatCurrency(change);
        
        document.getElementById('receiptChange').innerText = app.formatCurrency(change);
        
        app.openModal('receiptModal');
    },

    closeReceipt() {
        app.closeModal('receiptModal');
        this.cart = [];
        this.updateCartUI();
    },

    printReceipt() {
        const printContent = document.getElementById('receiptPreview').innerHTML;
        const printWindow = window.open('', '', 'width=300,height=600');
        printWindow.document.write(`
            <html>
            <head>
                <style>
                    body { font-family: monospace; font-size: 12px; margin: 0; padding: 10px; }
                    .receipt-store-name { text-align: center; font-size: 16px; margin-bottom: 4px; }
                    .receipt-address, .receipt-date, .receipt-footer { text-align: center; font-size: 10px; }
                    .receipt-divider { border-top: 1px dashed #000; margin: 10px 0; border-bottom: none; }
                    .receipt-item { display: flex; justify-content: space-between; margin-bottom: 4px; }
                    .receipt-row { display: flex; justify-content: space-between; font-weight: bold; }
                </style>
            </head>
            <body>
                ${printContent}
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    }
};

// Initialize POS App when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    posApp.init();
});

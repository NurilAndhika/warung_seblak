/* ==========================================================================
   APP LOGIC: WAROENG SEBLAK PRASMANAN, ONLINE ORDER & RECEIPT ENGINE
   ========================================================================== */

// --- GLOBAL STATE ---
let cart = [];
let currentBannerBg = 'bg1'; // bg1, bg2, bg3, or 'custom'
let uploadedBgImage = null;
let orderId = '';
let shippingFee = 5000;
let fulfillmentType = 'delivery'; // 'delivery' or 'pickup'

// Preload the shop logo for Canvas Banner Generator
const shopLogoImg = new Image();
shopLogoImg.src = 'assets/logo.jpg';
shopLogoImg.onload = () => {
    renderBanner();
};

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Generate Unique Order ID (Nota)
    orderId = 'WS-' + Math.floor(10000 + Math.random() * 90000);
    document.getElementById('r-nota').innerText = '#' + orderId;
    document.getElementById('r-barcode-text').innerText = '#' + orderId;
    
    // 2. Set Current Date/Time on Receipt
    const now = new Date();
    const dateOptions = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
    document.getElementById('r-date').innerText = now.toLocaleDateString('id-ID', dateOptions).replace(/\//g, '-');

    // 3. Initialize Customizer, Banner, and Receipt form inputs
    updateCustomizer();
    updateReceiptFromForm();
    handlePaymentChange();
    
    // Slight delay to ensure fonts and assets are ready
    setTimeout(() => {
        renderBanner();
    }, 600);
});

/* ==========================================================================
   1. SEBLAK PRASMANAN CUSTOMIZER SYSTEM
   ========================================================================== */
function updateCustomizer() {
    // 1. Read Carb (Base) Selections
    const isMie = document.getElementById('base-mie').checked;
    const isBihun = document.getElementById('base-bihun').checked;
    const isMakaroni = document.getElementById('base-makaroni').checked;
    const isKwetiau = document.getElementById('base-kwetiau').checked;

    // 2. Read Toppings (categorized in HTML)
    const toppings = [
        { id: 'batagor', element: document.getElementById('top-batagor') },
        { id: 'siomay', element: document.getElementById('top-siomay') },
        { id: 'cuankilidah', element: document.getElementById('top-cuankilidah') },
        { id: 'cuankitahu', element: document.getElementById('top-cuankitahu') },
        
        { id: 'ceker', element: document.getElementById('top-ceker') },
        { id: 'bakso', element: document.getElementById('top-bakso') },
        { id: 'sosis', element: document.getElementById('top-sosis') },
        { id: 'pentol', element: document.getElementById('top-pentol') },
        
        { id: 'dumpling', element: document.getElementById('top-dumpling') },
        { id: 'dumplingayam', element: document.getElementById('top-dumplingayam') },
        { id: 'chikuwa', element: document.getElementById('top-chikuwa') },
        { id: 'cumikembang', element: document.getElementById('top-cumikembang') }
    ];

    // 3. Read Spice Level
    const spiceLevel = parseInt(document.getElementById('spice-level').value);
    
    // 4. Read Gravy Type
    const gravyType = document.querySelector('input[name="gravy"]:checked').value;

    // --- CALCULATE TOTAL PRICE ---
    let totalPrice = 10000; // Base Price (Kerupuk Bawang + Kerupuk Bintang + Telur)
    
    // Carbs cost (+2000 each)
    if (isMie) totalPrice += 2000;
    if (isBihun) totalPrice += 2000;
    if (isMakaroni) totalPrice += 2000;
    if (isKwetiau) totalPrice += 2000;
    
    // Toppings cost
    toppings.forEach(top => {
        if (top.element.checked) {
            totalPrice += parseInt(top.element.dataset.price);
        }
    });

    // Nominal cost for high level spicy (Photo 3 Hot Level pricing)
    let extraSpicyCost = 0;
    if (spiceLevel === 4) extraSpicyCost = 1000;       // Profesor (+1k)
    else if (spiceLevel === 5) extraSpicyCost = 2000;  // Profesor x2 (+2k)
    else if (spiceLevel === 6) extraSpicyCost = 3000;  // Profesor x3 (+3k)
    else if (spiceLevel === 7) extraSpicyCost = 4000;  // Profesor x4 (+4k)
    
    totalPrice += extraSpicyCost;

    // Update Price UI
    document.getElementById('custom-total-price').innerText = `Rp ${totalPrice.toLocaleString('id-ID')}`;

    // --- UPDATE SPICE LEVEL DESCRIPTION ---
    const spiceDescElement = document.getElementById('spice-description');
    let spiceText = '';
    let spiceColorClass = '';

    switch(spiceLevel) {
        case 0:
            spiceText = 'S0 - Tidak Pedas (🥣 Gurih Kaldu Kencur)';
            spiceColorClass = 'text-green';
            break;
        case 1:
            spiceText = 'S1 - Pedas Manja (1 Sendok Cabai)';
            spiceColorClass = 'text-yellow';
            break;
        case 2:
            spiceText = 'S2 - Pedas Sedang (2 Sendok Cabai)';
            spiceColorClass = 'text-orange';
            break;
        case 3:
            spiceText = 'S3 - Pedas Nyolot (3 Sendok Cabai)';
            spiceColorClass = 'text-orange';
            break;
        case 4:
            spiceText = 'Profesor - Pedas Sangat (4 Sendok) 🔥 (+Rp 1.000)';
            spiceColorClass = 'text-red';
            break;
        case 5:
            spiceText = 'Profesor x2 - Pedas Membakar (5 Sendok) 🔥🔥 (+Rp 2.000)';
            spiceColorClass = 'text-red';
            break;
        case 6:
            spiceText = 'Profesor x3 - Pedas Menyiksa (6 Sendok) 🔥🔥🔥 (+Rp 3.000)';
            spiceColorClass = 'text-red';
            break;
        case 7:
            spiceText = 'Profesor x4 - Pedas Nirwana (7 Sendok!) 🔥🔥🔥🔥 💀 (+Rp 4.000)';
            spiceColorClass = 'text-red glow-text';
            break;
    }
    
    spiceDescElement.className = 'spice-desc ' + spiceColorClass;
    spiceDescElement.innerHTML = spiceText;

    // --- UPDATE BOWL VISUAL LAYER SYSTEM ---
    document.getElementById('vis-mie').classList.toggle('active', isMie);
    document.getElementById('vis-bihun').classList.toggle('active', isBihun);
    document.getElementById('vis-makaroni').classList.toggle('active', isMakaroni);
    document.getElementById('vis-kwetiau').classList.toggle('active', isKwetiau);
    
    toppings.forEach(top => {
        document.getElementById(`vis-${top.id}`).classList.toggle('active', top.element.checked);
    });

    // Update Broth Gradient according to spice level (mapping 0-7 range to broth levels)
    const brothElement = document.getElementById('visual-broth');
    let visualLevel = Math.min(5, Math.floor(spiceLevel * 5 / 7)); // scale 0-7 to 0-5 classes
    brothElement.className = `bowl-broth level-${visualLevel}-broth`;
}

/* ==========================================================================
   2. SHOPPING CART SYSTEM
   ========================================================================== */
function toggleCart() {
    document.getElementById('cart-drawer').classList.toggle('open');
    document.getElementById('cart-overlay').classList.toggle('show');
}

function buySignature(name, price, type, spiceLevel, ingredients) {
    let spiceText = `S${spiceLevel}`;
    if (spiceLevel === 4) spiceText = 'Profesor';
    if (spiceLevel === 5) spiceText = 'Profesor x2';

    const item = {
        id: Date.now() + Math.random().toString(36).substr(2, 5),
        name: name,
        price: price,
        spiceLevel: spiceText,
        gravy: 'Nyemek',
        ingredients: ingredients,
        qty: 1
    };
    
    cart.push(item);
    updateCartCount();
    renderCart();
    
    // Smooth scroll to order section so they see the receipt update!
    setTimeout(() => {
        document.getElementById('pemesanan').scrollIntoView({ behavior: 'smooth' });
    }, 400);
}

function addCustomToCart() {
    const ingredients = ['Kerupuk Bawang', 'Kerupuk Bintang', 'Telur'];
    
    if (document.getElementById('base-mie').checked) ingredients.push('Mie Kuning');
    if (document.getElementById('base-bihun').checked) ingredients.push('Bihun');
    if (document.getElementById('base-makaroni').checked) ingredients.push('Makaroni');
    if (document.getElementById('base-kwetiau').checked) ingredients.push('Kwetiau');
    
    const toppings = [
        { name: 'Batagor Kering', checked: document.getElementById('top-batagor').checked },
        { name: 'Siomay Kering', checked: document.getElementById('top-siomay').checked },
        { name: 'Cuanki Lidah', checked: document.getElementById('top-cuankilidah').checked },
        { name: 'Cuanki Tahu', checked: document.getElementById('top-cuankitahu').checked },
        { name: 'Ceker Ayam', checked: document.getElementById('top-ceker').checked },
        { name: 'Bakso Jumbo', checked: document.getElementById('top-bakso').checked },
        { name: 'Sosis Jumbo', checked: document.getElementById('top-sosis').checked },
        { name: 'Pentol Daging', checked: document.getElementById('top-pentol').checked },
        { name: 'Dumpling Keju', checked: document.getElementById('top-dumpling').checked },
        { name: 'Dumpling Ayam', checked: document.getElementById('top-dumplingayam').checked },
        { name: 'Chikuwa', checked: document.getElementById('top-chikuwa').checked },
        { name: 'Cumi Kembang', checked: document.getElementById('top-cumikembang').checked }
    ];
    
    toppings.forEach(top => {
        if (top.checked) ingredients.push(top.name);
    });

    const spiceLevel = parseInt(document.getElementById('spice-level').value);
    let spiceText = '';
    switch(spiceLevel) {
        case 0: spiceText = 'S0 (Tidak Pedas)'; break;
        case 1: spiceText = 'S1 (1 Sendok)'; break;
        case 2: spiceText = 'S2 (2 Sendok)'; break;
        case 3: spiceText = 'S3 (3 Sendok)'; break;
        case 4: spiceText = 'Profesor (+1k)'; break;
        case 5: spiceText = 'Profesor x2 (+2k)'; break;
        case 6: spiceText = 'Profesor x3 (+3k)'; break;
        case 7: spiceText = 'Profesor x4 (+4k)'; break;
    }

    const gravyType = document.querySelector('input[name="gravy"]:checked').value;
    
    // Read price
    const priceText = document.getElementById('custom-total-price').innerText;
    const price = parseInt(priceText.replace(/[^0-9]/g, ''));

    const item = {
        id: Date.now() + Math.random().toString(36).substr(2, 5),
        name: 'Prasmanan Kustom',
        price: price,
        spiceLevel: spiceText,
        gravy: gravyType,
        ingredients: ingredients,
        qty: 1
    };

    cart.push(item);
    updateCartCount();
    renderCart();
    
    // Smooth scroll to order section so they see the receipt update!
    setTimeout(() => {
        document.getElementById('pemesanan').scrollIntoView({ behavior: 'smooth' });
    }, 400);
}

function updateCartCount() {
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll('.cart-count').forEach(el => {
        el.innerText = totalQty;
    });
}

function renderCart() {
    const container = document.getElementById('cart-items');
    const totalAmountEl = document.getElementById('cart-total-amount');
    
    if (cart.length === 0) {
        container.innerHTML = `
            <div class="cart-empty-state">
                <span class="empty-icon">🍜</span>
                <p>Keranjang belanjamu kosong! Yuk pilih seblak paket atau racik prasmanan kustommu.</p>
            </div>
        `;
        totalAmountEl.innerText = 'Rp 0';
        
        // Render receipt empty state
        renderReceipt();
        return;
    }

    let html = '';
    let totalCartPrice = 0;

    cart.forEach(item => {
        const itemTotal = item.price * item.qty;
        totalCartPrice += itemTotal;
        
        html += `
            <div class="cart-item">
                <div class="cart-item-header">
                    <span class="cart-item-title">${item.name}</span>
                    <span class="cart-item-price">Rp ${itemTotal.toLocaleString('id-ID')}</span>
                </div>
                <div class="cart-item-details">
                    <div>🔥 Level: ${item.spiceLevel} | Kuah: ${item.gravy}</div>
                    <div style="margin-top: 3px; font-size: 0.75rem;">Racikan: ${item.ingredients.join(', ')}</div>
                </div>
                <div class="cart-item-actions">
                    <div class="cart-qty-ctrl">
                        <button class="qty-btn" onclick="updateQty('${item.id}', -1)">-</button>
                        <span class="qty-num">${item.qty}</span>
                        <button class="qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
                    </div>
                    <button class="remove-item-btn" onclick="removeItem('${item.id}')">Hapus</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
    totalAmountEl.innerText = `Rp ${totalCartPrice.toLocaleString('id-ID')}`;
    
    // Dynamic Cashier Receipt rendering
    renderReceipt();
}

function updateQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (item) {
        item.qty += delta;
        if (item.qty <= 0) {
            removeItem(id);
        } else {
            updateCartCount();
            renderCart();
        }
    }
}

function removeItem(id) {
    cart = cart.filter(item => item.id !== id);
    updateCartCount();
    renderCart();
}

function checkoutWhatsApp() {
    // Quick checkout via Cart drawer - smooth scroll to online order form so they fill it and get a receipt!
    toggleCart();
    document.getElementById('pemesanan').scrollIntoView({ behavior: 'smooth' });
}

/* ==========================================================================
   3. ONLINE ORDER & THERMAL RECEIPT ENGINE
   ========================================================================== */
function updateReceiptFromForm() {
    const fullName = document.getElementById('order-fullname').value || "Pencinta Seblak";
    const waPhone = document.getElementById('order-whatsapp').value || "-";
    
    let address = "";
    if (fulfillmentType === 'pickup') {
        address = "Ambil Sendiri di Warung";
    } else {
        address = document.getElementById('order-address-delivery').value || "Asemmanis, Buddagan, Pamekasan";
    }
    
    const payment = document.getElementById('order-payment').value;
    
    // Render text to receipt preview fields
    document.getElementById('r-cust').innerText = fullName;
    document.getElementById('r-wa').innerText = waPhone;
    document.getElementById('r-address').innerText = address;
    
    // Format payment type nicely on the receipt
    let paymentText = payment;
    if (payment === 'COD') paymentText = 'COD (Bayar Tunai)';
    else if (payment === 'QRIS') paymentText = 'QRIS Digital';
    else if (payment === 'BCA') paymentText = 'Transfer BCA';
    document.getElementById('r-pay').innerText = paymentText;

    // Recalculate receipt items list and total cost
    renderReceipt();
}

function renderReceipt() {
    const container = document.getElementById('r-items-list');
    
    if (cart.length === 0) {
        container.innerHTML = `
            <div class="r-item-row" style="text-align: center; padding: 1.5rem 0;">
                <div class="r-item-name" style="font-style: italic; color: #888;">[ Keranjang Belanja Kosong ]</div>
            </div>
        `;
        document.getElementById('r-subtotal').innerText = 'Rp 0';
        document.getElementById('r-shipping').innerText = `Rp ${shippingFee.toLocaleString('id-ID')}`;
        document.getElementById('r-grand-total').innerText = `Rp ${shippingFee.toLocaleString('id-ID')}`;
        return;
    }

    let itemsHtml = '';
    let subtotal = 0;

    cart.forEach((item, index) => {
        const itemTotal = item.price * item.qty;
        subtotal += itemTotal;
        
        // Handle short names and text formatting to look like standard 32-column cashier prints
        let nameText = `${index + 1}. ${item.name} (x${item.qty})`;
        let detailsText = `   - Lvl: ${item.spiceLevel} | Kuah: ${item.gravy}`;
        
        itemsHtml += `
            <div class="r-item-row" style="margin-bottom: 0.8rem;">
                <div class="r-item-name-qty" style="font-weight: bold; font-size: 0.88rem;">${nameText}</div>
                <div class="r-item-sub-desc" style="font-size: 0.72rem; color: #555;">${detailsText}</div>
                <div class="r-item-price-row" style="display: flex; justify-content: space-between; font-size: 0.85rem; padding-left: 0.8rem; margin-top: 2px;">
                    <span>@ Rp ${item.price.toLocaleString('id-ID')}</span>
                    <span style="font-weight: bold;">Rp ${itemTotal.toLocaleString('id-ID')}</span>
                </div>
            </div>
        `;
    });

    container.innerHTML = itemsHtml;
    
    // Update numeric displays on receipt
    const grandTotal = subtotal + shippingFee;
    document.getElementById('r-subtotal').innerText = `Rp ${subtotal.toLocaleString('id-ID')}`;
    document.getElementById('r-shipping').innerText = `Rp ${shippingFee.toLocaleString('id-ID')}`;
    document.getElementById('r-grand-total').innerText = `Rp ${grandTotal.toLocaleString('id-ID')}`;
}

function printReceipt() {
    if (cart.length === 0) {
        alert('Keranjang belanja kosong! Silakan tambahkan menu sebelum mencetak struk.');
        return;
    }
    
    // Open print view of thermal receipt specifically
    window.print();
}

function submitFinalOrderWhatsApp() {
    if (cart.length === 0) {
        alert('Keranjang belanja kosong! Silakan tambahkan menu seblak terlebih dahulu.');
        return;
    }

    const fullName = document.getElementById('order-fullname').value.trim();
    const waPhone = document.getElementById('order-whatsapp').value.trim();
    const notes = document.getElementById('order-notes').value.trim() || "-";
    const payment = document.getElementById('order-payment').value;

    let deliveryAddress = "";
    if (fulfillmentType === 'pickup') {
        deliveryAddress = "Ambil Sendiri di Warung Buddagan";
    } else {
        deliveryAddress = document.getElementById('order-address-delivery').value.trim();
    }

    // Form validation
    if (!fullName || !waPhone || (fulfillmentType === 'delivery' && !deliveryAddress)) {
        alert('Mohon lengkapi Formulir Pengiriman (Nama, WA, Alamat) sebelum mengirim pesanan!');
        return;
    }

    // Build the official receipt text message
    let message = `*STRUK PEMBELIAN ONLINE - WAROENG SEBLAK*\n`;
    message += `====================================\n`;
    message += `*Nota Order :* #${orderId}\n`;
    message += `*Tanggal    :* ${document.getElementById('r-date').innerText}\n`;
    message += `*Status     :* MENUNGGU PROSES\n`;
    message += `====================================\n\n`;

    message += `*INFO PENERIMA:*\n`;
    message += `- Nama Lengkap : ${fullName}\n`;
    message += `- No. WhatsApp : ${waPhone}\n`;
    
    if (fulfillmentType === 'pickup') {
        message += `- Tipe Pesanan : AMBIL DI TEMPAT (TAKEOUT)\n`;
    } else {
        message += `- Tipe Pesanan : ANTAR KE ALAMAT (DELIVERY)\n`;
        message += `- Alamat Kirim : ${deliveryAddress}\n`;
    }
    
    let paymentName = payment;
    if (payment === 'COD') paymentName = 'COD (Bayar Tunai)';
    else if (payment === 'QRIS') paymentName = 'QRIS Digital (Scan Sukses)';
    else if (payment === 'BCA') paymentName = 'Transfer Bank BCA';
    
    message += `- Pembayaran   : ${paymentName}\n`;
    message += `- Catatan Toko : "${notes}"\n\n`;

    message += `*DAFTAR BELANJA SEBLAK:*\n`;
    message += `------------------------------------\n`;
    
    let subtotal = 0;
    cart.forEach((item, index) => {
        const itemTotal = item.price * item.qty;
        subtotal += itemTotal;
        message += `*${index + 1}. ${item.name} (x${item.qty})*\n`;
        message += `   Lvl: ${item.spiceLevel} | Kuah: ${item.gravy}\n`;
        message += `   Harga: Rp ${itemTotal.toLocaleString('id-ID')}\n\n`;
    });

    const grandTotal = subtotal + shippingFee;
    message += `------------------------------------\n`;
    message += `*Subtotal Belanja :* Rp ${subtotal.toLocaleString('id-ID')}\n`;
    message += `*Ongkos Kirim     :* Rp ${shippingFee.toLocaleString('id-ID')}\n`;
    message += `*GRAND TOTAL      :* *Rp ${grandTotal.toLocaleString('id-ID')}*\n`;
    message += `====================================\n\n`;
    message += `_Mohon segera diproses dan dikirimkan nota/struk konfirmasinya. Terima kasih!_`;

    const storeNumber = "6285732857626"; // Official WA Shop Number
    const encodedText = encodeURIComponent(message);
    const waUrl = `https://api.whatsapp.com/send?phone=${storeNumber}&text=${encodedText}`;
    
    // Redirect to WhatsApp
    window.open(waUrl, '_blank');
}

// --- NEW HELPER FUNCTIONS FOR DELIVERY & PAYMENT DYNAMICS ---
function setFulfillment(type) {
    fulfillmentType = type;
    shippingFee = (type === 'delivery') ? 5000 : 0;
    
    // Update selector UI
    document.getElementById('opt-delivery').classList.toggle('active', type === 'delivery');
    document.getElementById('opt-pickup').classList.toggle('active', type === 'pickup');
    
    // Toggle address / pickup UI
    const addressGroup = document.getElementById('address-delivery-group');
    const pickupGroup = document.getElementById('pickup-info-group');
    const addressInput = document.getElementById('order-address-delivery');
    
    if (type === 'delivery') {
        addressGroup.style.display = 'block';
        pickupGroup.style.display = 'none';
        addressInput.required = true;
    } else {
        addressGroup.style.display = 'none';
        pickupGroup.style.display = 'block';
        addressInput.required = false;
    }
    
    // Update the COD payment details text dynamically based on delivery or pickup
    const codTextEl = document.getElementById('payment-cod-text');
    if (codTextEl) {
        if (type === 'delivery') {
            codTextEl.innerText = "Bayar tunai secara langsung kepada kurir saat pesanan seblak tiba di rumah Anda.";
        } else {
            codTextEl.innerText = "Bayar tunai atau non-tunai langsung di kasir warung saat mengambil pesanan Anda.";
        }
    }
    
    updateReceiptFromForm();
}

function handlePaymentChange() {
    const payment = document.getElementById('order-payment').value;
    const detailsBox = document.getElementById('payment-details-box');
    
    // Hide all payment details
    document.getElementById('payment-qris-details').style.display = 'none';
    document.getElementById('payment-bca-details').style.display = 'none';
    document.getElementById('payment-cod-details').style.display = 'none';
    
    // Show box and display active content
    detailsBox.style.display = 'block';
    
    if (payment === 'QRIS') {
        document.getElementById('payment-qris-details').style.display = 'block';
    } else if (payment === 'BCA') {
        document.getElementById('payment-bca-details').style.display = 'block';
    } else if (payment === 'COD') {
        document.getElementById('payment-cod-details').style.display = 'block';
    } else {
        detailsBox.style.display = 'none';
    }
    
    updateReceiptFromForm();
}

/* ==========================================================================
   4. BANNER GENERATOR SYSTEM (HTML5 CANVAS DRAWING WITH CUSTOM LOGO)
   ========================================================================== */
function selectBannerBg(bgKey, element) {
    currentBannerBg = bgKey;
    uploadedBgImage = null;
    
    document.querySelectorAll('.bg-option').forEach(el => {
        el.classList.remove('active');
    });
    element.classList.add('active');
    
    renderBanner();
}

function handleBannerImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            uploadedBgImage = img;
            currentBannerBg = 'custom';
            
            document.querySelectorAll('.bg-option').forEach(el => {
                el.classList.remove('active');
            });
            
            renderBanner();
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function renderBanner() {
    const canvas = document.getElementById('banner-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    // Get input values
    const shopName = document.getElementById('banner-shop-name').value || "Waroeng Seblak";
    const tagline = document.getElementById('banner-tagline').value || "Sensasi Pedas Prasmanan!";
    const maxSpicy = document.getElementById('banner-max-spicy').value;
    const theme = document.getElementById('banner-theme').value;
    const phone = document.getElementById('banner-phone').value || "0857-3285-7626";
    const instagram = document.getElementById('banner-instagram').value || "@waroeng.seblak.pamekasan";
    const address = document.getElementById('banner-address').value || "Pamekasan, Madura";

    // --- STEP 1: DRAW BACKGROUND ---
    ctx.clearRect(0, 0, w, h);

    if (currentBannerBg === 'custom' && uploadedBgImage) {
        const scale = Math.max(w / uploadedBgImage.width, h / uploadedBgImage.height);
        const x = (w - uploadedBgImage.width * scale) / 2;
        const y = (h - uploadedBgImage.height * scale) / 2;
        ctx.drawImage(uploadedBgImage, x, y, uploadedBgImage.width * scale, uploadedBgImage.height * scale);
        
        let grad = ctx.createRadialGradient(w/2, h/2, w/4, w/2, h/2, w/1.2);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0.92)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
    } else {
        if (currentBannerBg === 'bg1') {
            let grad = ctx.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, '#4a0505');
            grad.addColorStop(0.5, '#1a0101');
            grad.addColorStop(1, '#000000');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            
            ctx.fillStyle = 'rgba(255, 110, 0, 0.28)';
            for (let i = 0; i < 50; i++) {
                ctx.beginPath();
                let x = Math.random() * w;
                let y = Math.random() * h;
                let r = Math.random() * 9 + 3;
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();
            }
            
            let radial = ctx.createRadialGradient(w/2, h/2, 60, w/2, h/2, w/2);
            radial.addColorStop(0, 'rgba(255, 46, 46, 0.18)');
            radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = radial;
            ctx.fillRect(0, 0, w, h);
        } 
        else if (currentBannerBg === 'bg2') {
            ctx.fillStyle = '#26120c';
            ctx.fillRect(0, 0, w, h);
            
            ctx.strokeStyle = 'rgba(0,0,0,0.35)';
            ctx.lineWidth = 14;
            for(let i = 0; i < w; i += 180) {
                ctx.beginPath();
                ctx.moveTo(i, 0);
                ctx.lineTo(i, h);
                ctx.stroke();
            }
            
            let grad = ctx.createRadialGradient(w/2, h/2, w/3, w/2, h/2, w/1.1);
            grad.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0.96)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
        }
        else {
            let grad = ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, '#1a1a1a');
            grad.addColorStop(1, '#050505');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            
            ctx.strokeStyle = 'rgba(255, 46, 46, 0.03)';
            ctx.lineWidth = 3;
            for (let i=0; i < 6; i++) {
                ctx.beginPath();
                ctx.moveTo(Math.random()*w, 0);
                ctx.bezierCurveTo(Math.random()*w, h/3, Math.random()*w, h*2/3, Math.random()*w, h);
                ctx.stroke();
            }
            
            let radial = ctx.createRadialGradient(w/2, h/2, 120, w/2, h/2, w/1.4);
            radial.addColorStop(0, 'rgba(0, 0, 0, 0)');
            radial.addColorStop(1, 'rgba(0, 0, 0, 0.9)');
            ctx.fillStyle = radial;
            ctx.fillRect(0, 0, w, h);
        }
    }

    // --- STEP 2: DRAW DYNAMIC ACCENT BORDERS ---
    let themeColor = '#ff2e2e'; // crimson red
    let accentColor = '#ffc400'; // gold
    
    if (theme === 'dark') {
        themeColor = '#ffffff';
        accentColor = '#ff2e2e';
    } else if (theme === 'orange') {
        themeColor = '#ff7700';
        accentColor = '#ffd13b';
    } else if (theme === 'gold') {
        themeColor = '#ffc400';
        accentColor = '#ff2e2e';
    }

    ctx.strokeStyle = themeColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(40, 40, w - 80, h - 80);
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 52, w - 104, h - 104);

    ctx.fillStyle = themeColor;
    const bracketLen = 50;
    const bracketThick = 14;
    ctx.fillRect(40, 40, bracketLen, bracketThick);
    ctx.fillRect(40, 40, bracketThick, bracketLen);
    ctx.fillRect(w - 40 - bracketLen, 40, bracketLen, bracketThick);
    ctx.fillRect(w - 40, 40, bracketThick, bracketLen);
    ctx.fillRect(40, h - 40 - bracketThick, bracketLen, bracketThick);
    ctx.fillRect(40, h - 40 - bracketLen, bracketThick, bracketLen);
    ctx.fillRect(w - 40 - bracketLen, h - 40 - bracketThick, bracketLen, bracketThick);
    ctx.fillRect(w - 40, h - 40 - bracketLen, bracketThick, bracketLen);

    // --- STEP 3: TEXT GENERATOR DRAWINGS ---
    ctx.fillStyle = accentColor;
    ctx.font = '800 26px "Poppins", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔥 KULINER PRASMANAN TERBAIK 🔥', w / 2, 115);

    ctx.font = '800 74px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.fillText(shopName.toUpperCase(), w / 2 + 5, 218);
    
    let textGrad = ctx.createLinearGradient(w/2 - 250, 0, w/2 + 250, 0);
    textGrad.addColorStop(0, '#ffffff');
    textGrad.addColorStop(0.5, themeColor);
    textGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = textGrad;
    ctx.fillText(shopName.toUpperCase(), w / 2, 212);

    ctx.fillStyle = accentColor;
    ctx.fillRect(w / 2 - 150, 245, 300, 6);

    ctx.fillStyle = '#f5f0f0';
    ctx.font = 'italic 500 34px "Poppins", serif';
    ctx.fillText(`"${tagline}"`, w / 2, 315);

    // --- DRAW DETAILED AUTHENTIC LOGO IN THE CENTER ---
    const logoX = w / 2;
    const logoY = h / 2 + 50;
    const logoR = 170;

    let logoShadow = ctx.createRadialGradient(logoX, logoY + 15, 10, logoX, logoY + 50, 160);
    logoShadow.addColorStop(0, 'rgba(255, 46, 46, 0.45)');
    logoShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = logoShadow;
    ctx.beginPath();
    ctx.ellipse(logoX, logoY + 30, 160, 60, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 12;
    ctx.fillStyle = '#0f0505';
    ctx.beginPath();
    ctx.arc(logoX, logoY, logoR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (shopLogoImg.complete && shopLogoImg.naturalWidth !== 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(logoX, logoY, logoR - 6, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(shopLogoImg, logoX - logoR + 6, logoY - logoR + 6, (logoR - 6) * 2, (logoR - 6) * 2);
        ctx.restore();
    } else {
        ctx.fillStyle = themeColor;
        ctx.beginPath();
        ctx.arc(logoX, logoY, logoR - 10, 0, Math.PI * 2);
        ctx.fill();
    }

    // --- STEP 4: PROMOTIONAL BADGES ---
    ctx.fillStyle = 'rgba(18, 9, 9, 0.88)';
    ctx.strokeStyle = themeColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(60, h / 2 - 40, 210, 85, 14);
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px "Poppins", sans-serif';
    ctx.fillText('BEBAS PILIH', 165, h / 2 - 10);
    ctx.fillStyle = accentColor;
    ctx.font = '600 15px "Poppins", sans-serif';
    ctx.fillText('Konsep Prasmanan', 165, h / 2 + 22);

    ctx.fillStyle = 'rgba(18, 9, 9, 0.88)';
    ctx.strokeStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(w - 270, h / 2 - 40, 210, 85, 14);
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px "Poppins", sans-serif';
    ctx.fillText('HOT LEVEL', w - 165, h / 2 - 10);
    ctx.fillStyle = themeColor;
    ctx.font = '800 16px "Poppins", sans-serif';
    ctx.fillText(maxSpicy.toUpperCase(), w - 165, h / 2 + 22);

    // --- STEP 5: CONTACT BAR AT THE BOTTOM ---
    ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    ctx.fillRect(40, h - 180, w - 80, 140);
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, h - 180);
    ctx.lineTo(w - 40, h - 180);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px "Poppins", sans-serif';
    
    ctx.fillText(`📱 WhatsApp: ${phone}`, 80, h - 130);
    ctx.fillText(`📸 Instagram: ${instagram}`, 80, h - 75);

    ctx.textAlign = 'right';
    ctx.fillStyle = accentColor;
    ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PESAN ANTAR / DELIVERY 🛵', w - 80, h - 130);
    ctx.fillStyle = '#bda8a8';
    ctx.font = '500 18px "Poppins", sans-serif';
    
    let trimmedAddress = address;
    if (trimmedAddress.length > 30) {
        trimmedAddress = trimmedAddress.substring(0, 27) + "...";
    }
    ctx.fillText(trimmedAddress, w - 80, h - 75);
}

function downloadBanner() {
    const canvas = document.getElementById('banner-canvas');
    const shopName = document.getElementById('banner-shop-name').value || "waroeng_seblak";
    
    const fileName = shopName.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_promo.png';
    
    const link = document.createElement('a');
    link.download = fileName;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

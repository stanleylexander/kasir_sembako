
var cart = [];
var selectedImage = null;
var existingImage = null;

// Format angka menjadi Rupiah
function formatRupiah(number) {
    if (number === null || number === undefined || number === "") return "Harga belum diisi";
    return "Rp" + Number(number).toLocaleString("id-ID");
}

// Isi katalog sekali per nama, tanpa menggandakan barang yang sudah ada.
function seedInitialProducts() {
    return getProducts().then(function(products) {
        var knownNames = new Set(products.map(function(product) {
            return product.name.trim().toLocaleLowerCase("id-ID");
        }));
        var missing = INITIAL_PRODUCTS.filter(function(name) {
            var key = name.trim().toLocaleLowerCase("id-ID");
            if (knownNames.has(key)) return false;
            knownNames.add(key);
            return true;
        });
        return addProducts(missing.map(function(name) {
            return { name: name, price: null, image: null };
        }));
    });
}

// Menghindari HTML injection pada nama barang
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(char) {
        var entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}

// Menghitung total belanja
function calculateTotal() {
    var total = 0;

    cart.forEach(function(item) {
        total += item.price * item.quantity;
    });

    return total;
}

// Memuat daftar barang
function renderProducts() {
    getProducts().then(function(products) {

        var search = document.getElementById("searchProduct")
            .value.toLowerCase();

        var filtered = products.filter(function(product) {
            return product.name.toLowerCase().indexOf(search) !== -1;
        });

        var container = document.getElementById("productList");

        if (filtered.length === 0) {
            container.innerHTML =
                '<p class="empty-message">Barang tidak ditemukan.</p>';
            return;
        }

        container.innerHTML = filtered.map(function(product) {

            return `
                <div class="product-card">

                    ${product.image ? `<img class="product-image" src="${product.image}" alt="${escapeHTML(product.name)}">` : '<div class="product-image image-placeholder" aria-label="Tanpa foto">🛒</div>'}

                    <div class="product-name">
                        ${escapeHTML(product.name)}
                    </div>

                    <div class="product-price ${product.price == null ? "price-missing" : ""}">
                        ${formatRupiah(product.price)}
                    </div>

                    <div class="product-actions">

                        <button class="add-button"
                                data-action="add"
                                data-id="${product.id}" ${product.price == null ? "disabled title=\"Isi harga dahulu\"" : ""}>
                            + Tambah
                        </button>

                        <details class="product-menu">
                            <summary aria-label="Aksi lainnya untuk ${escapeHTML(product.name)}" title="Aksi lainnya">•••</summary>
                            <div class="product-menu-options">
                                <button class="edit-button" data-action="edit" data-id="${product.id}">Edit</button>
                                <button class="delete-button" data-action="delete" data-id="${product.id}">Hapus</button>
                            </div>
                        </details>

                    </div>

                </div>
            `;

        }).join("");

        container.querySelectorAll(".product-menu").forEach(function(menu) {
            menu.addEventListener("toggle", function() {
                var card = menu.closest(".product-card");

                if (menu.open) {
                    container.querySelectorAll(".product-menu[open]").forEach(function(otherMenu) {
                        if (otherMenu === menu) return;
                        otherMenu.open = false;
                        otherMenu.closest(".product-card").classList.remove("menu-open");
                    });
                    card.classList.add("menu-open");
                } else {
                    card.classList.remove("menu-open");
                }
            });
        });

    }).catch(function(error) {
        console.error("Gagal memuat barang:", error);
        document.getElementById("productList").innerHTML =
            '<p class="empty-message">Barang gagal dimuat. Muat ulang halaman atau periksa database lokal.</p>';
    });
}

// Menampilkan keranjang
function renderCart() {
    var container = document.getElementById("cartList");

    if (cart.length === 0) {
        container.innerHTML =
            '<p class="empty-message">Belum ada barang dipilih.</p>';
    } else {

        container.innerHTML = cart.map(function(item, index) {

            return `
                <div class="cart-item">

                    <div class="cart-item-info">

                        <strong>${escapeHTML(item.name)}</strong>

                        <p>${formatRupiah(item.price)} / barang</p>

                        <div class="quantity-controls">

                            <button data-action="decrease"
                                    data-index="${index}">-</button>

                            <span>${item.quantity}</span>

                            <button data-action="increase"
                                    data-index="${index}">+</button>

                        </div>

                    </div>

                    <div class="cart-item-subtotal">
                        ${formatRupiah(item.price * item.quantity)}
                    </div>

                </div>
            `;

        }).join("");
    }

    updateSummary();
}

// Memperbarui total dan kembalian
function updateSummary() {
    var total = calculateTotal();

    var payment = Number(
        document.getElementById("paymentAmount").value
    ) || 0;

    var change = Math.max(payment - total, 0);

    document.getElementById("totalPrice").textContent =
        formatRupiah(total);

    document.getElementById("changeAmount").textContent =
        formatRupiah(change);

    document.getElementById("checkoutButton").disabled =
        cart.length === 0 || payment < total || total <= 0;
}

// Menambahkan barang ke keranjang
function addToCart(product) {

    var existing = cart.find(function(item) {
        return item.id === product.id;
    });

    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }

    renderCart();
}

// Mengatur jumlah barang
function changeQuantity(index, amount) {

    cart[index].quantity += amount;

    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    renderCart();
}

// Mengatur form tambah/edit barang
function resetProductForm() {

    document.getElementById("productForm").reset();
    document.getElementById("productId").value = "";
    selectedImage = null;
    existingImage = null;
    document.getElementById("productImage").value = "";
    document.getElementById("imagePreview").innerHTML = "";
    document.getElementById("imagePreview").hidden = true;

    document.getElementById("productFormTitle").textContent =
        "Tambah Barang";

    document.getElementById("saveProductButton").textContent =
        "Simpan Barang";
}

// Membuka form edit
function editProduct(id) {

    getProducts().then(function(products) {

        var product = products.find(function(item) {
            return item.id === id;
        });

        if (!product) return;

        document.getElementById("productId").value = product.id;
        document.getElementById("productName").value = product.name;
        document.getElementById("productPrice").value = product.price;
        existingImage = product.image || null;
        selectedImage = null;
        document.getElementById("productImage").value = "";
        showImagePreview(existingImage);

        document.getElementById("productFormTitle").textContent =
            "Edit Barang";

        document.getElementById("saveProductButton").textContent =
            "Simpan Perubahan";

        document.getElementById("productFormContainer").hidden = false;

        document.getElementById("productName").focus();
    });
}

function showImagePreview(image) {
    var preview = document.getElementById("imagePreview");
    preview.innerHTML = image ? `<img src="${image}" alt="Pratinjau foto barang"><button type="button" id="removeImageButton" class="remove-image-button">Hapus foto</button>` : "";
    preview.hidden = !image;
}

document.getElementById("productImage").addEventListener("change", function(event) {
    var file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
        alert("Pilih file gambar.");
        event.target.value = "";
        return;
    }
    if (file.size > 8 * 1024 * 1024) {
        alert("Ukuran foto maksimal 8 MB.");
        event.target.value = "";
        return;
    }
    var reader = new FileReader();
    reader.onload = function() {
        var image = new Image();
        image.onload = function() {
            var maxSide = 1200;
            var scale = Math.min(1, maxSide / Math.max(image.width, image.height));
            var canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
            selectedImage = canvas.toDataURL("image/jpeg", 0.82);
            showImagePreview(selectedImage);
        };
        image.onerror = function() {
            alert("Foto tidak dapat dibaca. Coba pilih gambar lain.");
            event.target.value = "";
        };
        image.src = reader.result;
    };
    reader.readAsDataURL(file);
});

document.getElementById("imagePreview").addEventListener("click", function(event) {
    if (event.target.id !== "removeImageButton") return;
    selectedImage = null;
    existingImage = null;
    document.getElementById("productImage").value = "";
    showImagePreview(null);
});

// Event daftar barang
document.getElementById("productList")
    .addEventListener("click", function(event) {

        var menuSummary = event.target.closest(".product-menu > summary");
        if (menuSummary) {
            var selectedMenu = menuSummary.parentElement;

            if (!selectedMenu.open) {
                document.querySelectorAll("#productList .product-menu[open]").forEach(function(openMenu) {
                    if (openMenu === selectedMenu) return;
                    openMenu.open = false;
                    openMenu.closest(".product-card").classList.remove("menu-open");
                });
            }

            return;
        }

        var button = event.target.closest("button[data-action]");

        if (!button) return;

        var menu = button.closest(".product-menu");
        if (menu) {
            menu.open = false;
            menu.closest(".product-card").classList.remove("menu-open");
        }

        var id = Number(button.getAttribute("data-id"));
        var action = button.getAttribute("data-action");

        if (action === "add") {

            getProducts().then(function(products) {

                var product = products.find(function(item) {
                    return item.id === id;
                });

                if (product && Number.isSafeInteger(Number(product.price)) && Number(product.price) > 0) {
                    addToCart(product);
                }
            });

        } else if (action === "edit") {

            editProduct(id);

        } else if (action === "delete") {

            if (confirm("Yakin ingin menghapus barang ini?")) {

                deleteProduct(id).then(function() {
                    renderProducts();
                });
            }
        }
    });

// Event jumlah barang
document.getElementById("cartList")
    .addEventListener("click", function(event) {

        var button = event.target.closest("button[data-action]");

        if (!button) return;

        var index = Number(button.getAttribute("data-index"));
        var action = button.getAttribute("data-action");

        if (action === "increase") {
            changeQuantity(index, 1);
        }

        if (action === "decrease") {
            changeQuantity(index, -1);
        }
    });

// Pencarian barang
document.getElementById("searchProduct")
    .addEventListener("input", renderProducts);

// Membuka/menutup form barang
document.getElementById("toggleProductForm")
    .addEventListener("click", function() {

        var container = document.getElementById("productFormContainer");

        container.hidden = !container.hidden;

        if (!container.hidden) {
            resetProductForm();
        }
    });

// Membatalkan form barang
document.getElementById("cancelProductButton")
    .addEventListener("click", function() {

        resetProductForm();

        document.getElementById("productFormContainer").hidden = true;
    });

// Menyimpan barang
document.getElementById("productForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        var id = document.getElementById("productId").value;

        var name = document.getElementById("productName")
            .value.trim();

        var priceInput = document.getElementById("productPrice").value.trim();
        var price = priceInput === "" ? null : Number(priceInput);

        if (!name || (price !== null && (!Number.isSafeInteger(price) || price <= 0))) {
            alert("Nama barang harus diisi. Harga boleh dikosongkan, atau isi angka lebih dari nol.");
            return;
        }

        var product = {
            name: name,
            price: price,
            image: selectedImage !== null ? selectedImage : existingImage
        };

        var operation;

        if (id) {
            product.id = Number(id);
            operation = updateProduct(product);
        } else {
            operation = addProduct(product);
        }

        operation.then(function() {

            resetProductForm();

            document.getElementById("productFormContainer").hidden = true;

            renderProducts();

            alert("Data barang berhasil disimpan.");

        }).catch(function(error) {
            console.error(error);
            alert("Gagal menyimpan barang.");
        });
    });

// Input pembayaran
document.getElementById("paymentAmount")
    .addEventListener("input", updateSummary);

// Mengosongkan keranjang
document.getElementById("clearCartButton")
    .addEventListener("click", function() {

        if (cart.length === 0) return;

        if (confirm("Kosongkan seluruh keranjang?")) {

            cart = [];

            document.getElementById("paymentAmount").value = "";

            renderCart();
        }
    });

// Menyelesaikan perhitungan belanja tanpa menyimpan transaksi
document.getElementById("checkoutButton")
    .addEventListener("click", function() {

        var total = calculateTotal();

        var payment = Number(
            document.getElementById("paymentAmount").value
        ) || 0;

        if (cart.length === 0 || payment < total) {
            alert("Pembayaran belum mencukupi.");
            return;
        }

        alert(
                "Perhitungan selesai.\n\n" +
                "Total: " + formatRupiah(total) + "\n" +
                "Pembayaran: " + formatRupiah(payment) + "\n" +
                "Kembalian: " + formatRupiah(payment - total)
            );
        cart = [];

        document.getElementById("paymentAmount").value = "";

        renderCart();
    });

// Inisialisasi aplikasi
initDatabase().then(function() {

    console.log("Database berhasil dibuka.");

    seedInitialProducts().then(function() {
        renderProducts();
        renderCart();
    }).catch(function(error) {
        console.error("Gagal menambahkan katalog awal:", error);
        renderProducts();
        renderCart();
    });

}).catch(function(error) {

    console.error("Database gagal dibuka:", error);

    alert("Tidak dapat membuka database lokal. Tutup tab Kasir Sembako lain, lalu muat ulang halaman. Detail: " + error.message);
});

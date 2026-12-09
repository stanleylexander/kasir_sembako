var DB_NAME = "KasirSembakoDB";
var DB_VERSION = 2;

var db = null;

// Membuka koneksi database
function initDatabase() {
    return new Promise(function(resolve, reject) {

        var request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = function(event) {
            var database = event.target.result;

            // Tabel barang
            if (!database.objectStoreNames.contains("products")) {
                database.createObjectStore("products", {
                    keyPath: "id",
                    autoIncrement: true
                });
            }

            // Perhitungan hanya ada di keranjang, tidak disimpan sebagai transaksi.
            if (database.objectStoreNames.contains("transactions")) {
                database.deleteObjectStore("transactions");
            }
        };

        request.onsuccess = function(event) {
            db = event.target.result;
            db.onversionchange = function() {
                db.close();
                db = null;
            };
            resolve(db);
        };

        request.onerror = function() {
            reject(request.error);
        };
        request.onblocked = function() {
            reject(new Error("Pembaruan database tertahan karena aplikasi masih terbuka di tab lain. Tutup tab Kasir Sembako lain lalu muat ulang."));
        };
    });
}

// Menambahkan banyak barang dalam satu transaksi agar impor katalog stabil.
function addProducts(products) {
    return new Promise(function(resolve, reject) {
        var transaction = db.transaction(["products"], "readwrite");
        var store = transaction.objectStore("products");
        products.forEach(function(product) {
            store.add(product);
        });
        transaction.oncomplete = function() { resolve(); };
        transaction.onerror = function() { reject(transaction.error); };
        transaction.onabort = function() { reject(transaction.error || new Error("Impor katalog dibatalkan.")); };
    });
}

// Mengambil semua barang
function getProducts() {
    return new Promise(function(resolve, reject) {

        var transaction = db.transaction(["products"], "readonly");
        var store = transaction.objectStore("products");
        var request = store.getAll();

        request.onsuccess = function() {
            resolve(request.result);
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

// Menambahkan barang
function addProduct(product) {
    return new Promise(function(resolve, reject) {

        var transaction = db.transaction(["products"], "readwrite");
        var store = transaction.objectStore("products");

        var request = store.add(product);

        request.onsuccess = function() {
            resolve(request.result);
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

// Mengubah barang
function updateProduct(product) {
    return new Promise(function(resolve, reject) {

        var transaction = db.transaction(["products"], "readwrite");
        var store = transaction.objectStore("products");

        var request = store.put(product);

        request.onsuccess = function() {
            resolve(request.result);
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

// Menghapus barang
function deleteProduct(id) {
    return new Promise(function(resolve, reject) {

        var transaction = db.transaction(["products"], "readwrite");
        var store = transaction.objectStore("products");

        var request = store.delete(id);

        request.onsuccess = function() {
            resolve();
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}


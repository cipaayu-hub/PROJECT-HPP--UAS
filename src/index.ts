import * as readline from "readline"; // Mengimpor modul untuk membaca input dari terminal.

// Membuat antarmuka untuk input dan output terminal.
const rl = readline.createInterface({
    input: process.stdin, // Menentukan sumber input dari keyboard.
    output: process.stdout, // Menentukan tempat menampilkan output.
});

// Menyimpan rincian setiap bahan atau komponen.
type Komponen = {
    nama: string; // Menyimpan nama komponen.
    hargaPembelian: number; // Menyimpan harga total pembelian komponen.
    jumlahPembelian: number; // Menyimpan jumlah komponen yang dibeli.
    satuanPembelian: string; // Menyimpan satuan pembelian komponen.
    jumlahPakai: number; // Menyimpan jumlah komponen yang digunakan.
    satuanPakai: string; // Menyimpan satuan pemakaian.
    biaya: number; // Menyimpan biaya komponen yang digunakan.
    sisa: number; // Menyimpan jumlah komponen yang tersisa.
    satuanSisa: string; // Menyimpan satuan sisa komponen.
};

// Menyimpan data setiap produk.
type Produk = {
    id: number; // Menyimpan ID unik setiap produk.
    nama: string;
    daftarKomponen: Komponen[];
    totalBiayaKomponen: number;
    biayaTakTerduga: number;
    jumlahProduksi: number;
    satuanProduksi: string;
    keuntungan: number;
    hppPerProduk: number;
    hargaJual: number;
    statusAktif: boolean;
};

// Menyimpan seluruh produk selama program berjalan.
const daftarProduk: Produk[] = [];
let idTerakhir = 0; // Menyimpan ID terakhir yang digunakan.

// Menyimpan seluruh komponen yang dimasukkan pengguna.
const daftarKomponen: Komponen[] = [];

// Menyimpan total biaya komponen yang sudah digunakan.
let totalBiayaKomponen = 0;

// Fungsi untuk meminta input teks dari pengguna.
async function tanya(pertanyaan: string): Promise<string> {
    return new Promise((resolve) => {
        rl.question(pertanyaan, (jawaban) => {
            resolve(jawaban.trim());
        });
    });
}

// Fungsi untuk meminta input angka yang valid.
async function inputAngka(pertanyaan: string): Promise<number> {
    let angka = 0;
    let valid: boolean = false;

    while (!valid) {
        const jawaban = await tanya(pertanyaan);
        angka = Number(jawaban.replace(",", "."));

        if (jawaban !== "" && Number.isFinite(angka)) {
            valid = true;
        } else {
            console.log("Input harus berupa angka yang valid.");
        }
    }

    return angka;
}

// Fungsi untuk meminta angka yang lebih besar dari nol.
async function inputPositif(pertanyaan: string): Promise<number> {
    let angka = 0;
    let valid: boolean = false;

    while (!valid) {
        angka = await inputAngka(pertanyaan);

        if (angka > 0) {
            valid = true;
        } else {
            console.log("Angka harus lebih besar dari 0.");
        }
    }

    return angka;
}

// Fungsi untuk meminta biaya yang boleh bernilai nol.
async function inputBiaya(pertanyaan: string): Promise<number> {
    let biaya = -1;
    let valid: boolean = false;

    while (!valid) {
        biaya = await inputAngka(pertanyaan);

        if (biaya >= 0) {
            valid = true;
        } else {
            console.log("Biaya tidak boleh negatif.");
        }
    }

    return biaya;
}

// Fungsi untuk memeriksa kelompok satuan.
function kelompokSatuan(satuan: string): string {
    if (satuan === "g" || satuan === "kg") {
        return "berat";
    } else if (satuan === "ml" || satuan === "l") {
        return "volume";
    } else {
        return "jumlah";
    }
}

// Fungsi untuk mengubah satuan ke satuan dasar.
function konversiSatuan(jumlah: number, satuan: string): number {
    switch (satuan) {
        case "kg":
            return jumlah * 1000;
        case "g":
            return jumlah;
        case "l":
            return jumlah * 1000;
        case "ml":
            return jumlah;
        case "pcs":
            return jumlah;
        default:
            return 0;
    }
}

// Fungsi untuk membaca jumlah dan satuan dalam satu input.
async function inputJumlahSatuan(
    pertanyaan: string
): Promise<{ jumlah: number; satuan: string }> {
    let jumlah = 0;
    let satuan = "";
    let valid: boolean = false;

    while (!valid) {
        const jawaban = (await tanya(pertanyaan)).toLowerCase();
        const cocok = jawaban.match(/^(\d+(?:[.,]\d+)?)\s*(g|kg|ml|l|pcs)$/);

        if (cocok !== null && cocok[1] !== undefined && cocok[2] !== undefined) {
            jumlah = Number(cocok[1].replace(",", "."));
            satuan = cocok[2];

            if (Number.isFinite(jumlah) && jumlah > 0) {
                valid = true;
            } else {
                console.log("Jumlah harus lebih besar dari 0.");
            }
        } else {
            console.log("Format salah. Contoh: 3 kg, 250 g, 2 l, atau 10 pcs.");
        }
    }

    return { jumlah, satuan };
}

// Fungsi untuk menampilkan angka dalam format Rupiah.
function rupiah(nilai: number): string {
    return "Rp " + Math.round(nilai).toLocaleString("id-ID");
}

// Fungsi untuk menampilkan jumlah dengan satuannya.
function formatJumlah(jumlah: number, satuan: string): string {
    return `${Number(jumlah.toFixed(3))} ${satuan}`;
}

// Fungsi untuk menghitung harga jual yang dibulatkan ke atas ke kelipatan Rp500.
function hitungHargaJual(hpp: number, keuntungan: number): number {
    const hargaSebelumPembulatan = hpp * (1 + keuntungan / 100);
    const sisaPembulatan = hargaSebelumPembulatan % 500;

    if (sisaPembulatan === 0) {
        return hargaSebelumPembulatan;
    }

    return hargaSebelumPembulatan + (500 - sisaPembulatan);
}

// Fungsi untuk menampilkan seluruh daftar produk.
function tampilkanDaftarProduk(): void {
    console.log("\n========== DAFTAR PRODUK ==========");

    // Memeriksa apakah belum ada produk.
    if (daftarProduk.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    // Menampilkan setiap produk yang tersimpan.
    for (let i = 0; i < daftarProduk.length; i++) {
        const produk = daftarProduk[i]!;
        console.log("-----------------------------------");
        console.log(`ID Produk          : ${produk.id}`);
        console.log(`Nama Produk        : ${produk.nama}`);
        console.log(`Status Aktif       : ${produk.statusAktif ? "Aktif" : "Nonaktif"}`);
        console.log(`Total Biaya        : ${rupiah(produk.totalBiayaKomponen + produk.biayaTakTerduga)}`);
        console.log(`Jumlah Produksi    : ${produk.jumlahProduksi} ${produk.satuanProduksi}`);
        console.log(`HPP per Produk     : ${rupiah(produk.hppPerProduk)}`);
        console.log(`Harga Jual         : ${rupiah(produk.hargaJual)}`);
    }

    console.log("===================================");
}

// Fungsi untuk menampilkan detail produk berdasarkan ID.
async function tampilkanDetailProduk(): Promise<void> {
    console.log("\n========== DETAIL PRODUK ==========");

    // Memeriksa apakah daftar produk kosong.
    if (daftarProduk.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    // Meminta ID produk dari pengguna.
    const idInput = await tanya("Masukkan ID produk: ");
    const id = Number(idInput);

    const produk = daftarProduk.find((item) => item.id === id);

    // Memeriksa apakah produk ditemukan.
    if (!produk) {
        console.log("Produk tidak ditemukan.");
        return;
    }

    // Menampilkan detail produk.
    console.log(`ID Produk       : ${produk.id}`);
    console.log(`Nama Produk     : ${produk.nama}`);
    console.log(`Status Produk   : ${produk.statusAktif ? "Aktif" : "Tidak Aktif"}`);

    console.log("\nRincian Bahan/Komponen:");

    for (const komponen of produk.daftarKomponen) {
        console.log(`Nama            : ${komponen.nama}`);
        console.log(`Jumlah Digunakan: ${formatJumlah(komponen.jumlahPakai, komponen.satuanPakai)}`);
        console.log(`Biaya           : ${rupiah(komponen.biaya)}`);
        console.log(`Sisa            : ${formatJumlah(komponen.sisa, komponen.satuanSisa)}`);
    }

    console.log(`Total Biaya     : ${rupiah(produk.totalBiayaKomponen + produk.biayaTakTerduga)}`);
    console.log(`Jumlah Produksi : ${produk.jumlahProduksi} ${produk.satuanProduksi}`);
    console.log(`HPP per Produk  : ${rupiah(produk.hppPerProduk)}`);
    console.log(`Harga Jual      : ${rupiah(produk.hargaJual)}`);
}

// Fungsi untuk menambah produk baru dan menghitung HPP-nya (Create).
async function tambahProduk(): Promise<void> {
    // Mengosongkan data bahan untuk produk baru.
    daftarKomponen.length = 0;
    totalBiayaKomponen = 0;
    console.log("================================================");
    console.log("          KALKULATOR HARGA POKOK PRODUK");
    console.log("================================================");

    // Meminta nama produk sampai tidak kosong.
    let namaProduk = "";

    while (namaProduk === "") {
        namaProduk = await tanya("Nama produk: ");

        if (namaProduk === "") {
            console.log("Nama produk tidak boleh kosong.");
        }
    }

    let tambahKomponen: boolean = true;

    while (tambahKomponen) {
        console.log("\n--- Input Bahan atau Komponen ---");

        let nama = await tanya("Nama bahan/komponen: ");
        const hargaBeli = await inputPositif("Harga pembelian total (Rp): ");
        const dataBeli = await inputJumlahSatuan("Jumlah yang dibeli (contoh: 3 kg atau 50 pcs): ");
        let dataPakai = await inputJumlahSatuan("Jumlah yang digunakan (contoh: 300 g atau 4 pcs): ");

        let dataKomponenValid: boolean = false;

        while (!dataKomponenValid) {
            if (kelompokSatuan(dataBeli.satuan) !== kelompokSatuan(dataPakai.satuan)) {
                console.log("Satuan pembelian dan pemakaian harus sejenis.");
                dataPakai = await inputJumlahSatuan("Masukkan ulang jumlah yang digunakan: ");
            } else {
                const jumlahBeliDasar = konversiSatuan(dataBeli.jumlah, dataBeli.satuan);
                const jumlahPakaiDasar = konversiSatuan(dataPakai.jumlah, dataPakai.satuan);

                // Seleksi kondisi bertingkat tiga: jumlah, harga, lalu nama komponen.
                if (jumlahPakaiDasar <= jumlahBeliDasar) {
                    if (hargaBeli > 0 && jumlahBeliDasar > 0) {
                        if (nama.trim() !== "") {
                            dataKomponenValid = true;
                        } else {
                            console.log("Nama bahan/komponen tidak boleh kosong.");
                            nama = await tanya("Masukkan nama bahan/komponen: ");
                        }
                    } else {
                        console.log("Harga dan jumlah pembelian harus lebih besar dari 0.");
                        dataKomponenValid = false;
                    }
                } else {
                    console.log("Jumlah yang digunakan melebihi jumlah yang dibeli.");
                    dataPakai = await inputJumlahSatuan("Masukkan ulang jumlah yang digunakan: ");
                }
            }
        }

        const jumlahBeliDasar = konversiSatuan(dataBeli.jumlah, dataBeli.satuan);
        const jumlahPakaiDasar = konversiSatuan(dataPakai.jumlah, dataPakai.satuan);

        let biayaTerpakai = hargaBeli;
        biayaTerpakai *= jumlahPakaiDasar;
        biayaTerpakai /= jumlahBeliDasar;

        let sisaDasar = jumlahBeliDasar;
        sisaDasar -= jumlahPakaiDasar;

        if (sisaDasar < 0) {
            sisaDasar = 0;
        }

        let sisa = sisaDasar;

        if (dataBeli.satuan === "kg" || dataBeli.satuan === "l") {
            sisa = sisaDasar / 1000;
        }

        totalBiayaKomponen += biayaTerpakai;

        daftarKomponen.push({
            nama: nama, // Menyimpan nama komponen.
            hargaPembelian: hargaBeli, // Menyimpan harga total pembelian.
            jumlahPembelian: dataBeli.jumlah, // Menyimpan jumlah yang dibeli.
            satuanPembelian: dataBeli.satuan, // Menyimpan satuan pembelian.
            jumlahPakai: dataPakai.jumlah, // Menyimpan jumlah yang digunakan.
            satuanPakai: dataPakai.satuan, // Menyimpan satuan pemakaian.
            biaya: biayaTerpakai, // Menyimpan biaya pemakaian.
            sisa: sisa, // Menyimpan jumlah komponen tersisa.
            satuanSisa: dataBeli.satuan, // Menyimpan satuan sisa komponen.
        });

        console.log(`\nBiaya komponen digunakan: ${rupiah(biayaTerpakai)}`);
        console.log(`Sisa komponen: ${formatJumlah(sisa, dataBeli.satuan)}`);

        let jawabanLanjut = "";
        let pilihanLanjutValid: boolean = false;

        while (!pilihanLanjutValid) {
            jawabanLanjut = (await tanya("Tambah bahan/komponen lain? (y/n): ")).toLowerCase();

            if (jawabanLanjut === "y" || jawabanLanjut === "n") {
                pilihanLanjutValid = true;
            } else {
                console.log("Masukkan y untuk ya atau n untuk tidak.");
            }
        }

        if (jawabanLanjut === "n") {
            tambahKomponen = false;
        }
    }

    console.log("\n--- Biaya Tak Terduga ---");
    console.log("1. Masukkan nominal biaya");
    console.log("2. Masukkan persentase dari biaya komponen");
    console.log("3. Tidak ada biaya tak terduga");

    let metodeBiayaValid: boolean = false;
    let metodeBiaya = 0;

    while (!metodeBiayaValid) {
        metodeBiaya = await inputAngka("Pilih metode (1/2/3): ");

        if (metodeBiaya === 1 || metodeBiaya === 2 || metodeBiaya === 3) {
            metodeBiayaValid = true;
        } else {
            console.log("Pilihan tidak valid. Pilih 1, 2, atau 3.");
        }
    }

    let biayaTakTerduga = 0;

    switch (metodeBiaya) {
        case 1:
            biayaTakTerduga = await inputBiaya("Nominal biaya tak terduga (Rp): ");
            break;

        case 2: {
            const persentase = await inputBiaya("Persentase biaya tak terduga (contoh: 10 untuk 10%): ");
            biayaTakTerduga = totalBiayaKomponen * (persentase / 100);
            break;
        }

        case 3:
            biayaTakTerduga = 0;
            break;

        default:
            biayaTakTerduga = 0;
            break;
    }

    const jumlahProduksi = await inputPositif("Jumlah produk yang dihasilkan dalam satu batch: ");

    // Meminta satuan hasil produk sampai tidak kosong.
    let satuanProduksi = "";

    while (satuanProduksi === "") {
        satuanProduksi = await tanya("Satuan hasil produk (contoh: porsi/potong/bungkus/botol): ");

        if (satuanProduksi === "") {
            console.log("Satuan hasil produk tidak boleh kosong.");
        }
    }

    console.log("\n--- Pilihan Keuntungan ---");
    console.log("1. Keuntungan 20%");
    console.log("2. Keuntungan 30%");
    console.log("3. Keuntungan 50%");

    let pilihanKeuntungan = 0;
    let pilihanKeuntunganValid: boolean = false;

    while (!pilihanKeuntunganValid) {
        pilihanKeuntungan = await inputAngka("Pilih keuntungan (1/2/3): ");

        if (pilihanKeuntungan === 1 || pilihanKeuntungan === 2 || pilihanKeuntungan === 3) {
            pilihanKeuntunganValid = true;
        } else {
            console.log("Pilihan tidak valid. Pilih 1, 2, atau 3.");
        }
    }

    let keuntungan = 0;

    switch (pilihanKeuntungan) {
        case 1:
            keuntungan = 20;
            break;

        case 2:
            keuntungan = 30;
            break;

        case 3:
            keuntungan = 50;
            break;

        default:
            keuntungan = 20;
            break;
    }

    const totalBiayaProduksi = totalBiayaKomponen + biayaTakTerduga;
    const hppPerProduk = totalBiayaProduksi / jumlahProduksi;
    const hargaSebelumPembulatan = hppPerProduk * (1 + keuntungan / 100);
    const hargaJual = hitungHargaJual(hppPerProduk, keuntungan);

    console.log("\n================================================");
    console.log("              LAPORAN HPP PRODUK");
    console.log("================================================");
    console.log(`Nama produk                 : ${namaProduk}`);

    console.log("\nRINCIAN BAHAN DAN KOMPONEN");

    for (const komponen of daftarKomponen) {
        console.log(
            `- ${komponen.nama}: ${formatJumlah(komponen.jumlahPakai, komponen.satuanPakai)} digunakan, biaya ${rupiah(komponen.biaya)}, sisa ${formatJumlah(komponen.sisa, komponen.satuanSisa)}`
        );
    }

    console.log(`\nTotal biaya bahan/komponen  : ${rupiah(totalBiayaKomponen)}`);
    console.log(`Biaya tak terduga           : ${rupiah(biayaTakTerduga)}`);
    console.log(`Total biaya produksi       : ${rupiah(totalBiayaProduksi)}`);
    console.log(`Jumlah hasil produksi      : ${jumlahProduksi} ${satuanProduksi}`);
    console.log(`HPP per ${satuanProduksi}             : ${rupiah(hppPerProduk)}`);
    console.log(`Keuntungan yang dipilih    : ${keuntungan}%`);
    console.log(`Harga sebelum pembulatan   : ${rupiah(hargaSebelumPembulatan)}`);
    console.log(`Harga jual yang disarankan : ${rupiah(hargaJual)}`);
    console.log("Catatan: harga dibulatkan ke atas.");
    console.log("================================================");

    // Menyimpan data produk ke dalam daftar produk.
    idTerakhir++;

    const produkBaru: Produk = {
        id: idTerakhir,
        nama: namaProduk,
        daftarKomponen: [...daftarKomponen],
        totalBiayaKomponen: totalBiayaKomponen,
        biayaTakTerduga: biayaTakTerduga,
        jumlahProduksi: jumlahProduksi,
        satuanProduksi: satuanProduksi,
        keuntungan: keuntungan,
        hppPerProduk: hppPerProduk,
        hargaJual: hargaJual,
        statusAktif: true
    };

    daftarProduk.push(produkBaru);

    console.log("Produk berhasil disimpan!");
}


// Fungsi untuk mengubah data produk berdasarkan ID.
async function ubahDataProduk(): Promise<void> {
    console.log("\n========== UBAH DATA PRODUK ==========");

    // Memeriksa apakah belum ada produk.
    if (daftarProduk.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    const idInput = await tanya("Masukkan ID produk: ");
    const id = Number(idInput);
    const produk = daftarProduk.find((item) => item.id === id);

    // Memeriksa apakah produk ditemukan.
    if (!produk) {
        console.log("Produk tidak ditemukan.");
        return;
    }

    // Data baru ditampung dulu agar data lama tidak berubah jika ada input yang salah.
    let statusBaru: boolean = produk.statusAktif;
    let namaBaru = produk.nama;
    let jumlahBaru = produk.jumlahProduksi;
    let biayaBaru = produk.biayaTakTerduga;
    let keuntunganBaru = produk.keuntungan;

    // Mengubah status aktif produk.
    console.log(`\nStatus produk saat ini: ${produk.statusAktif ? "Aktif" : "Tidak Aktif"}`);
    console.log("1. Aktif");
    console.log("2. Tidak Aktif");

    const inputStatus = await tanya("Pilih status baru (Enter jika tetap): ");

    if (inputStatus === "1") {
        statusBaru = true;
    } else if (inputStatus === "2") {
        statusBaru = false;
    } else if (inputStatus !== "") {
        console.log("Pilihan status tidak valid. Perubahan dibatalkan.");
        return;
    }

    // Mengubah nama produk.
    console.log(`Nama produk saat ini: ${produk.nama}`);
    const inputNama = await tanya("Masukkan nama baru (Enter jika tetap): ");

    if (inputNama !== "") {
        namaBaru = inputNama;
    }

    // Mengubah jumlah produksi.
    console.log(`Jumlah produksi saat ini: ${produk.jumlahProduksi} ${produk.satuanProduksi}`);
    const inputJumlah = await tanya("Masukkan jumlah produksi baru (Enter jika tetap): ");

    if (inputJumlah !== "") {
        const jumlah = Number(inputJumlah.replace(",", "."));

        if (!Number.isFinite(jumlah) || jumlah <= 0) {
            console.log("Jumlah produksi tidak valid. Perubahan dibatalkan.");
            return;
        }

        jumlahBaru = jumlah;
    }

    // Mengubah biaya tak terduga.
    console.log(`Biaya tak terduga saat ini: ${rupiah(produk.biayaTakTerduga)}`);
    const inputBiaya = await tanya("Masukkan biaya tak terduga baru (Enter jika tetap): ");

    if (inputBiaya !== "") {
        const biaya = Number(inputBiaya.replace(",", "."));

        if (!Number.isFinite(biaya) || biaya < 0) {
            console.log("Biaya tak terduga tidak valid. Perubahan dibatalkan.");
            return;
        }

        biayaBaru = biaya;
    }

    // Mengubah persentase keuntungan.
    console.log(`Keuntungan saat ini: ${produk.keuntungan}%`);
    const inputKeuntungan = await tanya("Masukkan keuntungan baru (%) (Enter jika tetap): ");

    if (inputKeuntungan !== "") {
        const keuntungan = Number(inputKeuntungan.replace(",", "."));

        if (!Number.isFinite(keuntungan) || keuntungan < 0) {
            console.log("Persentase keuntungan tidak valid. Perubahan dibatalkan.");
            return;
        }

        keuntunganBaru = keuntungan;
    }

    // Semua input valid, simpan perubahan lalu hitung ulang HPP dan harga jual.
    produk.statusAktif = statusBaru;
    produk.nama = namaBaru;
    produk.jumlahProduksi = jumlahBaru;
    produk.biayaTakTerduga = biayaBaru;
    produk.keuntungan = keuntunganBaru;

    const totalBiayaProduksi = produk.totalBiayaKomponen + produk.biayaTakTerduga;
    produk.hppPerProduk = totalBiayaProduksi / produk.jumlahProduksi;
    produk.hargaJual = hitungHargaJual(produk.hppPerProduk, produk.keuntungan);

    console.log("Data produk berhasil diperbarui!");
}

// Fungsi untuk menghapus produk.
async function hapusDataProduk(): Promise<void> {
    console.log("\n========== HAPUS DATA PRODUK ==========");

    if (daftarProduk.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    const idInput = await tanya("Masukkan ID produk yang ingin dihapus: ");
    const id = Number(idInput);

    const index = daftarProduk.findIndex((produk) => produk.id === id);

    if (index === -1) {
        console.log("Produk tidak ditemukan.");
        return;
    }

    const konfirmasi = await tanya("Yakin ingin menghapus produk ini? (y/n): ");

    if (konfirmasi.toLowerCase() === "y") {
        daftarProduk.splice(index, 1);
        console.log("Produk berhasil dihapus!");
    } else {
        console.log("Penghapusan dibatalkan.");
    }
}

// Fungsi untuk mencari produk berdasarkan nama dan status.
async function cariProduk(): Promise<void> {
    console.log("\n========== CARI PRODUK ==========");

    if (daftarProduk.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    const kataKunci = await tanya("Masukkan nama produk yang dicari: ");

    // Memilih filter status produk.
    console.log("\nFilter Status Produk:");
    console.log("1. Semua Status");
    console.log("2. Aktif");
    console.log("3. Tidak Aktif");

    const pilihanStatus = await tanya("Pilih filter status (1-3): ");

    // Memeriksa pilihan filter.
    if (!["1", "2", "3"].includes(pilihanStatus)) {
        console.log("Pilihan filter tidak valid.");
        return;
    }

    // Mencari produk berdasarkan nama dan status.
    const hasilPencarian = daftarProduk.filter((produk) => {
        const cocokNama = produk.nama.toLowerCase().includes(
            kataKunci.toLowerCase().trim()
        );

        const cocokStatus =
            pilihanStatus === "1" ||
            (pilihanStatus === "2" && produk.statusAktif === true) ||
            (pilihanStatus === "3" && produk.statusAktif === false);

        return cocokNama && cocokStatus;
    });

    // Menampilkan jumlah hasil pencarian.
    console.log(`\nJumlah hasil pencarian: ${hasilPencarian.length}`);

    // Memeriksa apakah produk ditemukan.
    if (hasilPencarian.length === 0) {
        console.log("Produk tidak ditemukan.");
        return;
    }

    console.log("\nHasil pencarian:");

    for (const produk of hasilPencarian) {
        console.log("-----------------------------------");
        console.log(`ID Produk       : ${produk.id}`);
        console.log(`Nama Produk     : ${produk.nama}`);
        console.log(`HPP per Produk  : ${rupiah(produk.hppPerProduk)}`);
        console.log(`Harga Jual      : ${rupiah(produk.hargaJual)}`);
        console.log(`Status Produk   : ${produk.statusAktif ? "Aktif" : "Tidak Aktif"}`);
    }

    console.log("===================================");
}

async function menuUtama(): Promise<void> {
    let pilihan = "";

    while (pilihan !== "7") {
        console.log("\n===== MENU KALKULATOR HPP =====");
        console.log("1. Tambah Produk");
        console.log("2. Lihat Daftar Produk");
        console.log("3. Detail Produk Berdasarkan ID");
        console.log("4. Ubah Data Produk");
        console.log("5. Hapus Data Produk");
        console.log("6. Cari Produk");
        console.log("7. Keluar");

        pilihan = await tanya("Pilih menu (1-7): ");

        switch (pilihan) {
            case "1":
                await tambahProduk();
                break;
            case "2":
                tampilkanDaftarProduk();
                break;
            case "3":
                await tampilkanDetailProduk();
                break;
            case "4":
                await ubahDataProduk();
                break;
            case "5":
                await hapusDataProduk();
                break;
            case "6":
                await cariProduk();
                break;
            case "7":
                console.log("Program selesai. Terima kasih!");
                break;
            default:
                console.log("Pilihan tidak valid. Silakan pilih 1-7.");
                break;
        }
    }
}

menuUtama()
    .catch((error: unknown) => {
        console.error("Terjadi kesalahan:", error);
    })
    .finally(() => {
        rl.close();
    });
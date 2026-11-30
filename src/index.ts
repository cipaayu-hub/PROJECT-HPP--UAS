
import * as readline from "readline";

// Membuat antarmuka untuk input dan output terminal.
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

// Menyimpan rincian setiap bahan atau komponen.
type Komponen = {
    nama: string;
    jumlahPakai: number;
    satuanPakai: string;
    biaya: number;
    sisa: number;
    satuanSisa: string;
};

// Menyimpan data setiap produk.
type Produk = {
    id: string;
    nama: string;
    daftarKomponen: Komponen[];
    totalBiayaKomponen: number;
    biayaTakTerduga: number;
    totalBiayaProduksi: number;
    jumlahProduksi: number;
    satuanProduksi: string;
    keuntungan: number;
    hppPerProduk: number;
    hargaJual: number;
    aktif: boolean;
};

// Menyimpan seluruh produk selama program berjalan.
const daftarProduk: Produk[] = [];

// Menentukan nomor ID produk berikutnya.
let nomorProdukBerikutnya = 1;

// Membuat ID produk secara otomatis.
function buatIdProduk(): string {
    let id = "";

    do {
        id = `PRD-${String(nomorProdukBerikutnya).padStart(3, "0")}`;
        nomorProdukBerikutnya++;
    } while (daftarProduk.some(produk => produk.id === id));

    return id;
}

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
    let valid = false;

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

// Fungsi untuk meminta angka lebih besar dari nol.
async function inputPositif(pertanyaan: string): Promise<number> {
    let angka = 0;
    let valid = false;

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
    let valid = false;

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
    let valid = false;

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

// Fungsi untuk membulatkan harga jual ke atas dengan kelipatan Rp500.
function hitungHargaJual(hpp: number, keuntungan: number): number {
    const hargaSebelumPembulatan = hpp * (1 + keuntungan / 100);
    const sisaPembulatan = hargaSebelumPembulatan % 500;

    return sisaPembulatan === 0
        ? hargaSebelumPembulatan
        : hargaSebelumPembulatan + (500 - sisaPembulatan);
}

// ==================================================
// FUNGSI CREATE / TAMBAH PRODUK
// ==================================================

async function tambahProduk(): Promise<void> {
    console.log("\n================================================");
    console.log("              TAMBAH PRODUK");
    console.log("================================================");

    // Meminta nama produk dan menolak input kosong.
    let namaProduk = "";

    while (namaProduk.trim() === "") {
        namaProduk = await tanya("Nama produk: ");

        if (namaProduk.trim() === "") {
            console.log("Nama produk tidak boleh kosong.");
        }
    }

    // Membuat ID produk secara otomatis.
    const idProduk = buatIdProduk();

    // Menyimpan komponen khusus untuk produk ini.
    const daftarKomponen: Komponen[] = [];

    // Menghitung total biaya komponen produk ini.
    let totalBiayaKomponen = 0;

    let tambahKomponen = true;

    // Memulai proses input komponen.
    while (tambahKomponen) {
        console.log("\n--- Input Bahan atau Komponen ---");

        let nama = await tanya("Nama bahan/komponen: ");
        const hargaBeli = await inputPositif("Harga pembelian total (Rp): ");

        const dataBeli = await inputJumlahSatuan(
            "Jumlah yang dibeli (contoh: 3 kg atau 50 pcs): "
        );

        let dataPakai = await inputJumlahSatuan(
            "Jumlah yang digunakan (contoh: 300 g atau 4 pcs): "
        );

        let dataKomponenValid = false;

        // Memvalidasi nama, satuan, dan jumlah komponen.
        while (!dataKomponenValid) {
            if (nama.trim() === "") {
                console.log("Nama bahan/komponen tidak boleh kosong.");
                nama = await tanya("Masukkan nama bahan/komponen: ");
                continue;
            }

            if (
                kelompokSatuan(dataBeli.satuan) !==
                kelompokSatuan(dataPakai.satuan)
            ) {
                console.log("Satuan pembelian dan pemakaian harus sejenis.");

                dataPakai = await inputJumlahSatuan(
                    "Masukkan ulang jumlah yang digunakan: "
                );
                continue;
            }

            const jumlahBeliDasar = konversiSatuan(
                dataBeli.jumlah,
                dataBeli.satuan
            );

            const jumlahPakaiDasar = konversiSatuan(
                dataPakai.jumlah,
                dataPakai.satuan
            );

            if (jumlahPakaiDasar <= jumlahBeliDasar) {
                dataKomponenValid = true;
            } else {
                console.log("Jumlah yang digunakan melebihi jumlah yang dibeli.");

                dataPakai = await inputJumlahSatuan(
                    "Masukkan ulang jumlah yang digunakan: "
                );
            }
        }

        // Mengubah jumlah pembelian dan pemakaian ke satuan dasar.
        const jumlahBeliDasar = konversiSatuan(
            dataBeli.jumlah,
            dataBeli.satuan
        );

        const jumlahPakaiDasar = konversiSatuan(
            dataPakai.jumlah,
            dataPakai.satuan
        );

        // Menghitung biaya komponen yang digunakan.
        let biayaTerpakai = hargaBeli;
        biayaTerpakai *= jumlahPakaiDasar;
        biayaTerpakai /= jumlahBeliDasar;

        // Menghitung sisa komponen.
        let sisaDasar = jumlahBeliDasar - jumlahPakaiDasar;

        if (sisaDasar < 0) {
            sisaDasar = 0;
        }

        let sisa = sisaDasar;

        if (dataBeli.satuan === "kg" || dataBeli.satuan === "l") {
            sisa = sisaDasar / 1000;
        }

        // Menambahkan biaya komponen ke total biaya.
        totalBiayaKomponen += biayaTerpakai;

        // Menyimpan komponen ke dalam daftar komponen produk.
        daftarKomponen.push({
            nama: nama.trim(),
            jumlahPakai: dataPakai.jumlah,
            satuanPakai: dataPakai.satuan,
            biaya: biayaTerpakai,
            sisa: sisa,
            satuanSisa: dataBeli.satuan,
        });

        console.log(`Biaya komponen digunakan: ${rupiah(biayaTerpakai)}`);
        console.log(`Sisa komponen: ${formatJumlah(sisa, dataBeli.satuan)}`);

        // Memastikan pilihan pengguna valid.
        let jawabanLanjut = "";
        let pilihanLanjutValid = false;

        while (!pilihanLanjutValid) {
            jawabanLanjut = (
                await tanya("Tambah bahan/komponen lain? (y/n): ")
            ).toLowerCase();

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

    // Meminta biaya tak terduga.
    console.log("\n--- Biaya Tak Terduga ---");
    console.log("1. Masukkan nominal biaya");
    console.log("2. Masukkan persentase dari biaya komponen");
    console.log("3. Tidak ada biaya tak terduga");

    let metodeBiayaValid = false;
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
            biayaTakTerduga = await inputBiaya(
                "Nominal biaya tak terduga (Rp): "
            );
            break;

        case 2: {
            const persentase = await inputBiaya(
                "Persentase biaya tak terduga (contoh: 10 untuk 10%): "
            );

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

    // Meminta jumlah produksi.
    const jumlahProduksi = await inputPositif(
        "Jumlah produk yang dihasilkan dalam satu batch: "
    );

    // Meminta satuan hasil produksi.
    let satuanProduksi = "";

    while (satuanProduksi.trim() === "") {
        satuanProduksi = await tanya(
            "Satuan hasil produk (contoh: porsi/potong/bungkus/botol): "
        );

        if (satuanProduksi.trim() === "") {
            console.log("Satuan produksi tidak boleh kosong.");
        }
    }

    // Meminta pilihan persentase keuntungan.
    console.log("\n--- Pilihan Keuntungan ---");
    console.log("1. Keuntungan 20%");
    console.log("2. Keuntungan 30%");
    console.log("3. Keuntungan 50%");

    let pilihanKeuntungan = 0;
    let pilihanKeuntunganValid = false;

    while (!pilihanKeuntunganValid) {
        pilihanKeuntungan = await inputAngka("Pilih keuntungan (1/2/3): ");

        if (
            pilihanKeuntungan === 1 ||
            pilihanKeuntungan === 2 ||
            pilihanKeuntungan === 3
        ) {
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

    // Menghitung total biaya produksi.
    const totalBiayaProduksi =
        totalBiayaKomponen + biayaTakTerduga;

    // Menghitung HPP per produk.
    const hppPerProduk = totalBiayaProduksi / jumlahProduksi;

    // Menghitung harga jual sebelum pembulatan.
    const hargaSebelumPembulatan =
        hppPerProduk * (1 + keuntungan / 100);

    // Menghitung harga jual dengan pembulatan ke atas.
    const hargaJual = hitungHargaJual(hppPerProduk, keuntungan);

    // Membuat objek produk beserta seluruh hasil perhitungan.
    const produkBaru: Produk = {
        id: idProduk,
        nama: namaProduk.trim(),
        daftarKomponen: daftarKomponen,
        totalBiayaKomponen: totalBiayaKomponen,
        biayaTakTerduga: biayaTakTerduga,
        totalBiayaProduksi: totalBiayaProduksi,
        jumlahProduksi: jumlahProduksi,
        satuanProduksi: satuanProduksi.trim(),
        keuntungan: keuntungan,
        hppPerProduk: hppPerProduk,
        hargaJual: hargaJual,
        aktif: true,
    };

    // Menyimpan produk baru ke dalam daftar produk.
    daftarProduk.push(produkBaru);

    // Menampilkan laporan hasil perhitungan HPP.
    console.log("\n================================================");
    console.log("              LAPORAN HPP PRODUK");
    console.log("================================================");
    console.log(`ID produk                   : ${produkBaru.id}`);
    console.log(`Nama produk                 : ${produkBaru.nama}`);

    console.log("\nRINCIAN BAHAN DAN KOMPONEN");

    for (const komponen of produkBaru.daftarKomponen) {
        console.log(
            `- ${komponen.nama}: ${formatJumlah(
                komponen.jumlahPakai,
                komponen.satuanPakai
            )} digunakan, biaya ${rupiah(
                komponen.biaya
            )}, sisa ${formatJumlah(
                komponen.sisa,
                komponen.satuanSisa
            )}`
        );
    }

    console.log(`\nTotal biaya bahan/komponen  : ${rupiah(totalBiayaKomponen)}`);
    console.log(`Biaya tak terduga           : ${rupiah(biayaTakTerduga)}`);
    console.log(`Total biaya produksi        : ${rupiah(totalBiayaProduksi)}`);
    console.log(`Jumlah hasil produksi       : ${jumlahProduksi} ${satuanProduksi}`);
    console.log(`HPP per ${satuanProduksi}              : ${rupiah(hppPerProduk)}`);
    console.log(`Keuntungan yang dipilih     : ${keuntungan}%`);
    console.log(`Harga sebelum pembulatan    : ${rupiah(hargaSebelumPembulatan)}`);
    console.log(`Harga jual yang disarankan  : ${rupiah(hargaJual)}`);
    console.log("Catatan: harga dibulatkan ke atas.");
    console.log("================================================");
    console.log("Produk berhasil disimpan ke daftar produk!");
}

// ==================================================
// FUNGSI READ / MENAMPILKAN DAFTAR PRODUK
// ==================================================

function tampilkanDaftarProduk(): void {
    console.log("\n========== DAFTAR PRODUK ==========");

    const produkAktif = daftarProduk.filter(
        (produk) => produk.aktif
    );

    if (produkAktif.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    for (const produk of produkAktif) {
        console.log("-----------------------------------");
        console.log(`ID Produk          : ${produk.id}`);
        console.log(`Nama Produk        : ${produk.nama}`);
        console.log(`Total Biaya        : ${rupiah(produk.totalBiayaProduksi)}`);
        console.log(`Jumlah Produksi    : ${produk.jumlahProduksi} ${produk.satuanProduksi}`);
        console.log(`HPP per Produk     : ${rupiah(produk.hppPerProduk)}`);
        console.log(`Harga Jual         : ${rupiah(produk.hargaJual)}`);
    }

    console.log("===================================");
}

// ==================================================
// FUNGSI UPDATE / MENGUBAH DATA PRODUK
// ==================================================

async function ubahDataProduk(): Promise<void> {
    console.log("\n========== UBAH DATA PRODUK ==========");

    const produkAktif = daftarProduk.filter(
        (produk) => produk.aktif
    );

    if (produkAktif.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    const idInput = await tanya("Masukkan ID produk: ");
    const id = idInput.trim().toUpperCase();

    const produk = daftarProduk.find(
        (item) => item.id.toUpperCase() === id && item.aktif
    );

    if (!produk) {
        console.log("Produk tidak ditemukan.");
        return;
    }

    console.log(`Nama produk saat ini: ${produk.nama}`);
    const namaBaru = await tanya("Masukkan nama baru (Enter jika tetap): ");

    if (namaBaru.trim() !== "") {
        produk.nama = namaBaru.trim();
    }

    console.log(`Jumlah produksi saat ini: ${produk.jumlahProduksi}`);
    const jumlahBaru = await tanya("Masukkan jumlah produksi baru (Enter jika tetap): ");

    if (jumlahBaru.trim() !== "") {
        const jumlah = Number(jumlahBaru.replace(",", "."));

        if (!Number.isFinite(jumlah) || jumlah <= 0) {
            console.log("Jumlah produksi tidak valid.");
            return;
        }

        produk.jumlahProduksi = jumlah;
    }

    const keuntunganBaru = await tanya(
        "Masukkan keuntungan baru (%) (Enter jika tetap): "
    );

    if (keuntunganBaru.trim() !== "") {
        const keuntungan = Number(keuntunganBaru.replace(",", "."));

        if (!Number.isFinite(keuntungan) || keuntungan < 0) {
            console.log("Persentase keuntungan tidak valid.");
            return;
        }

        produk.keuntungan = keuntungan;
    }

    // Memperbarui total biaya dan HPP setelah perubahan data.
    produk.totalBiayaProduksi =
        produk.totalBiayaKomponen + produk.biayaTakTerduga;

    produk.hppPerProduk =
        produk.totalBiayaProduksi / produk.jumlahProduksi;

    produk.hargaJual = hitungHargaJual(
        produk.hppPerProduk,
        produk.keuntungan
    );

    console.log("Data produk berhasil diperbarui!");
}

// ==================================================
// FUNGSI DELETE / MENGHAPUS PRODUK
// ==================================================

async function hapusDataProduk(): Promise<void> {
    console.log("\n========== HAPUS DATA PRODUK ==========");

    const produkAktif = daftarProduk.filter(
        (produk) => produk.aktif
    );

    if (produkAktif.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    const idInput = await tanya(
        "Masukkan ID produk yang ingin dihapus: "
    );

    const id = idInput.trim().toUpperCase();

    const produk = daftarProduk.find(
        (item) => item.id.toUpperCase() === id && item.aktif
    );

    if (!produk) {
        console.log("Produk tidak ditemukan.");
        return;
    }

    const konfirmasi = await tanya(
        "Yakin ingin menghapus produk ini? (y/n): "
    );

    if (konfirmasi.toLowerCase() === "y") {
        produk.aktif = false;
        console.log("Produk berhasil dihapus!");
    } else {
        console.log("Penghapusan dibatalkan.");
    }
}

// ==================================================
// FUNGSI SEARCH / MENCARI PRODUK
// ==================================================

async function cariProduk(): Promise<void> {
    console.log("\n========== CARI PRODUK ==========");

    const produkAktif = daftarProduk.filter(
        (produk) => produk.aktif
    );

    if (produkAktif.length === 0) {
        console.log("Belum ada produk yang tersimpan.");
        return;
    }

    const kataKunci = (
        await tanya("Masukkan nama atau ID produk yang dicari: ")
    ).trim().toLowerCase();

    const hasilPencarian = produkAktif.filter(
        (produk) =>
            produk.nama.toLowerCase().includes(kataKunci) ||
            produk.id.toLowerCase().includes(kataKunci)
    );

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
    }

    console.log("===================================");
}

// ==================================================
// MENU UTAMA
// ==================================================

async function menuUtama(): Promise<void> {
    let pilihan = "";

    while (pilihan !== "6") {
        console.log("\n===== MENU KALKULATOR HPP =====");
        console.log("1. Tambah Produk");
        console.log("2. Lihat Daftar Produk");
        console.log("3. Ubah Data Produk");
        console.log("4. Hapus Data Produk");
        console.log("5. Cari Produk");
        console.log("6. Keluar");

        pilihan = await tanya("Pilih menu (1-6): ");

        switch (pilihan) {
            case "1":
                // Menjalankan proses Create.
                await tambahProduk();
                break;

            case "2":
                // Menjalankan proses Read.
                tampilkanDaftarProduk();
                break;

            case "3":
                // Menjalankan proses Update.
                await ubahDataProduk();
                break;

            case "4":
                // Menjalankan proses Delete.
                await hapusDataProduk();
                break;

            case "5":
                // Menjalankan proses Search.
                await cariProduk();
                break;

            case "6":
                console.log("Program selesai. Terima kasih!");
                break;

            default:
                console.log("Pilihan tidak valid. Silakan pilih 1-6.");
                break;
        }
    }
}

// Menjalankan menu utama dan menutup terminal setelah program selesai.
menuUtama()
    .catch((error: unknown) => {
        console.error("Terjadi kesalahan:", error);
    })
    .finally(() => {
        rl.close();
    });

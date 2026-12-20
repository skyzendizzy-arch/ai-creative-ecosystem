# Delta: Konteksku (kemampuan baru)

## ADDED Requirements

### Requirement: Latar disimpan sekali, dipilih sekali
Pengguna HARUS bisa menyimpan beberapa konteks latar (nama, gaya
brand, audiens, produk, catatan) di browser perangkat ini dan
memilih satu yang aktif; konteks aktif HARUS otomatis ikut ke
tool AI tanpa ditulis ulang.

#### Scenario: Konteks aktif ikut ke tool
- WHEN pengguna memilih konteks "Kedai Kopiku" lalu membuka tool AI
- THEN halaman tool menyatakan konteks itu ikut, dan prompt yang
  dirender memuat isi latarnya

### Requirement: Transparan dan bisa dimatikan
Isi konteks yang ikut HARUS bisa dilihat pengguna di halaman tool
sebelum menjalankan, dan pengguna HARUS bisa mematikannya untuk
pemakaian itu tanpa menghapus konteksnya.

#### Scenario: Matikan untuk sekali pakai
- WHEN pengguna melepas centang "Ikutkan Konteksku" lalu menjalankan tool
- THEN prompt tidak memuat latar konteks dan konteks tersimpan utuh

### Requirement: Data lokal, bisa dihapus dengan konfirmasi
Konteksku TIDAK BOLEH dikirim ke layanan luar; menghapus konteks
HARUS meminta konfirmasi yang menyebut namanya. Batas dinyatakan:
tersimpan per browser, dan konteks yang ikut tercatat apa adanya
di Riwayat pemakaian itu.

#### Scenario: Hapus konteks
- WHEN pengguna klik Hapus pada sebuah konteks
- THEN aplikasi meminta konfirmasi dulu; batal berarti tidak ada
  yang terhapus

### Requirement: Latar bukan izin mengarang
Model HARUS memakai latar hanya sebagai gaya/audiens/produk yang
pengguna tulis sendiri; fakta produk di luar latar dan brief
TIDAK BOLEH dikarang, dan brief pengguna menang bila bertentangan.

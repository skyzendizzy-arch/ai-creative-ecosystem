---
name: Usulan Skill
about: Usulkan AI Skill baru atau perbaikan skill yang sudah ada
title: "[Skill] "
labels: skill
assignees: ""
---

## Ringkasan Skill

- Nama skill yang diusulkan:
- Usulan Skill ID (kebab-case, unik):
- Studio: Content Creator / Clipper / Affiliate / Music / Design /
  Writing & Productivity
- Tool terkait (baru / sudah ada — sebutkan namanya):
- Jenis: skill baru / perbaikan skill yang sudah ada

## Tujuan dan Konteks

- Masalah apa yang diselesaikan skill ini?
- Siapa target penggunanya?
- Platform publikasi atau konteks pemakaiannya (mis. TikTok, YouTube,
  blog, marketplace)?
- Mengapa skill ini membutuhkan instruksi khusus, bukan prompt generik?

## Rancangan Input

Field input yang dibutuhkan pengguna (nama, tipe, wajib/tidak, contoh
nilai):

| Field | Tipe | Wajib | Contoh |
| --- | --- | --- | --- |
|  |  |  |  |

## Rancangan Output

Struktur dan format output yang diharapkan. Sertakan contoh output yang
realistis (tulis manual sebagai contoh; jangan mengklaim contoh tersebut
adalah hasil model tertentu).

## Instruksi Khusus Skill

Poin-poin instruksi sistem yang membedakan skill ini: peran, gaya bahasa,
aturan kualitas, dan larangan. Contoh larangan yang wajib untuk skill
affiliate: tidak mengarang spesifikasi, harga, atau klaim produk;
memisahkan fakta dari hasil generasi.

## Model dan Hardware

- Kelas model minimum yang masuk akal (mis. ~3B / ~7–8B / ~13B+):
- Apakah sebagian fungsi dapat dilakukan secara rule-based (deterministik,
  bukan AI)? Jelaskan bila ya.
- Dependensi pada skill atau utilitas lain (bila ada):

## Permission yang Diminta

Centang hanya yang benar-benar dibutuhkan (prinsip least privilege):

- [ ] `model:execute`
- [ ] `project:read`
- [ ] `project:write`
- [ ] `file:read`
- [ ] `file:write`
- [ ] `media:probe`
- [ ] `network:external` (jelaskan alasannya)

Pengingat: skill bersifat deklaratif (`skill.yaml` + `SKILL.md`) dan tidak
menjalankan kode arbitrer. Usulan yang membutuhkan eksekusi kode dari
skill tidak dapat diterima; kemampuan berkode diusulkan sebagai modul inti
melalui template Usulan Fitur.

## Lisensi dan Sumber

Jika skill ini terinspirasi dari atau menyertakan materi pihak ketiga
(prompt, templat, dataset, aset), sebutkan sumber dan lisensinya. Materi
tanpa lisensi yang jelas tidak dapat digabungkan.

## Kesediaan Berkontribusi

- [ ] Saya bersedia menulis `skill.yaml` dan `SKILL.md` untuk usulan ini.
- [ ] Saya hanya mengusulkan idenya.

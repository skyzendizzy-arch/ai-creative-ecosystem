"""Paket Konten Produk: alur inti, klaim, tanpa model, dan isolasi."""
import json
import os
import subprocess
import sys
import tempfile
import textwrap
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import product_content  # noqa: E402


def test_claim_checker_flags_unsupported_price_discount_stock_and_benefit():
    product = {
        "name": "Botol minum lipat",
        "facts": "Botol bisa dilipat. Tutupnya rapat menurut label produk.",
        "experience": "Aku membawanya ke kantor dan tidak tumpah di tas.",
        "price": "",
    }
    package = {
        "script_scenes": [{
            "time": "0–3 detik",
            "spoken": "Cuma Rp49rb, diskon 50%, stok tersisa 3 dan pasti awet!",
            "on_screen": "Kapasitas 1 liter",
            "visual": "Pegang produk",
        }],
        "caption": "Botol terbaik nomor 1.",
        "cta": "Klik tautan",
        "hashtags": ["#botol"],
        "disclosure": "Disclosure affiliate.",
    }
    report = product_content.check_claims(product, package)
    kinds = {item["kind"] for item in report["findings"]}
    assert report["is_ai"] is False
    assert {"number", "price", "discount", "stock", "benefit"} <= kinds
    assert report["critical_count"] >= 4


def test_claim_checker_allows_user_supplied_price_and_facts():
    product = {
        "name": "Kopi sachet",
        "facts": "Isi 10 sachet. Harga yang kulihat Rp49rb.",
        "experience": "Rasanya tidak terlalu manis menurutku.",
        "price": "Rp49.000",
    }
    package = {
        "script_scenes": [{
            "time": "0–3 detik",
            "spoken": "Isinya 10 sachet dan harganya Rp49rb saat kucatat.",
            "on_screen": "10 sachet",
            "visual": "Tunjukkan kemasan",
        }],
        "caption": "Menurutku rasanya tidak terlalu manis.",
        "cta": "Cek tautannya",
        "hashtags": ["#kopi"],
        "disclosure": "Disclosure affiliate.",
    }
    report = product_content.check_claims(product, package)
    assert report["critical_count"] == 0


def _claim_package(caption="", disclosure="Disclosure affiliate.", **extra):
    package = {
        "script_scenes": [], "caption": caption, "cta": "Klik tautan",
        "hashtags": [], "disclosure": disclosure,
    }
    package.update(extra)
    return package


def test_claim_checker_catches_word_prices_id_and_en():
    product = {
        "name": "Serum", "facts": "Botol kaca, dipakai malam hari.",
        "experience": "", "price": "",
    }
    for caption in (
            "Harganya cuma lima puluh ribu aja",
            "Cuma seratus ribu, buruan",
            "Harga dua juta untuk paket ini",
            "Only fifty thousand dollars",
            "Harganya lima puluh rupiah",
            "Diskon lima puluh persen hari ini"):
        report = product_content.check_claims(
            product, _claim_package(caption))
        kinds = {item["kind"] for item in report["findings"]
                 if item["severity"] == "critical"}
        assert "number" in kinds, caption
        assert report["ok"] is False, caption
    # Harga kata dengan konteks harga juga temuan price bila harga
    # produk belum dimasukkan sama sekali.
    report = product_content.check_claims(
        product, _claim_package("Harganya cuma lima puluh ribu aja"))
    assert "price" in {item["kind"] for item in report["findings"]}


def test_claim_checker_word_price_supported_by_entered_price():
    base = {"name": "Serum", "facts": "Botol kaca.", "experience": ""}
    # Harga digit mendukung harga kata yang sama, dan sebaliknya.
    for product, caption in (
            ({**base, "price": "Rp50.000"}, "Harganya lima puluh ribu"),
            ({**base, "price": "lima puluh ribu"}, "Harganya Rp50.000"),
            ({**base, "price": "$50,000"},
             "Only fifty thousand dollars"),
            ({**base, "facts": "Harga yang kulihat seratus ribu.",
              "price": ""}, "Harganya Rp100rb")):
        report = product_content.check_claims(
            product, _claim_package(caption))
        assert report["critical_count"] == 0, (product, caption, report)
    # Harga sudah diisi tetapi nilainya beda: tetap kritis (number).
    report = product_content.check_claims(
        {**base, "price": "Rp40.000"},
        _claim_package("Harganya lima puluh ribu"))
    assert report["critical_count"] >= 1
    assert "number" in {item["kind"] for item in report["findings"]}


def test_claim_checker_checks_hook_and_angle():
    product = {
        "name": "Serum", "facts": "Botol kaca.", "experience": "",
        "price": "",
    }
    clean = _claim_package("Serum untuk malam hari.")
    # Hook dari parameter, hook dari dalam package, dan angle.
    for package, kwargs, section in (
            (clean, {"hook": "Cuma seratus ribu?"}, "hook"),
            (_claim_package("Serum.", hook="Kulitku langsung cerah!"),
             {}, "hook"),
            (clean, {"angle": "Harga dua juta"}, "angle"),
            (_claim_package("Serum.", angle="Banyak yang bilang bagus"),
             {}, "angle")):
        report = product_content.check_claims(product, package, **kwargs)
        assert report["critical_count"] >= 1, (package, kwargs, report)
        assert section in {item["section"]
                           for item in report["findings"]}


def test_claim_checker_benefit_testimonial_and_disclosure_gate():
    product = {
        "name": "Serum", "facts": "Botol kaca, dipakai malam hari.",
        "experience": "", "price": "",
    }
    strong = product_content.check_claims(
        product, _claim_package("Kulitku langsung cerah!"))
    assert any(item["kind"] == "benefit"
               and item["severity"] == "critical"
               for item in strong["findings"])
    testimonial = product_content.check_claims(
        product, _claim_package("Banyak yang bilang bagus banget."))
    assert any(item["kind"] == "testimonial"
               and item["severity"] == "critical"
               for item in testimonial["findings"])
    weak = product_content.check_claims(
        product, _claim_package("Kulit terasa lebih cerah."))
    assert weak["critical_count"] == 0
    assert any(item["kind"] == "benefit"
               and item["severity"] == "warning"
               for item in weak["findings"])
    empty_disclosure = product_content.check_claims(
        product, _claim_package("Serum malam.", disclosure="   "))
    assert any(item["kind"] == "disclosure"
               and item["severity"] == "critical"
               for item in empty_disclosure["findings"])
    assert empty_disclosure["ok"] is False
    # Pengalaman pengguna sendiri mendukung kalimat pengalamannya.
    supported = product_content.check_claims(
        {**product,
         "experience": "Kulitku langsung cerah setelah kupakai."},
        _claim_package("Kulitku langsung cerah."))
    assert supported["critical_count"] == 0
    # Kata bilangan biasa bukan klaim harga.
    plain = product_content.check_claims(
        product, _claim_package(
            "Salah satu serum malam, cuma dua langkah."))
    assert plain["critical_count"] == 0, plain


def test_parse_hooks_requires_exactly_three_distinct_options():
    output = json.dumps({"options": [
        {"angle": "Masalah", "hook": "Tas penuh lagi?", "why": "Relate"},
        {"angle": "Pengalaman", "hook": "Kemarin kubawa ke kantor", "why": "Pribadi"},
        {"angle": "Pertanyaan", "hook": "Botol bisa dilipat?", "why": "Penasaran"},
    ]})
    assert len(product_content.parse_hooks(output)) == 3
    try:
        product_content.parse_hooks('{"options":[{"angle":"A","hook":"B"}]}')
    except ValueError:
        pass
    else:
        raise AssertionError("hook tidak tepat tiga diterima")


def _run_script(script: str, public: bool = False):
    env = os.environ.copy()
    env["ACE_DATA_DIR"] = tempfile.mkdtemp(prefix="ace-product-test-")
    if public:
        env.update({
            "ACE_EDITION": "public",
            "ACE_CORS_ORIGINS": "https://app.example.com",
            "ACE_SESSION_SECRET": "s" * 40,
            "ACE_OPERATOR_SECRET": "o" * 40,
            "ACE_OPERATOR_USERNAMES": "operator",
            "ACE_EXTERNAL_BASE_URL": "https://provider.example/v1",
            "ACE_EXTERNAL_MODEL": "fake-model",
            "ACE_EXTERNAL_API_KEY": "fake-key",
            "ACE_PUBLIC_DAILY_AI_REQUESTS": "10",
            "ACE_MAX_UPLOAD_MB": "25",
        })
    result = subprocess.run(
        [sys.executable, "-c", textwrap.dedent(script)],
        cwd=Path(__file__).resolve().parents[1], env=env,
        capture_output=True, text=True, timeout=120)
    assert result.returncode == 0, result.stdout + result.stderr


def test_product_content_flow_with_mock_model_and_no_model():
    _run_script("""
        import json
        from fastapi.testclient import TestClient
        from app import providers
        from app.main import app

        client = TestClient(app, base_url="http://127.0.0.1")
        product = client.post('/api/product-content/products', json={
            'name': 'Botol lipatku',
            'facts': 'botolnya bisa dilipat, tutup rapat, isi 500 ml',
            'experience': 'kmrn kubawa ke kantor, ga tumpah di tas',
            'price': 'Rp49rb', 'link': 'https://example.com/produk',
            'audience': 'anak kos dan pekerja', 'platform': 'TikTok',
            'tone': 'santai kayak ngobrol',
        })
        assert product.status_code == 200, product.text
        product = product.json()
        assert product['price_recorded_at']

        async def no_ollama():
            return {'available': False, 'models': []}
        providers.ollama_status = no_ollama
        providers.external_status = lambda: {'available': False, 'models': []}
        no_model = client.post('/api/product-content/hooks', json={
            'product_id': product['id']}).json()
        assert no_model['ok'] is False and no_model['code'] == 'no_model'
        assert no_model['options'] == []
        assert 'Fakta dari pengguna' in no_model['prompt']

        calls = []
        async def fake_generate(system, user, model='', provider='',
                                max_output_tokens=None):
            calls.append(user)
            if 'tepat 3 pilihan' in user:
                return json.dumps({'options': [
                    {'angle': 'Masalah tas penuh', 'hook': 'Tasmu penuh gara-gara botol?', 'why': 'Masalah'},
                    {'angle': 'Pengalaman kantor', 'hook': 'Kemarin botol ini kubawa ke kantor', 'why': 'Pribadi'},
                    {'angle': 'Pertanyaan lipat', 'hook': 'Botol minum kok bisa dilipat?', 'why': 'Penasaran'},
                ]}), 'ollama', 'fake-local'
            return json.dumps({
                'script_scenes': [
                    {'time': '0–3 detik', 'spoken': 'Botol minum kok bisa dilipat?', 'on_screen': 'Bisa dilipat', 'visual': 'Tunjukkan botol'},
                    {'time': '3–15 detik', 'spoken': 'Isinya 500 ml dan tutupnya rapat.', 'on_screen': '500 ml', 'visual': 'Tuang air'},
                    {'time': '15–32 detik', 'spoken': 'Kemarin kubawa ke kantor dan tidak tumpah di tas.', 'on_screen': 'Pengalamanku', 'visual': 'Masukkan ke tas'},
                    {'time': '32–45 detik', 'spoken': 'Harganya Rp49rb saat kucatat, cek tautannya.', 'on_screen': 'Cek harga terbaru', 'visual': 'Tunjuk tautan'},
                ],
                'caption': 'Botol lipat buat tas yang sempit.',
                'cta': 'Cek tautan produknya ya.',
                'hashtags': ['botollipat', '#anakKos'],
                'disclosure': 'Disclosure: tautan affiliate, saya dapat komisi tanpa biaya tambahan untukmu.',
            }), 'ollama', 'fake-local'
        providers.ollama_status = lambda: __import__('asyncio').sleep(
            0, result={'available': True, 'models': ['fake-local']})
        providers.generate = fake_generate

        hooks = client.post('/api/product-content/hooks', json={
            'product_id': product['id']}).json()
        assert hooks['ok'] is True and len(hooks['options']) == 3
        chosen = hooks['options'][2]
        generated = client.post('/api/product-content/packages/generate', json={
            'product_id': product['id'], 'angle': chosen['angle'],
            'hook': chosen['hook']}).json()
        assert generated['ok'] is True, generated
        assert generated['claim_report']['critical_count'] == 0
        assert generated['package']['hashtags'][0] == '#botollipat'

        saved = client.post('/api/product-content/packages', json={
            'product_id': product['id'], 'angle': chosen['angle'],
            'hook': chosen['hook'], 'package': generated['package'],
            'source': 'ai', 'provider': generated['provider'],
            'model': generated['model']}).json()
        assert saved['status'] == 'draft'
        posted = client.put(
            f"/api/product-content/packages/{saved['id']}",
            json={'status': 'posted'}).json()
        assert posted['status'] == 'posted' and posted['posted_at']

        # Variasi meminta sudut lain dan mengecualikan sudut lama.
        variation = client.post('/api/product-content/hooks', json={
            'product_id': product['id'],
            'exclude_angles': [chosen['angle']]}).json()
        assert variation['ok'] is True
        assert chosen['angle'] in calls[-1]

        # Pengukuran tanpa persetujuan tidak dicatat; dengan persetujuan
        # hanya kejadian/durasi, tanpa isi produk.
        denied = client.post('/api/product-content/validation-events', json={
            'event_type': 'completed', 'package_id': saved['id'],
            'duration_seconds': 600, 'consent': False}).json()
        assert denied['recorded'] is False
        accepted = client.post('/api/product-content/validation-events', json={
            'event_type': 'completed', 'package_id': saved['id'],
            'duration_seconds': 600, 'consent': True}).json()
        assert accepted['recorded'] is True
        home = client.get('/api/product-content').json()
        assert home['validation_summary']['completed']['total'] == 1
        assert 'Botol lipatku' not in json.dumps(home['validation_summary'])
    """)


def test_product_content_public_owner_isolation_and_gateway():
    _run_script("""
        import json
        from fastapi.testclient import TestClient
        from app import providers
        from app.main import app

        async def fake_generate(system, user, model='', provider='',
                                max_output_tokens=None):
            assert max_output_tokens == 2048
            return json.dumps({'options': [
                {'angle': 'A', 'hook': 'Hook A?', 'why': 'A'},
                {'angle': 'B', 'hook': 'Hook B?', 'why': 'B'},
                {'angle': 'C', 'hook': 'Hook C?', 'why': 'C'},
            ]}), 'openai-compatible', 'fake-model'
        providers.generate = fake_generate
        client = TestClient(app, base_url="https://app.example.com")
        def register(name):
            response = client.post('/api/auth/register', json={
                'username': name, 'password': 'kata-sandi-' + name})
            assert response.status_code == 200, response.text
            return {'Authorization': 'Bearer ' + response.json()['token']}
        ha, hb = register('penggunaa'), register('penggunab')
        product = client.post('/api/product-content/products', headers=ha, json={
            'name': 'Produk A', 'facts': 'fakta A', 'platform': 'TikTok'})
        assert product.status_code == 200, product.text
        pid = product.json()['id']
        assert client.get('/api/product-content', headers=hb).json()['products'] == []
        assert client.post('/api/product-content/hooks', headers=hb, json={
            'product_id': pid}).status_code == 404
        hooks = client.post('/api/product-content/hooks', headers=ha, json={
            'product_id': pid})
        assert hooks.status_code == 200, hooks.text
        assert hooks.json()['model'] == ''
        saved = client.post('/api/product-content/packages', headers=ha, json={
            'product_id': pid, 'angle': 'A', 'hook': 'Hook A?',
            'package': {'script_scenes': [], 'caption': 'A', 'cta': 'Klik',
                        'hashtags': [], 'disclosure': 'Disclosure'},
            'source': 'ai', 'provider': 'openai-compatible',
            'model': 'fake-model'})
        assert saved.status_code == 200, saved.text
        assert saved.json()['model'] == ''
        package_id = saved.json()['id']
        assert client.put(
            f'/api/product-content/packages/{package_id}', headers=hb,
            json={'status': 'posted'}).status_code == 404
        assert client.post('/api/product-content/validation-events', headers=hb,
            json={'event_type': 'posted', 'package_id': package_id,
                  'consent': True}).status_code == 404
    """, public=True)


def test_package_ready_posted_gate_blocks_critical_and_empty_disclosure():
    _run_script("""
        from fastapi.testclient import TestClient
        from app.main import app

        client = TestClient(app, base_url="http://127.0.0.1")
        product = client.post('/api/product-content/products', json={
            'name': 'Serum malam', 'facts': 'botol kaca, dipakai malam',
            'platform': 'TikTok'}).json()
        pid = product['id']
        bad_package = {
            'script_scenes': [], 'caption': 'Kulitku langsung cerah!',
            'cta': 'Klik', 'hashtags': [], 'disclosure': '',
        }
        # Claim-check: hook ikut diperiksa, bentuk respons tetap.
        checked = client.post('/api/product-content/claim-check', json={
            'product_id': pid, 'package': bad_package,
            'hook': 'Cuma lima puluh ribu aja'}).json()
        assert set(checked) == {'method', 'is_ai', 'label', 'findings',
                                'critical_count', 'warning_count', 'ok'}
        assert checked['critical_count'] >= 3, checked
        sections = {item['section'] for item in checked['findings']}
        assert 'hook' in sections and 'disclosure' in sections
        # Hook yang menempel di package juga diperiksa.
        checked2 = client.post('/api/product-content/claim-check', json={
            'product_id': pid,
            'package': {**bad_package, 'disclosure': 'Disclosure',
                        'caption': 'Serum malam.',
                        'hook': 'Banyak yang bilang bagus'}}).json()
        assert any(item['section'] == 'hook'
                   and item['kind'] == 'testimonial'
                   for item in checked2['findings']), checked2

        # Draft selalu boleh, walau kritis + disclosure kosong.
        draft = client.post('/api/product-content/packages', json={
            'product_id': pid, 'hook': 'Cuma lima puluh ribu aja',
            'package': bad_package, 'status': 'draft'})
        assert draft.status_code == 200, draft.text
        draft = draft.json()
        assert draft['status'] == 'draft'
        assert draft['claim_report']['critical_count'] >= 3

        # Siap/posting ditolak 422 bahasa awam, di save maupun update.
        for status in ('ready', 'posted'):
            rejected = client.post('/api/product-content/packages', json={
                'product_id': pid, 'hook': 'Cuma lima puluh ribu aja',
                'package': bad_package, 'status': status})
            assert rejected.status_code == 422, rejected.text
            assert 'siap/posting' in rejected.json()['detail']
            assert 'disclosure' in rejected.json()['detail']
            rejected = client.put(
                f"/api/product-content/packages/{draft['id']}",
                json={'status': status})
            assert rejected.status_code == 422, rejected.text
        # English juga bahasa awam.
        rejected = client.put(
            f"/api/product-content/packages/{draft['id']}",
            json={'status': 'ready', 'language': 'English'})
        assert rejected.status_code == 422
        assert 'ready/posted' in rejected.json()['detail']
        # Draft yang ditolak naik status tetap draft.
        home = client.get('/api/product-content').json()
        assert home['packages'][0]['status'] == 'draft'

        # Disclosure kosong saja (tanpa klaim lain) tetap menahan.
        no_disclosure = {**bad_package, 'caption': 'Serum malam.'}
        rejected = client.post('/api/product-content/packages', json={
            'product_id': pid, 'hook': 'Serum malam?',
            'package': no_disclosure, 'status': 'ready'})
        assert rejected.status_code == 422, rejected.text
        assert 'disclosure' in rejected.json()['detail']

        # Setelah diperbaiki, ready lalu posted lolos.
        good_package = {
            'script_scenes': [], 'caption': 'Serum untuk malam hari.',
            'cta': 'Cek tautannya', 'hashtags': [],
            'disclosure': 'Disclosure: tautan affiliate.',
        }
        ready = client.put(
            f"/api/product-content/packages/{draft['id']}", json={
                'hook': 'Serum malam?', 'package': good_package,
                'status': 'ready'})
        assert ready.status_code == 200, ready.text
        assert ready.json()['status'] == 'ready'
        assert ready.json()['claim_report']['critical_count'] == 0
        posted = client.put(
            f"/api/product-content/packages/{draft['id']}",
            json={'status': 'posted'})
        assert posted.status_code == 200, posted.text
        assert posted.json()['status'] == 'posted'
        assert posted.json()['posted_at']
        # Menyunting paket posted jadi bermasalah juga tertahan.
        rejected = client.put(
            f"/api/product-content/packages/{draft['id']}",
            json={'package': bad_package})
        assert rejected.status_code == 422, rejected.text
    """)

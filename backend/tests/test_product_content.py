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

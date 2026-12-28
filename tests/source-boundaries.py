"""Fail CI if retired application modules are accidentally restored."""
from pathlib import Path
root = Path(__file__).resolve().parents[1]
for path in ('resources/views/marketplace','app/Payments','app/Http/Controllers/MarketplaceController.php','app/Http/Controllers/CartController.php','app/Support/LegacyMarketplace.php','config/payments.php'):
    assert not (root / path).exists(), f'Unexpected inactive module: {path}'
for path in (root/'app').rglob('*.php'):
    text=path.read_text()
    assert not any(value in text for value in ('LegacyMarketplace', 'MarketplaceController','SAMITH_LEGACY_MARKETPLACE_TEST_MODE','FrontendPageAvailability')), str(path)
assert 'SAMITH_AI_V2_ENABLED=false' in (root/'.env.example').read_text()
for shared, native in (
    ('public/assets/scan-pdf.js', 'apps/desktop/runtime/renderer/scan-pdf.js'),
    ('resources/js/scan-worker.js', 'apps/desktop/runtime/renderer/scan-worker.js'),
    ('public/assets/knowledge-library.js', 'apps/desktop/runtime/renderer/knowledge-library.js'),
):
    assert (root / shared).read_bytes() == (root / native).read_bytes(), f'Shared source mismatch: {shared}'
print('AI-only source boundary and scan asset parity passed')

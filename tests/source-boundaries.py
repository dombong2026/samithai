"""Fail CI if retired application modules are accidentally restored."""
from pathlib import Path
root = Path(__file__).resolve().parents[1]
for path in ('resources/views/marketplace','app/Payments','app/Http/Controllers/MarketplaceController.php','app/Http/Controllers/CartController.php','app/Support/LegacyMarketplace.php','config/payments.php'):
    assert not (root / path).exists(), f'Unexpected inactive module: {path}'
for path in (root/'app').rglob('*.php'):
    text=path.read_text()
    assert not any(value in text for value in ('LegacyMarketplace', 'MarketplaceController','SAMITH_LEGACY_MARKETPLACE_TEST_MODE','FrontendPageAvailability')), str(path)
assert 'SAMITH_AI_V2_ENABLED=false' in (root/'.env.example').read_text()
print('AI-only source boundary passed')

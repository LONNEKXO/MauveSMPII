from pathlib import Path
import re, hashlib
for p in Path('.').glob('*.html'):
    def replace(m):
        asset=Path(m[2]); return m[1]+m[2]+'?v='+hashlib.sha256(asset.read_bytes()).hexdigest()[:12]+'"' if asset.is_file() else m[0]
    p.write_text(re.sub(r'((?:src|href)=")([\w.-]+\.(?:js|css))(?:\?[^\"]*)?"',replace,p.read_text()))

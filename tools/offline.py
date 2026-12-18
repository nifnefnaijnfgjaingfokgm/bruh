"""Build the legacy file list and the offline study release from the repo root."""
import argparse
import hashlib
import json
import os
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true')
args = parser.parse_args()


def output(name, content):
    if args.check:
        if Path(name).read_text(encoding='utf-8') != content:
            raise SystemExit(f'{name} is stale. Run python3 -I tools/offline.py')
    else:
        Path(name).write_text(content, encoding='utf-8', newline='\n')


skip_dirs = {'.git', 'tools', '.claude', 'tests', '.github', 'p', 'node_modules', '__pycache__'}
files = ['./']
for root, dirs, names in os.walk('.'):
    dirs[:] = [d for d in dirs if d not in skip_dirs]
    for n in names:
        p = os.path.relpath(os.path.join(root, n), '.').replace(os.sep, '/')
        if p.endswith(('.zip', '.py', '.txt', 'README.md', '.gitignore', 'offline.json', 'offline-v2.json',
                       'sitemap.xml', 'googled4e169fa7c16afa6.html', '.sprint-lock')) and not p.startswith('guide/'):
            continue
        files.append(p)

# Older tabs still call Cache.addAll with this URL list.
output('offline.json', json.dumps(sorted(files), indent=0))
assets = []
for path in sorted(files):
    data = Path('index.html' if path == './' else path).read_bytes()
    assets.append(dict(path=path, bytes=len(data), sha256=hashlib.sha256(data).hexdigest()))
version = hashlib.sha256(json.dumps(assets, separators=(',', ':')).encode()).hexdigest()
manifest = dict(format=2, version=version, assets=assets)
output('offline-v2.json', json.dumps(manifest, indent=1) + '\n')
print(len(files), 'files, version', version[:12], 'bytes', sum(x['bytes'] for x in assets))

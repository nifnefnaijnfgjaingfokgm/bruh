"""Rebuild the downloadable study pack, or verify its contents with --check."""
from hashlib import sha256
from pathlib import Path
import argparse
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
out = root / 'organic-chemistry-study-pack.zip'
guide = root / 'guide'
prefix = 'organic-chemistry-study-guide/'
files = {prefix + p.relative_to(guide).as_posix(): p.read_bytes()
         for p in sorted(guide.rglob('*')) if p.suffix in {'.md', '.tsv', '.json'}}
digest = sha256(b''.join(k.encode() + b'\0' + sha256(v).digest() for k,v in files.items())).hexdigest()
parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true')
parser.add_argument('--date', help='YYYY-MM-DD of publication, required for builds')
args = parser.parse_args()
if not args.check:
    if not args.date:
        parser.error('supply the publication date with --date YYYY-MM-DD')
    from datetime import date
    day = date.fromisoformat(args.date)
    files[prefix + 'EDITION.txt'] = f'Isomentor study guide\nEdition {day}\nGuide SHA-256 {digest}\n'.encode()
    with ZipFile(out, 'w') as z:
        for path, content in files.items():
            z.writestr(ZipInfo(path, (day.year, day.month, day.day, 0, 0, 0)), content, compress_type=ZIP_DEFLATED)
with ZipFile(out) as z:
    expected = set(files) | {prefix + 'EDITION.txt'}
    if set(z.namelist()) != expected or len(z.namelist()) != len(expected):
        raise SystemExit('Study pack file list does not match guide/')
    for path, content in files.items():
        if z.read(path) != content:
            raise SystemExit('Stale pack file ' + path)
    if digest not in z.read(prefix + 'EDITION.txt').decode():
        raise SystemExit('Stale edition marker')
print('Study pack verified', digest[:12])

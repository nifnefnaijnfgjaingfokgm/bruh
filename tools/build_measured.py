"""Build the eight licensed Empa EI peak lists. The inputs are unmodified
MassBank 2026.11 records. See tools/massbank/README.md for attribution.
"""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'data/measured.json'
PREFIX = 'MSBNK-Empa_Air_Pollution-EAP__'
RECORDS = {
    'CH3CL': '397adeedeb22a06f36a74dad0e5487d19d8de2cf',
    'CH3BR': '0f3bdcf5aeedd815cdda93693b2338457b8d9d80',
    'CH2CL2': '03359be9d5e026486c00e6476a901c13a759d183',
    'CH2BR2': 'e6bc87820969f701d4623f2e5582acab7baf27ef',
    'CHLOROETHANE': 'ae5bc07046283f3a17c71c45095865c1083f50a7',
    'BROMOETHANE': '6e0312b583b76ae92b7108a6512c4fd631b78adf',
    'CHLOROBENZENE': '1eac959f3eae70e7b39b35ebac7fd3092f189a1c',
    '1_1_DICHLOROETHENE': '3fbd10a3d5d4660f9c9655cf0e4584f57e2bcf05',
}


def extract(key, digest):
    code = PREFIX + key
    raw = (ROOT / 'tools/massbank' / (code + '.txt')).read_bytes()
    if hashlib.sha1(b'blob %d\0' % len(raw) + raw).hexdigest() != digest:
        raise ValueError('Source record differs from MassBank release: ' + code)
    lines = raw.decode().splitlines()

    def field(tag, required=True):
        prefix = tag + ' '
        for line in lines:
            if line.startswith(prefix):
                return line[len(prefix):].strip()
        if required:
            raise ValueError('No ' + tag + ' in ' + code)

    if field('ACCESSION:') != code or field('LICENSE:') != 'CC BY':
        raise ValueError('Check accession and license for ' + code)
    common = {key: field(tag) for key, tag in {
        'authors': 'AUTHORS:', 'rights': 'COPYRIGHT:', 'license': 'LICENSE:',
        'instrument': 'AC$INSTRUMENT:', 'method': 'AC$INSTRUMENT_TYPE:',
        'energy': 'AC$MASS_SPECTROMETRY: IONIZATION_ENERGY',
        'mode': 'AC$MASS_SPECTROMETRY: ION_MODE',
        'range': 'AC$MASS_SPECTROMETRY: MASS_RANGE_M/Z',
        'resolution': 'AC$MASS_SPECTROMETRY: RESOLUTION',
        'scan': 'AC$MASS_SPECTROMETRY: SCANNING_SETTING',
        'source': 'AC$MASS_SPECTROMETRY: SOURCE_TEMPERATURE',
        'carrier': 'AC$CHROMATOGRAPHY: CARRIER_GAS',
        'column': 'AC$CHROMATOGRAPHY: COLUMN_NAME',
        'temperature': 'AC$CHROMATOGRAPHY: COLUMN_TEMPERATURE'
    }.items()}
    start = lines.index('PK$PEAK: m/z int. rel.int.') + 1
    peaks = []
    for row in lines[start:lines.index('//', start)]:
        mz, intensity, _ = map(float, row.split())
        if not all(math.isfinite(n) and n > 0 for n in (mz, intensity)):
            raise ValueError('Missing m/z or intensity in ' + code)
        peaks.append([mz, intensity])
    if int(field('PK$NUM_PEAK:')) != len(peaks) or peaks != sorted(peaks):
        raise ValueError('Check peak list for ' + code)
    name = field('CH$NAME:')
    sample = dict(id=re.sub('[^a-z0-9]+', '-', name.lower()), code=code,
                  name=name[0].upper()+name[1:], formula=field('CH$FORMULA:'),
                  cas=field('CH$LINK: CAS'), date=field('DATE:'),
                  sample=field('SP$LINK:', False), index=field('AC$CHROMATOGRAPHY: KOVATS_RTI'),
                  splash=field('PK$SPLASH:'), peaks=peaks)
    return common, sample


def build():
    records = [extract(k, digest) for k, digest in RECORDS.items()]
    common = records[0][0]
    if any(meta != common for meta, _ in records):
        raise ValueError('The records need separate source or instrument details')
    return dict(release='2026.11', **common, samples=[row for _, row in records])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    data = build()
    text = json.dumps(data, ensure_ascii=False, indent=1) + '\n'
    if parser.parse_args().check:
        if OUT.read_text(encoding='utf-8') != text:
            raise SystemExit('Stale measured spectra. Run python3 -I tools/build_measured.py')
    else:
        OUT.write_text(text, encoding='utf-8', newline='\n')
    print(len(data['samples']), 'measured spectra,', sum(len(x['peaks']) for x in data['samples']), 'peaks,', data['license'])

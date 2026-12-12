#!/usr/bin/env python3
"""data/benefits.json 을 index.html 의 폴백 자리에 넣는다.

평소에는 원격 benefits.json 을 먼저 읽고, 네트워크가 없을 때만 이 폴백을 쓴다.
복지 데이터를 고칠 때는 data/benefits.json 만 고치고 이 스크립트를 다시 돌리면 된다.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
DATA = json.loads((ROOT / 'data' / 'benefits.json').read_text(encoding='utf-8'))
PAGE = ROOT / 'index.html'
html = PAGE.read_text(encoding='utf-8')
compact = json.dumps(DATA, ensure_ascii=False, separators=(',', ':'))
new, n = re.subn(r'var FALLBACK_DATA = .*?;\nvar REMOTE_DATA_URL',
                 'var FALLBACK_DATA = ' + compact + ';\nvar REMOTE_DATA_URL', html, count=1, flags=re.S)
if n != 1:
    raise SystemExit('fallback marker not found')
PAGE.write_text(new, encoding='utf-8')
print('items', len(DATA['items']), 'baseDate', DATA.get('baseDate'), 'page', PAGE.stat().st_size, 'bytes')

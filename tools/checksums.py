#!/usr/bin/env python3
"""Checksums (SHA-256 + MD5) and sizes of downloadable files — shown on the project page so visitors can verify a download.

  python tools/checksums.py                  fill / refresh "sha256", "md5", "size" of every "type": "download" link
                                             in data/*.json that points to a file in the repo (e.g. Instalatory/...)
  python tools/checksums.py --remote         ...and also of external download links (downloads them, e.g. GitHub releases)
  python tools/checksums.py --check          only check — exit code 1 if something is missing or outdated (nothing is written)
  python tools/checksums.py FILE [FILE...]   just print the sums of any files (e.g. before you upload a new build)

Run it every time you replace an installer (tools/validate-data.py also reports outdated sums)."""
import hashlib, json, pathlib, sys, urllib.request

root = pathlib.Path(__file__).resolve().parent.parent
FIELDS = ('sha256', 'md5', 'size')


def sums_of_stream(read):
    sha, md5, size = hashlib.sha256(), hashlib.md5(), 0
    while chunk := read(1 << 20):
        sha.update(chunk); md5.update(chunk); size += len(chunk)
    return {'sha256': sha.hexdigest(), 'md5': md5.hexdigest(), 'size': size}


def sums_of_file(path):
    with open(path, 'rb') as f:
        return sums_of_stream(f.read)


def sums_of_url(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'maipa-portfolio-checksums'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return sums_of_stream(r.read)


def human(n):
    for unit in ('B', 'KB', 'MB', 'GB'):
        if n < 1024 or unit == 'GB': return f'{n:.0f} {unit}' if unit == 'B' else f'{n:.1f} {unit}'
        n /= 1024


def download_links(node):
    """yields every link object with "type": "download" (anywhere in a data file)"""
    if isinstance(node, dict):
        if node.get('type') == 'download' and isinstance(node.get('url'), str): yield node
        for v in node.values(): yield from download_links(v)
    elif isinstance(node, list):
        for v in node: yield from download_links(v)


def with_sums(link, sums):
    """the same link with sha256 / md5 / size placed right after "url" (keeps the JSON readable)"""
    out = {}
    for k, v in link.items():
        if k in FIELDS: continue
        out[k] = v
        if k == 'url': out.update(sums)
    return out


def replace_link(node, old, new):
    if isinstance(node, dict):
        for k, v in node.items():
            if v is old: node[k] = new; return True
            if replace_link(v, old, new): return True
    elif isinstance(node, list):
        for i, v in enumerate(node):
            if v is old: node[i] = new; return True
            if replace_link(v, old, new): return True
    return False


def main(args):
    files = [a for a in args if not a.startswith('--')]
    if files:  # plain mode: print the sums of the given files
        for f in files:
            s = sums_of_file(f)
            print(f'{f}  ({human(s["size"])})\n  SHA-256  {s["sha256"]}\n  MD5      {s["md5"]}')
        return 0
    check, remote = '--check' in args, '--remote' in args
    problems = changed = 0
    for path in sorted((root / 'data').glob('*.json')):
        data = json.loads(path.read_text(encoding='utf-8'))
        dirty = False
        for link in list(download_links(data)):
            url = link['url']
            external = url.startswith(('http://', 'https://', '//'))
            if external and not remote:
                if not link.get('sha256'): print(f'skip     {url}  (external — use --remote to download and hash it)')
                continue
            try:
                if external:
                    print(f'download {url} …', flush=True)
                    sums = sums_of_url(url)
                else:
                    file = root / url
                    if not file.is_file():
                        print(f'MISSING  {url}  ({path.name})'); problems += 1; continue
                    sums = sums_of_file(file)
            except Exception as e:  # noqa: BLE001 — network errors etc.
                print(f'ERROR    {url}: {e}'); problems += 1; continue
            current = {k: link.get(k) for k in FIELDS}
            if current == sums:
                print(f'ok       {url}  ({human(sums["size"])})'); continue
            if check:
                print(f'OUTDATED {url}  ({path.name}) — run: python tools/checksums.py' if link.get('sha256') else f'NO SUMS  {url}  ({path.name}) — run: python tools/checksums.py')
                problems += 1; continue
            replace_link(data, link, with_sums(link, sums)); dirty = True; changed += 1
            print(f'updated  {url}  ({human(sums["size"])})\n  SHA-256  {sums["sha256"]}\n  MD5      {sums["md5"]}')
        if dirty:
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
            print(f'→ saved data/{path.name}')
    if check: print('OK — all checksums are up to date' if not problems else f'\n{problems} problem(s)')
    elif not changed and not problems: print('nothing to update')
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

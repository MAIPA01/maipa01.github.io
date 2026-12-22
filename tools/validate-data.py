#!/usr/bin/env python3
"""Checks data/*.json against schemas/*.schema.json and cross-references (ids, files, easter eggs).
   pip install jsonschema referencing      then:   python tools/validate-data.py"""
import json, pathlib, sys
from jsonschema import Draft7Validator
from referencing import Registry, Resource
sys.dont_write_bytecode = True  # no __pycache__ in tools/
import checksums  # tools/checksums.py

root = pathlib.Path(__file__).resolve().parent.parent
read = lambda p: json.loads(p.read_text(encoding='utf-8'))
schemas = {p.name: read(p) for p in (root / 'schemas').glob('*.json')}
registry = Registry().with_resources([(name, Resource.from_contents(s)) for name, s in schemas.items()])
files = {f: f for f in ('projects', 'teams', 'people', 'characters', 'socials', 'profile', 'game', 'timeline')} | {'i18n/languages': 'languages'}
errors, data = 0, {}

def err(msg):
    global errors
    errors += 1
    print(msg)

def missing(path, where):
    if path and not (root / path).exists(): err(f'{where} → missing file {path}')

for f, s in files.items():
    data[f] = d = read(root / 'data' / f'{f}.json')
    for e in sorted(Draft7Validator(schemas[f'{s}.schema.json'], registry=registry).iter_errors(d), key=lambda e: list(e.path)):
        err(f'data/{f}.json  {"/".join(map(str, e.path))}:  {e.message[:160]}')

# teams, people, projects
people = {p['id'] for p in data['people']['people']}
teams = {t['id']: t for t in data['teams']['teams']}
projects = {p['id'] for p in data['projects']['projects']}
for t in teams.values():
    for img in (t.get('logo'), t.get('banner'), *(h.get('logo') for h in t.get('history', []))): missing(img, f'teams: {t["id"]}')
    for m in t.get('members', []):
        if m not in people: err(f'teams: {t["id"]} → unknown person "{m}"')
for p in data['projects']['projects']:
    if tm := p.get('team'):
        if tm['id'] not in teams: err(f'projects: {p["id"]} → unknown team "{tm["id"]}"')
        missing(tm.get('logo'), f'projects: {p["id"]} (team logo)')
        for m in tm.get('members', []):
            if m['person'] not in people: err(f'projects: {p["id"]} → unknown person "{m["person"]}"')
    for r in p.get('related', []):
        if r not in projects: err(f'projects: {p["id"]} → unknown related project "{r}"')
    gallery = p.get('gallery', [])
    for img in [p.get('icon'), p.get('banner')] + [g.get('src') for g in gallery] + [v['src'] for g in gallery for v in g.get('variants', [])]:
        missing(img, f'projects: {p["id"]}')
    # downloads in the repo: the file must exist and its checksums (tools/checksums.py) must be up to date
    for l in p.get('links', []):
        if l.get('type') != 'download' or l['url'].startswith(('http://', 'https://', '//')): continue
        if not (root / l['url']).is_file(): err(f'projects: {p["id"]} → missing download {l["url"]}'); continue
        if not l.get('sha256'): print(f'warn: projects: {p["id"]} → {l["url"]} has no checksums (python tools/checksums.py)'); continue
        if checksums.sums_of_file(root / l['url']) != {k: l.get(k) for k in checksums.FIELDS}:
            err(f'projects: {p["id"]} → checksums of {l["url"]} are outdated (python tools/checksums.py)')
for e in data['timeline'].get('education', []):
    if (th := e.get('thesis') or {}).get('project') and th['project'] not in projects:
        err(f'timeline: thesis → unknown project "{th["project"]}" in projects.json')

# play mode: characters, easter eggs, car parts
game, car = data['game'], data['game'].get('car', {})
cards = {c.get('id') for c in data['characters']['characters']}
eggs = {e['id'] for e in game.get('easterEggs', [])}
chars = game.get('characters', [])
def unlock(it, where):
    if it.get('unlock') and it['unlock'] not in eggs: err(f'{where} → unknown easter egg "{it["unlock"]}"')
for c in chars:
    missing(c.get('sprite'), f'game: character {c["id"]}')
    unlock(c, f'game: character {c["id"]}')
    if c.get('character') and c['character'] not in cards: err(f'game: character {c["id"]} → unknown card "{c["character"]}" in characters.json')
if game.get('defaultCharacter') and game['defaultCharacter'] not in {c['id'] for c in chars}:
    err(f'game: defaultCharacter "{game["defaultCharacter"]}" is not in "characters"')
for e in game.get('easterEggs', []):
    if not e.get('at') and not e.get('buy'): print(f'warn: game: easter egg {e["id"]} has no "at" / "buy" yet (not counted, cannot be found)')
    if e.get('buy') and e['buy'] not in {it['id'] for k in ('bodies', 'wheels', 'upgrades') for it in car.get(k, [])}:
        err(f'game: easter egg {e["id"]} → "buy": unknown car part "{e["buy"]}"')
    if e.get('buy') and e.get('at'): err(f'game: easter egg {e["id"]} → use "at" or "buy", not both')
    if e.get('pageId') and e.get('page') not in ('project', 'team'): err(f'game: easter egg {e["id"]} → "pageId" needs "page": "project" or "team"')
    known = projects if e.get('page') == 'project' else teams
    if e.get('pageId') and e.get('page') in ('project', 'team') and e['pageId'] not in known: err(f'game: easter egg {e["id"]} → unknown {e["page"]} "{e["pageId"]}"')
missing(game.get('collectible', {}).get('sprite'), 'game: collectible')
missing(car.get('bonus', {}).get('sprite'), 'game: car.bonus')
total = 0
for kind, key in (('bodies', 'sprite'), ('wheels', 'sprite'), ('upgrades', 'icon'), ('obstacles', 'sprite')):
    for it in car.get(kind, []):
        missing(it.get(key), f'game: car.{kind} {it["id"]}')
        unlock(it, f'game: car.{kind} {it["id"]}')
        total += 0 if it.get('unlock') else it.get('price', 0)
print(f'info: everything in the garage costs {total} coins together (fixed prices)')
print('OK — no problems found' if not errors else f'\n{errors} problem(s)')
sys.exit(1 if errors else 0)

# The four coast Wang tile sets from ART-REQUESTS.md, chained to the existing ocean/snow/ash/rock/sand
# base tiles (ids in ../tilesets.json). Writes ../tiles/<name>.png and .json, and adds them to tilesets.json.
# Run from art-src/requests: python3 tiles.py queue, then python3 tiles.py fetch.
import sys, os, re, json, time, urllib.request, ssl
sys.path.insert(0, '..')
from pl import call, ctx
TS = json.load(open('../tilesets.json'))
OCEAN = TS['ocean_rock']['lower']; ROCK = TS['ocean_rock']['upper']
SNOW = TS['rock_snow']['upper']; ASH = TS['rock_ash']['upper']
SETS = {
 'ocean_snow': dict(lower_description='deep blue ocean water with gentle waves', upper_description='soft white snow ground with blue shadows',
                    lower_base_tile_id=OCEAN, upper_base_tile_id=SNOW, transition_size=0.5, transition_description='icy shore of snow-covered rock with ice floes'),
 'ocean_ash': dict(lower_description='deep blue ocean water with gentle waves', upper_description='dark volcanic ash ground',
                   lower_base_tile_id=OCEAN, upper_base_tile_id=ASH, transition_size=0.5, transition_description='black basalt shore with steam and foam'),
 'ocean_cliff': dict(lower_description='deep blue ocean water with gentle waves', upper_description='grey rocky highland ground with pebbles',
                     lower_base_tile_id=OCEAN, upper_base_tile_id=ROCK, transition_size=1.0, transition_description='tall grey sea cliff face with white foam at its foot'),
 'ocean_reef': dict(lower_description='deep blue ocean water with gentle waves', upper_description='shallow turquoise water over a pale sandbar with small coral reef patches',
                    lower_base_tile_id=OCEAN, transition_size=0.0, raggedness=0.5),
}
J = 'tiles_jobs.json'; jobs = json.load(open(J)) if os.path.exists(J) else {}
def text(r): return ' '.join(c.get('text', '') for c in r.get('result', r).get('content', []))
if __name__ == '__main__':
    if sys.argv[1] == 'queue':
        for k, a in SETS.items():
            if k in jobs: continue
            t = text(call('create_topdown_tileset', dict(a, mode='pro', tile_size=16, view='high top-down')))
            m = re.search(r'[0-9a-f]{8}-[0-9a-f-]{27}', t)
            if not m: print(k, t[:300]); continue
            jobs[k] = m.group(0); json.dump(jobs, open(J, 'w'), indent=1); print('queued', k, jobs[k])
    else:
        for k, tid in jobs.items():
            if os.path.exists(f'../tiles/{k}.json'): continue
            t = text(call('get_topdown_tileset', dict(tileset_id=tid)))
            urls = re.findall(r'https://\S+?\.(?:png|json)', t)
            print(k, 'urls', urls[:4]) if urls else print(k, t[:400])

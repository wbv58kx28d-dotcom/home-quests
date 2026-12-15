# Reads ../world.js (the Map editor's file): places, roads, props, monster spots and quest markers.
import json
def load_world(path='../world.js'):
    s = open(path).read()
    return json.loads(s[s.index('\nconst WORLD=') + 13:].strip().rstrip(';'))

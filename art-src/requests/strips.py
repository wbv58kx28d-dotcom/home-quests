# Hatch and peek strips (art-src/pets/README.md step 3): each frame is an image edit of the stage 0 sprite,
# the last one is the stage 1 sprite placed as it would look out. Run from art-src/requests.
import sys, io, base64, time
from PIL import Image
from petstages import queue, call
K = ' Keep everything else exactly the same: same nest, log or basket, same colours, same outline and shading, same position on the canvas, transparent background.'
STRIPS = {
 'dragon_hatch': ('dragon_0', ['The same egg tilted a little to the left, wobbling.', 'The same egg tilted a little to the right, wobbling.',
                               'The same egg with a zigzag crack across its middle and a few chips of shell.', 'The top of the egg shell lifting off, a little orange baby dragon snout and teal horn tips showing in the gap.',
                               'The egg broken open: a cute baby orange dragon with big teal eyes looks out of the bottom half of the shell, the top half of the shell beside the nest.']),
 'wolf_peek': ('wolf_0', ['The pup has edged a little further out of the log, front legs showing.', 'The pup half out of the log, one paw stepping onto the ground.',
                          'The pup has stepped fully out in front of the log and sits looking up, the empty log behind.']),
 'cat_peek': ('cat_0', ['The kitten has popped its whole head over the rim of the basket, paws on the rim.', 'The kitten climbing over the rim of the basket, front half out.',
                        'The kitten sitting on the ground beside the basket, looking up.']),
}
if __name__ == '__main__':
    for name, (src, frames) in STRIPS.items():
        base = Image.open(f'../pets/{src}.png').convert('RGBA')
        jobs = [queue(base, d + K, 7) for d in frames]; out = [base]
        for jid in jobs:
            while True:
                r = call('get_image', dict(job_id=jid))['result']['content']; img = [c for c in r if c['type'] == 'image']
                if img: out.append(Image.open(io.BytesIO(base64.b64decode(img[0]['data']))).convert('RGBA')); break
                time.sleep(10)
        strip = Image.new('RGBA', (80 * len(out), 80))
        for i, im in enumerate(out): strip.paste(im, (80 * i, 0))
        strip.save(f'../pets/{name}.png'); print('wrote', name, len(out))

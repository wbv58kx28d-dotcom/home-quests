# Step 10 (2026-12-18): 6-frame trick strips for the Grown (stage 3) pets, PixMiniMax from the stage sprite with the still
# as first and last frame. Run from art-src: python3 pets/tricks.py queue|fetch [seeds]. Raw frames: pets/tricks_raw/<key>/NN.png.
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import idle
idle.J = 'pets/tricks_jobs.json'; idle.jobs = json.load(open(idle.J)) if os.path.exists(idle.J) else {}
TRICK = {'hop': 'does two small happy jumps on the spot, landing back in the starting pose',
         'spin': 'turns once all the way round on the spot, ending back in the starting pose',
         'bow': 'takes a bow: front legs stretch down, head low, back end up, then rises back to the starting pose',
         'roll': 'rolls over onto its back with paws in the air and back up again to the starting pose',
         'dance': 'stands up on its back legs and sways side to side happily, then drops back to the starting pose',
         'flip': 'does a full backflip in the air and lands on its feet in the starting pose'}
idle.RAW = 'pets/tricks_raw'
if __name__ == '__main__':
    seeds = [int(s) for s in sys.argv[2:]] or [1]
    for k in ('dragon', 'wolf', 'cat'):
        for t, d in TRICK.items():
            for seed in seeds:
                key = f'{k}_3_{t}_s{seed}'
                if sys.argv[1] == 'queue':
                    f = f'pets/{k}_3.png'
                    idle.go(key, dict(first_frame_base64=idle.b64(f), last_frame_base64=idle.b64(f), frame_count=8, seed=seed, no_background=True,
                            description=d + '; stays inside the frame', subject_description=idle.SUBJ[k],
                            initial_pose='standing still in three-quarter view facing right', direction='east', view='side'))
                else:
                    print(key, 'ok' if idle.fetch(key) else 'waiting')

# Chosen seed per trick. PixMiniMax only makes multiples of 4 frames, so the strips are 8 frames (640x80):
# raw frames 0-6 and the closing still (raw 8), so the first and last frame match the stage sprite.
PICK = {'dragon': {'hop': 2, 'spin': 2, 'bow': 2, 'roll': 1, 'dance': 1, 'flip': 2},
        'wolf': {'hop': 1, 'spin': 2, 'bow': 1, 'roll': 1, 'dance': 1, 'flip': 1},
        'cat': {'hop': 1, 'spin': 2, 'bow': 1, 'roll': 1, 'dance': 1, 'flip': 1}}
def strips():
    from PIL import Image
    for k, d in PICK.items():
        for t, s in d.items():
            st = Image.new('RGBA', (640, 80))
            for j, f in enumerate([0, 1, 2, 3, 4, 5, 6, 8]):
                st.paste(Image.open(f'pets/tricks_raw/{k}_3_{t}_s{s}/{f:02d}.png').convert('RGBA'), (80 * j, 0))
            st.save(f'pets/{k}_3_{t}.png'); print('strip', k, t)
if __name__ == '__main__' and sys.argv[1] == 'strips': strips()

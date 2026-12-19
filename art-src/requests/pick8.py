# Pass 8 picks: copy the chosen takes (cand/p8/<key>/NN.png) to their paths. Run from art-src/requests: python3 pick8.py
import sys, os
from PIL import Image
sys.path.insert(0, '.')
from pickhome import piece
from pass8 import BOOK, QT, RW, HOME, EDITS
PICK = {  # key: index
 'kind': 0, 'wise': 0, 'brave': 0, 'strong': 3, 'explorer': 0, 'cook': 0, 'bard': 0, 'clever': 0, 'busy': 0, 'storybook': 4,
 'qt-daily': 2, 'qt-fest': 2, 'qt-rep': 0, 'qt-chain': 0, 'qt-path': 9, 'qt-offer': 0, 'qt-battle': 0,
 'rw_star': 0, 'rw_xp': 0, 'rw_ap': 2, 'rw_gold': 2, 'rw_gear': 0, 'rw_abil': 9, 'rw_pet': 0,
 'lesson_medals_1': 1, 'path_banner_knight': 10, 'music_stand': 6, 'routine_chart': 0, 'reading_lamp': 0, 'newchapter': 0, 'book-frame': 0,
}
EPICK = {'lesson_medals_2': 1, 'lesson_medals_3': 1, 'path_banner_ranger': 1, 'path_banner_mage': 1}  # seed of the chosen edit
def out(k):
    if k == 'storybook': return '../../art/kid/storybook.png', (64, 64), 'wall'
    if k == 'newchapter': return '../../art/kid/newchapter.png', (64, 24), 'wall'
    if k in BOOK: return f'../../art/book/{k}.png', (64, 64), 'wall'
    if k in QT: return f'../../art/kid/{k}.png', (64, 64), 'wall'
    if k in RW: return f'../../art/icons/{k}.png', (32, 32), 'wall'
    if k in HOME: w, h, kind, _ = HOME[k]; return f'../../art/home/{k}.png', (w, h), 'wall' if kind == 'wall' else 'floor'
    if k in EDITS: w, h, kind, _ = HOME[EDITS[k][0]]; return f'../../art/home/{k}.png', (w, h), 'wall'
if __name__ == '__main__':
    os.makedirs('../../art/book', exist_ok=True)
    only = sys.argv[1:]
    for k, i in list(PICK.items()) + [(k, None) for k in EPICK]:
        if only and k not in only: continue
        if k == 'book-frame':  # 9-slice print border, drawn at 256 and doubled to 512 (48 px corners)
            Image.open('cand/p8/book-frame/00.png').convert('RGBA').resize((512, 512), Image.NEAREST).save('../../art/print/book-frame.png'); print('wrote book-frame'); continue
        src = f'cand/p8/{k}_e{EPICK[k]}/00.png' if k in EPICK else f'cand/p8/{k}/{i:02d}.png'
        if not os.path.exists(src): print('missing', src); continue
        p, size, kind = out(k)
        piece(src, kind, size).save(p); print('wrote', p)

import numpy as np, json, colorsys, os
from PIL import Image
from scipy import ndimage
B=['human_heroic','orc_heroic','elf_heroic','human_chibi','orc_chibi','elf_chibi']
HEADH={'human_heroic':16,'orc_heroic':18,'elf_heroic':17,'human_chibi':27,'orc_chibi':26,'elf_chibi':26}
PICK=json.load(open('pick.json'))
PARTS=['hair_short','hair_long','hair_spiky','hair_pony','hair_bun','hair_curly','hair_mohawk','hair_braids','face_stubble','face_beard','face_mustache','hat_band','hat_helm','hat_hood','hat_wizard','hat_crown','hair_pigtails','hair_bob','hair_spacebuns','hair_sidepony','hair_wavy','hair_puffs','hair_curls','hair_halfup','hair_fishtail','face_freckles','face_cheeks','face_glasses','face_stars','hat_bow','hat_flowers','hat_tiara','hat_pirate','hat_catears','hat_horns','hat_stars']
def hls(c): return colorsys.rgb_to_hls(*(np.asarray(c[:3])/255))
def cmean(hd,w):
    a=np.radians(hd); return float(np.degrees(np.arctan2((np.sin(a)*w).sum(),(np.cos(a)*w).sum()))%360)
def load(f): return np.array(Image.open(f).convert('RGBA')).astype(int)

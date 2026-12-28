# blender -b --factory-startup -P art/make.py -- knight mage archer
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import importlib
OUT = os.path.join(HERE, '..', 'models'); L = Lib(); FN = [b for b in BONES if b[1] in '123' and b[0] in 'timrp']; MN = [b for b in BONES if b not in FN]
CLIPS = {'idle': 'Idle_Loop', 'walk': 'Walk_Loop', 'run': 'Jog_Fwd_Loop', 'sprint': 'Sprint_Loop', 'guard': 'Sword_Idle', 'swing': 'Sword_Attack', 'castIn': 'Spell_Simple_Enter', 'cast': 'Spell_Simple_Shoot', 'castLoop': 'Spell_Simple_Idle_Loop', 'castOut': 'Spell_Simple_Exit', 'roll': 'Roll', 'hit': 'Hit_Chest', 'die': 'Death01', 'punch': 'Punch_Cross', 'jump': 'Jump_Start', 'fall': 'Jump_Loop', 'land': 'Jump_Land', 'aim': 'Pistol_Aim_Neutral', 'talk': 'Idle_Talking_Loop'}
def clips(J, names):
    ix = {b: i for i, b in enumerate(BONES)}; head = []; data = []
    for k in names: c = L.clip(CLIPS[k], J); q = c['q']; data.append(np.round(q[:, [ix[b] for b in MN]] * 32767).astype('<i2')); head.append(dict(n=k, f=len(q), hip=np.round(c['hip'], 4).ravel().tolist(), fin=np.round(q[len(q) // 2][[ix[b] for b in FN]], 4).ravel().tolist()))
    return head, data
if __name__ == '__main__':
    for name in sys.argv[sys.argv.index('--') + 1:]:
        t = time.time(); quick = name.endswith('!'); name = name.rstrip('!'); m = importlib.import_module(name).build(); t1 = time.time()
        if not quick: m.ao()
        h, d = clips(m.b.J, list(CLIPS)); m.save(f'{OUT}/{name}.bin', dict(main=MN, fin=FN), h, d); print(f'{name}: shapes {t1 - t:.1f}s, shade and clips {time.time() - t1:.1f}s')

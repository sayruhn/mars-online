# Builds the sound bank: models/sfx.wav (one 32 kHz mono file) and js/sfxmap.js (where each sound starts and how long it is).
# Sources are CC0 samples from OpenGameArt in art/src/sound (kept on this computer only): "80 CC0 RPG SFX" by rubberduck and "magic spell sfx".
# Run: python3 -I art/sfx.py   (needs ffmpeg)
import os, re, struct, subprocess, sys, tempfile, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'src', 'sound')
RATE = 32000
R = lambda n: os.path.join(SRC, 'oga-rpg', n + '.ogg')
M = lambda n: os.path.join(SRC, 'oga-magic', n + '.ogg')

# name, sources (path or (path, 'rev')), longest length in seconds. Short, dry pieces: the game adds its own weight, room and variation.
BANK = [
    ('blade', [R('blade_01'), R('blade_02'), R('blade_03')], .45),
    ('hurt', [R('creature_hurt_01'), R('creature_hurt_02')], .5),
    ('growl', [R('creature_monster_01'), R('creature_monster_02'), R('creature_monster_04')], .6),
    ('die', [R('creature_die_01')], 1.0),
    ('crunch', [R('creature_misc_01'), R('creature_misc_02'), R('creature_misc_06'), R('creature_misc_07')], .4),
    ('roar', [R('creature_roar_01'), R('creature_roar_02'), R('creature_roar_03')], 1.1),
    ('spell', [R('spell_01'), R('spell_02')], .6),
    ('fire', [R('spell_fire_01'), R('spell_fire_02'), R('spell_fire_05'), R('spell_fire_06'), R('spell_fire_07')], .9),
    ('shimmer', [M('magical_1_0'), M('magical_2'), M('magical_3')], 1.5),
    ('swell', [M('magical_4')], 1.8),
    ('charge', [(M('magical_3'), 'rev'), (M('magical_2'), 'rev')], 1.2),
    ('coins', [R('item_coins_01'), R('item_coins_02'), R('item_coins_03')], .5),
    ('gem', [R('item_gem_01'), R('item_gem_02'), R('item_gem_03')], .35),
    ('metal', [R('metal_01'), R('metal_02'), R('metal_03')], .5),
    ('stones', [R('stones_01'), R('stones_02'), R('stones_04')], .8),
    ('rumble', [R('stones_03')], 1.2),
    ('chain', [R('chain_01'), R('chain_02')], .5),
    ('click', [R('misc_01'), R('misc_03')], .25),
    ('wood', [R('wood_01'), R('wood_02'), R('wood_03'), R('wood_05')], .3),
    ('thud', [R('item_stone_02'), R('item_stone_03'), R('item_stone_04')], .3),
]

def run(*a):
    p = subprocess.run(a, capture_output=True, text=True)
    if p.returncode: sys.exit(p.stderr[-800:])
    return p.stderr

def piece(src, secs, out):
    path, rev = (src if isinstance(src, tuple) else (src, None))
    pre = 'areverse,' if rev else ''
    # cut the silence in front, keep at most `secs`, fade the last 30 ms, mono 32 kHz
    chain = f"{pre}silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:{secs},afade=t=out:st={max(0, secs - .03):.3f}:d=0.03,aformat=channel_layouts=mono,aresample={RATE}"
    tmp = out + '.tmp.wav'
    run('ffmpeg', '-v', 'error', '-y', '-i', path, '-af', chain, '-acodec', 'pcm_s16le', tmp)
    peak = re.search(r'max_volume: ([-\d.]+) dB', run('ffmpeg', '-v', 'info', '-i', tmp, '-af', 'volumedetect', '-f', 'null', '-'))
    gain = -1.0 - float(peak.group(1)) if peak else 0
    run('ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', f'volume={gain:.2f}dB', '-acodec', 'pcm_s16le', out)
    os.remove(tmp)

def main():
    tmpdir = tempfile.mkdtemp(); frames = []; where = {}; at = 0
    for name, sources, secs in BANK:
        spans = []
        for i, src in enumerate(sources):
            out = os.path.join(tmpdir, f'{name}{i}.wav'); piece(src, secs, out)
            with wave.open(out, 'rb') as w:
                assert w.getnchannels() == 1 and w.getframerate() == RATE and w.getsampwidth() == 2
                n = w.getnframes(); frames.append(w.readframes(n))
            gap = int(RATE * .02); frames.append(b'\0\0' * gap)
            spans.append([round(at / RATE, 4), round(n / RATE, 4)]); at += n + gap
        where[name] = spans
    with wave.open(os.path.join(ROOT, 'models', 'sfx.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(b''.join(frames))
    body = ',\n'.join(f'  {k}: {str(v).replace(" ", "")}' for k, v in where.items())
    with open(os.path.join(ROOT, 'js', 'sfxmap.js'), 'w') as f:
        f.write('// Made by art/sfx.py: where each sound sits in models/sfx.wav, as [start, length] in seconds, one entry per variant.\n')
        f.write('export const SFX = {\n' + body + '\n};\n')
    print(f'{len(where)} sounds, {sum(len(v) for v in where.values())} pieces, {at / RATE:.1f} s, {os.path.getsize(os.path.join(ROOT, "models", "sfx.wav")) / 1e6:.2f} MB')

main()

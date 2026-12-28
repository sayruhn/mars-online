# Shrinks the free MakeHuman pictures for the web.
import bpy, os
H = os.path.dirname(os.path.abspath(__file__)); S = H + '/src/skin/'; O = H + '/../models/tex/'
for src, out, size, q in ((S + 'young_lightskinned_male_diffuse.png', 'skin-m', 2048, 82), (S + 'young_lightskinned_female_diffuse2.png', 'skin-f', 2048, 82), (S + 'long01_diffuse.png', 'long01', 1024, 80), (S + 'ponytail01_diffuse.png', 'ponytail01', 1024, 80), (S + 'braid01_diffuse.png', 'braid01', 1024, 80), (S + 'short04_diffuse.png', 'short04', 1024, 80), (S + 'eyebrow001.png', 'eyebrow001', 256, 80), (S + 'eyebrow010.png', 'eyebrow010', 256, 80), (S + 'eyelashes02.png', 'eyelashes02', 256, 80), (H + '/src/mh/eye.png', 'eye', 512, 85)):
    i = bpy.data.images.load(src); i.alpha_mode = 'CHANNEL_PACKED'; i.scale(size, size); i.file_format = 'WEBP'; i.save(filepath=O + out + '.webp', quality=q); print(out, i.channels, os.path.getsize(O + out + '.webp') // 1024, 'KB')

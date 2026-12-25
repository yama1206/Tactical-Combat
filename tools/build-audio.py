#!/usr/bin/env python3
"""効果音とBGMを、配布元から落とした素材から作り直す道具（ffmpeg と numpy が必要）。
使い方: python3 tools/build-audio.py 効果音の素材フォルダー BGMの素材フォルダー [作る名前 ...]
素材の配布元は assets/audio/SOURCES.md。素材そのものはこのリポジトリに入れない。
BGM は 1周ぶんの前後に MARGIN 秒ずつ余分に付ける（mp3 の前後に入る無音をくり返しの外に出すため）。
1周の長さは最後に表示される。audio.js の SONGS に書く。
"""
import os
import subprocess
import sys

import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'audio')
SFX_RATE, BGM_RATE, MARGIN = 44100, 32000, 0.25
BGM_LUFS = -14.6  # 将軍5人の自作曲（shogun_*.mp3）と同じくらいの大きさ

# 名前: (長さ秒, [(素材, 開始秒, 使う長さ, 音量, 速さ, 置く位置秒, 追加の加工)])  速さを下げると音も低くなる
SFX = {
    'rifle': (.32, [('Unkown.wav', 2.305, .32, 1, 1.15, 0, 'highpass=f=120')]),
    'mg': (.34, [('ak47.ogg', .262, .34, 1, 1.0, 0, '')]),
    'aa': (.36, [('ak47.ogg', 5.742, .34, 1, .8, 0, ''), ('bang/shot_01.ogg', 0, .2, .5, .8, 0, ''), ('bang/shot_01.ogg', 0, .2, .45, .8, .12, '')]),
    'rocket': (.9, [('bang/shot_03.ogg', 0, .26, .7, .8, 0, ''), ('launch.wav', 2.6, 1.0, .9, 1.15, 0, 'highpass=f=150,afade=t=out:st=0.2:d=0.8')]),
    'heli': (.6, [('bang/shot_01.ogg', 0, .3, .6, 1.1, 0, ''), ('launch.wav', 3.0, .9, .9, 1.5, 0, 'highpass=f=250,afade=t=out:st=0.15:d=0.75')]),
    'missile': (1.2, [('missile.wav', .35, 1.6, 1, 1.35, 0, 'afade=t=out:st=0.5:d=1.1'), ('launch.wav', 2.2, 1.6, .55, 1.4, 0, 'highpass=f=200,afade=t=out:st=0.4:d=1.2')]),
    'cannon': (1.0, [('bang/cannon_04.ogg', 0, .92, 1, 1, 0, ''), ('cannon_fire_0.ogg', 0, 1.0, .7, 1.25, 0, '')]),
    'heavy': (1.4, [('bang/cannon_01.ogg', 0, 1.2, .9, .85, 0, ''), ('cannon_fire_0.ogg', 0, 1.4, 1, 1, 0, '')]),
    'artillery': (1.8, [('bang/bang_03.ogg', 0, 1.1, .9, .7, 0, ''), ('cannon_fire_0.ogg', 0, 1.6, 1, .82, 0, ''), ('bang/cannon_05.ogg', 0, .5, .3, .8, 0, '')]),
    'bomb': (.7, [('bang/fw_02.ogg', .02, .62, 1, .85, 0, 'areverse')]),
    'exS': (.65, [('explosion2.ogg', 0, .65, 1, 1, 0, '')]),
    'exM': (1.2, [('naval/ExplosionMetal.wav', 0, 1.4, 1, 1, 0, ''), ('bang/bang_09.ogg', 0, 1, .5, .9, 0, '')]),
    'exL': (2.0, [('Chunky_Explosion.mp3', 0, 2.0, 1, 1, 0, ''), ('naval/ExplosionMetal.wav', 0, 1.4, .6, .75, 0, ''), ('explosion1_0.ogg', 0, 2, .35, .9, 0, '')]),
    'exXL': (3.2, [('ship_destroyed_short.ogg', .24, 3.2, 1, 1, 0, ''), ('Chunky_Explosion.mp3', 0, 3, .9, .8, 0, ''), ('sfx2/sfx100v2_metal_hit_01.ogg', 0, .8, .3, .6, .05, '')]),
    'click': (.09, [('ui/click3.wav', 0, .09, 1, 1, 0, '')]),
    'move': (.06, [('ui/rollover2.wav', 0, .06, 1, 1, 0, '')]),
    'capture': (1.1, [('jingles/jingles_STEEL/jingles_STEEL10.ogg', 0, .91, 1, 1, 0, ''), ('jingles/jingles_PIZZA/jingles_PIZZA10.ogg', 0, .8, .5, 1, 0, '')]),
    'lost': (1.1, [('jingles/jingles_STEEL/jingles_STEEL11.ogg', 0, .83, .9, .8, 0, ''), ('jingles/jingles_HIT/jingles_HIT07.ogg', 0, .28, .6, .8, 0, '')]),
    'alarm': (.9, [('alarm_0.wav', 0, .9, 1, 1, 0, '')]),
    'event': (.9, [('jingles/jingles_STEEL/jingles_STEEL16.ogg', 0, .9, 1, 1, 0, ''), ('jingles/jingles_HIT/jingles_HIT07.ogg', 0, .28, .5, 1, 0, '')]),
    'income': (.5, [('sfx1/bell_02.ogg', 0, .5, .5, 1, 0, ''), ('jingles/jingles_STEEL/jingles_STEEL08.ogg', 0, .8, 1, 2, 0, '')]),
    'ready': (.45, [('jingles/jingles_PIZZA/jingles_PIZZA16.ogg', 0, .46, 1, 1.33, 0, '')]),
}
# 名前: (素材, くり返すか)
BGM = {
    'menu': ('Strategy4_loop.ogg', True), 'battle': ('Strategy3_loop.ogg', True),
    'victory': ('J_Win1.ogg', False), 'defeat': ('J_Lose1.ogg', False),
    'ch1': ('Strategy2_loop.ogg', True), 'ch2': ('Crisis_loop.ogg', True), 'ch3': ('OverWorld_Orchestra_loop.ogg', True),
    'ch4': ('Rapid4_loop.ogg', True), 'ch5': ('Obsession_loop.ogg', True), 'ch6': ('EpicBattle2_loop.ogg', True),
    'th_victor': ('Strategy5_loop.ogg', True), 'th_klaus': ('Steam_Fortress_loop.ogg', True), 'th_allen': ('Swift_Strike_loop.ogg', True),
    'th_frederica': ('Frozen_Fjord.ogg', True), 'th_veronica': ('Soaring_loop.ogg', True), 'th_alicia': ('Royal_Baroque_loop.ogg', True),
    'th_vargas': ('Breakthrough_loop.ogg', True),
    'sk_heavy': ('EpicBattle_loop.ogg', True), 'sk_speed': ('Rapid5_loop.ogg', True), 'sk_elegant': ('Dramatic5_loop.ogg', True),
}


def decode(path, rate, channels, start=0.0, length=None, extra=''):
    trim = f'atrim=start={start}' + (f':duration={length}' if length else '') + ',asetpts=PTS-STARTPTS'
    filters = ','.join(x for x in (trim, extra) if x)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', filters, '-ac', str(channels), '-ar', str(rate), '-f', 'f32le', '-'],
                         check=True, stdout=subprocess.PIPE).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels).astype(np.float64)


def encode(data, rate, name, kbps, extra=()):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', str(data.shape[1]), '-i', '-', *extra,
                    '-b:a', f'{kbps}k', '-map_metadata', '-1', os.path.join(OUT, name + '.mp3')], check=True, input=data.astype(np.float32).tobytes())


def build_sfx(src, name):
    seconds, layers = SFX[name]
    n = int(seconds * SFX_RATE)
    mix = np.zeros(n)
    for file, start, length, gain, speed, at, extra in layers:
        x = decode(os.path.join(src, file), SFX_RATE, 1, start, length, extra)[:, 0]
        x = np.interp(np.arange(0, len(x) - 1, speed), np.arange(len(x)), x)
        x *= gain / max(1e-9, np.abs(x).max())
        fade = min(len(x), int(SFX_RATE * .02))
        x[len(x) - fade:] *= np.linspace(1, 0, fade)
        k = int(at * SFX_RATE)
        x = x[:n - k]
        mix[k:k + len(x)] += x
    # 頭の無音を取り、軽くつぶして、大きさをそろえる
    loud = np.nonzero(np.abs(mix) > .03 * np.abs(mix).max())[0]
    mix = mix[max(0, loud[0] - 40):]
    mix = np.tanh(1.5 * mix / np.abs(mix).max())
    head = min(40, len(mix))
    mix[:head] *= np.linspace(0, 1, head)
    fade = int(len(mix) * .3)
    mix[len(mix) - fade:] *= np.linspace(1, 0, fade) ** 1.5
    mix *= .9 / np.abs(mix).max()
    encode(mix[:, None], SFX_RATE, 'se_' + name, 96)


def loudness(data, rate):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(rate), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'],
                         input=data.astype(np.float32).tobytes(), stderr=subprocess.PIPE).stderr.decode()
    return float(err.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])


def build_bgm(src, name):
    file, loop = BGM[name]
    x = decode(os.path.join(src, file), BGM_RATE, 2)
    n = len(x)
    x = x * min(10 ** ((BGM_LUFS - loudness(x, BGM_RATE)) / 20), .95 / np.abs(x).max())
    if loop:
        m = int(MARGIN * BGM_RATE)
        x = np.concatenate([x[-m:], x, x[:m]])
    encode(x, BGM_RATE, 'bgm_' + name, 96)
    print(f'{name}: {n / BGM_RATE:.4f}' + ('' if loop else ' (1回)'))


if __name__ == '__main__':
    sfx_src, bgm_src, only = sys.argv[1], sys.argv[2], sys.argv[3:]
    for key in SFX:
        if not only or key in only:
            build_sfx(sfx_src, key)
    for key in BGM:
        if not only or key in only:
            build_bgm(bgm_src, key)

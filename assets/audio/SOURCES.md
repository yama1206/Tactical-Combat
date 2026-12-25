# 音の出どころ

## BGM

PeriTune の曲は、すべて [PeriTune](https://peritune.com/) の 2026年2月までに公開された曲。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)（作者の名前を出せば、公開・再配布・加工ができる）。
変えた所：配布されているファイル（くり返し用があるものはそれ）を `tools/build-audio.py` で、音の大きさをそろえ、くり返す曲は前後を 0.25 秒ずつ重ね、mp3（32kHz・96kbps）にした。
2026年3月からの新しい曲は決まりが変わったので、足す時は[お知らせ](https://peritune.com/blog/2026/03/01/terms-update/)・[ご利用について](https://peritune.com/about/)と曲のページを確かめる（2026-12-25 に確認した内容：2026年2月以前の曲は CC BY 4.0 のまま、3月以降の曲は PeriTune 独自の規約）。
ゲームの中の表示（タイトルと設定の「音楽：PeriTune」、設定の「音のクレジット」）は消さない。

| 使う場面 | 曲 | ファイル |
| --- | --- | --- |
| タイトル・編成・設定 | [Strategy4](https://peritune.com/blog/2017/01/08/strategy4/) | bgm_menu.mp3 |
| 将軍の曲がない戦闘 | [Strategy3](https://peritune.com/blog/2016/07/28/strategy3/) | bgm_battle.mp3 |
| 勝利 | [Win&Lose1-3](https://peritune.com/blog/2016/11/12/winlose1-3/) の Win1 | bgm_victory.mp3 |
| 敗北 | [Win&Lose1-3](https://peritune.com/blog/2016/11/12/winlose1-3/) の Lose1 | bgm_defeat.mp3 |
| 第1章 開戦 | [Strategy2](https://peritune.com/blog/2016/02/16/strategy2/) | bgm_ch1.mp3 |
| 第2章 戦火の拡大 | [Crisis](https://peritune.com/blog/2015/09/04/crisis/) | bgm_ch2.mp3 |
| 第3章 反撃の狼煙 | [OverWorld_Orchestra](https://peritune.com/blog/2021/11/04/overworld_orchestra/) | bgm_ch3.mp3 |
| 第4章 紅翼の空 | [Rapid4](https://peritune.com/blog/2018/11/27/rapid4/) | bgm_ch4.mp3 |
| 第5章 白薔薇と氷刃 | [Obsession](https://peritune.com/blog/2022/07/01/obsession/) | bgm_ch5.mp3 |
| 第6章 鉄血の戦場 | [EpicBattle2](https://peritune.com/blog/2021/05/31/epicbattle2/) | bgm_ch6.mp3 |
| ヴィクトルの戦闘 | [Strategy5](https://peritune.com/blog/2017/12/30/strategy5/) | bgm_th_victor.mp3 |
| クラウスの戦闘 | [Steam_Fortress](https://peritune.com/blog/2020/05/15/steam_fortress/) | bgm_th_klaus.mp3 |
| アレンの戦闘 | [Swift_Strike](https://peritune.com/blog/2025/02/16/swift_strike/) | bgm_th_allen.mp3 |
| フレデリカの戦闘 | [Frozen_Fjord](https://peritune.com/blog/2023/12/31/frozen_fjord/) | bgm_th_frederica.mp3 |
| ヴェロニカの戦闘 | [Soaring](https://peritune.com/blog/2021/01/01/soaring/) | bgm_th_veronica.mp3 |
| アリシアの戦闘 | [Royal_Baroque](https://peritune.com/blog/2019/02/04/royal_baroque/) | bgm_th_alicia.mp3 |
| バルガスの戦闘 | [Breakthrough](https://peritune.com/blog/2016/07/03/breakthrough/) | bgm_th_vargas.mp3 |
| 特殊作戦（ヴィクトル・クラウス・バルガス） | [EpicBattle](https://peritune.com/blog/2020/08/28/epicbattle/) | bgm_sk_heavy.mp3 |
| 特殊作戦（アレン・ヴェロニカ） | [Rapid5](https://peritune.com/blog/2021/03/15/rapid5/) | bgm_sk_speed.mp3 |
| 特殊作戦（フレデリカ・アリシア） | [Dramatic5](https://peritune.com/blog/2020/06/10/dramatic5/) | bgm_sk_elegant.mp3 |
| レオン・エマ・ミーナ・セシリア・オスカーの戦闘と特殊作戦 | りょうさん作（producer-wars から） | shogun_*.mp3 |

どの場面でどの曲を流すかは `audio.js` の `FILES`、くり返す長さは `SONGS`。

## 効果音

すべて [OpenGameArt](https://opengameart.org/) の CC0（著作権の表記なしで自由に使える）の素材を、`tools/build-audio.py` で切り出し・重ねて作った。配布ページの表示は 2026-12-25 に確認した。

| 素材 | 作者 | 使った所（ファイルは se_名前.mp3） |
| --- | --- | --- |
| [Gunshots](https://opengameart.org/content/gunshots) | kurt | 歩兵の銃 rifle |
| [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library)（ak47.ogg） | bart | 機関銃 mg・対空砲 aa |
| [25 CC0 bang / firework SFX](https://opengameart.org/content/25-cc0-bang-firework-sfx) | rubberduck | 大砲 cannon・heavy・artillery、対空砲 aa、ロケットの発射 rocket・heli、爆弾の落下 bomb、爆発 exM |
| [Cannon fire](https://opengameart.org/content/cannon-fire) | Thimras | 大砲 cannon・heavy・artillery |
| [Rocket launch](https://opengameart.org/content/rocket-launch) | qubodup | ロケット rocket・heli、ミサイル missile |
| [Missile sound](https://opengameart.org/content/missile-sound) | mikeask | ミサイル missile |
| [Explosions](https://opengameart.org/content/explosions-4) | EZduzziteh | 爆発 exS・exL |
| [Tiny Naval Battle Sounds Set](https://opengameart.org/content/tiny-naval-battle-sounds-set) | qubodup | 爆発 exM・exL |
| [Chunky Explosion](https://opengameart.org/content/chunky-explosion) | Joth | 爆発 exL・大物の爆発 exXL |
| [Battle at sea](https://opengameart.org/content/battle-at-sea) | Thimras | 大物の爆発 exXL |
| [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx)・[#2](https://opengameart.org/content/100-cc0-sfx-2) | rubberduck | 収入 income・大物の爆発 exXL |
| [85 Short music jingles](https://opengameart.org/content/85-short-music-jingles) | Kenney | 占領 capture・失陥 lost・予告 event・収入 income・完成 ready |
| [51 UI sound effects](https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks) | Kenney | ボタン click・項目の移動 move |
| [Alarm](https://opengameart.org/content/alarm-2) | Frenchyboy | 占領されそうな警告 alarm |

音声ファイルが読めないときだけ、`audio.js` の合成音とオリジナル曲（ファイル不要）で代わりに鳴らす。

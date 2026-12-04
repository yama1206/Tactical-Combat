# ユニット画像の置き場所

ここに透過PNGを置くと、ゲーム内・生産画面・編成画面・図鑑で自動的に使われます。無い兵種は従来の図形で描画されます。

| 兵種 | 車体（必須） | 砲塔（任意） |
|---|---|---|
| 歩兵 | infantry_body.png | - |
| 対戦車歩兵 | at_infantry_body.png | - |
| 偵察車 | recon_body.png | recon_turret.png |
| 軽戦車 | light_tank_body.png | light_tank_turret.png |
| 重戦車 | heavy_tank_body.png | heavy_tank_turret.png |
| 自走砲 | artillery_body.png | artillery_turret.png |
| 対空車両 | anti_air_body.png | anti_air_turret.png |
| 戦闘ヘリ | attack_heli_body.png | - |
| 戦闘機 | fighter_body.png | - |
| 爆撃機 | bomber_body.png | - |

- 真上から見た2D、右向き（機首・砲身が右）。
- 車体と砲塔は同じキャンバスサイズで作り、画像の中心が回転軸になるように配置。
- 敵軍用の色違いを使う場合は `_enemy` を付けたファイル（例 `light_tank_body_enemy.png`）。無い場合は共通画像＋チーム色の円で識別。
- 表示サイズは index.html の `ART.size`（px）で調整。

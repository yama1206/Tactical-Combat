# 自動動作テスト
Playwright（Chromium）でゲームを読み込み、`update()` を直接回して機能を検証する。画面確認はしない。

```
node tests/large-battle.test.js # 資金50万・出撃48・保有108、全マップ初期配置、工場・空港・港での交代（PCとスマホ縦横）
node tests/large-online.test.js # ローカル通信で48対48、参加者の交代・操作対象と倉庫の同期
node tests/engineer.test.js # 工作車の購入・設置と撤去・通行・防弾・破壊・視界同期（PCとスマホ縦横）
node tests/ocean-maps.test.js # 離島6マップの航路・上陸・編成・初期位置・陣営同期
node tests/ocean-coop.test.js # 同一陣営2人で広域マップに出撃・味方の防壁を共同操作（ローカル通信）
node tests/sam.test.js # 対空ミサイル車両の編成・生産・画像・対空専用の追尾命中・CPU選択（PCとスマホ縦横）
node tests/transport-cycle.test.js # 輸送の乗降ループ・負傷と回復・降車後の再乗車・正常な配送・手動操作・通信（PC・スマホ縦横）
node tests/fighter-lock.test.js # 戦闘機・対空ミサイル車両の追尾着弾・PC/パッド/タッチのロック・捕捉/完了音・解除・通信（PC・スマホ縦横）
node tests/combat-response.test.js # ヘリ追尾の実着弾・弾速・空軍速度・同期・被弾索敵・退避距離と命令優先
node tests/touch-command.test.js # 1本指の画面移動・2本指の拡大縮小・範囲選択の1回切替・取消と割込み（スマホ縦横）
node tests/command-tools.test.js # 長押しの周辺選択・HP更新・ジェスチャー・味方の撃破位置と通信（PC・スマホ縦横、VIEW=portrait などで限定可能）
node tests/opening-variety.test.js # 敵初期編成の変化・全予算と枠・再現性・輸送重複の制限（ブラウザ不要）
node tests/opening-stage.test.js # 実際の連戦抽選・陸海制限・初期資金と出撃・保存再開
node tests/speed-base.test.js # 新1倍＝旧0.5倍・全速度・参加者の弾と時計・保存設定の一度だけの移行（ブラウザ不要）
node tests/attack-range.test.js # 選択時の範囲表示・最小射程・複数選択・武装19兵種の弾速と通信データ（PC・スマホ縦横）
node tests/battle-options.test.js # 生産時間20%短縮・ショーグン効果/カットインのオンオフ・停止スタート・通信設定（PC・スマホ縦横）
node tests/tactical-icons.test.js # 広域時の固定サイズ兵種アイコン・拡大時の通常表示・選択と命令・視界（PC・スマホ縦横）
node tests/game-url.test.js # 設定の「ゲームのURL」：コピーの中身・予備のコピー・失敗時の案内・表示（PC・スマホ縦横）
node tests/mapshare.test.js # 自作マップの公開・合言葉・みんなのマップ（EMU=http://127.0.0.1:9099 で Firebase エミュレーターを使う）
node tests/events.test.js        # 試合中のイベント：補給物資・嵐・中立部隊の規則、場所の公平さ、札の重なり、参加者への送信（PC・スマホ縦横）
node tests/move-over-retreat.test.js # 移動命令は着くまで自動撤退より優先（戦車・戦闘ヘリ）
node tests/chase-fire.test.js # 攻撃命令で追う間も射程内のほかの敵を撃つ（v0.81.2）
node tests/capture-alarm.test.js # 拠点が占領されそうなときの警告音・札・地図の目印（PC・スマホ縦横・4陣営）
node tests/sound-files.test.js # 効果音とBGMのファイル：全種類の読み込み・頭の無音・曲のつなぎ目・場面ごとの曲・メモリ・読めないときの合成音・「音楽：PeriTune」とクレジット（PC・スマホ縦横。SHOT=出力先 で画像保存）
node tests/shogun-theme.test.js # PeriTune の曲を使う将軍7人のテーマ曲・特殊作戦曲
node tests/campaign-bgm.test.js # キャンペーンの章曲（地図・作戦詳細・戦闘中・勝利後）
node tests/behavior.test.js     # 編成・経路(川回避)・個別命令・自動撤退/修理/復帰・直接操作中の撤退抑止・占領・追従・重なり・生産/返金・倉庫・クールタイム・交代・繰り返し生産・上限・霧・180秒戦闘・負荷・ミニマップ・画像描画
node tests/production.test.js   # 出口閉塞待機・集合地点→生産後行動・攻撃命令・自走砲曲射・爆撃
node tests/bomber.test.js       # 爆撃機：静止・移動する敵への投下数と与ダメージ、命令別、画面端、夜、重ね落とし防止、直接操作の照準（PC・スマホ縦横）
node tests/parts.test.js        # パーツ画像の読み込み・自動着色・砲塔旋回・反動・履帯スクロール
node tests/background.test.js   # 背景・拠点画像の読み込み、チーム色、画像なし時の従来描画
node tests/cover-ai.test.js     # 自動の部隊が守りの固い場所（森・都市・拠点・港）から撃つ、命令別、2体の重なり、占領優先、射線、全マップの候補
node tests/command-view.test.js # 指揮画面：選択中だけ命令ボタン・地図の下端がバーに隠れない・選択時の自動スクロール・目印（スマホ縦横・PC・パッド）
node tests/repair-mark.test.js  # 修理中の目印：輪と札・資金不足・修理完了・選択中の割合・引いた画面のアイコン（スマホ縦横・PC）
node tests/clean-hud.test.js # 上のバーに指揮・生産なし・命令バーの「直接操作」・スマホで未選択ならバーなし・指揮へ
node tests/panel-overlap.test.js # 生産画面・メニューにショーグンの顔とお知らせが重ならない
node tests/minimap-toggle.test.js # スマホのミニマップ：ふだんはアイコンだけ・タップで開閉・場所を選ぶと閉じる・PCは常に表示
node tests/forest.test.js       # 森（通行可・減速）、森の中は近距離でのみ発見、発砲で露見、CPUにも霧
node tests/seal.test.js         # 敵歩兵が工場・空港の上にいる間は生産・出撃・交代できない（封鎖）
node tests/seal-win.test.js     # 戦場に部隊がいない側の生産拠点をすべて封鎖すると決着（倉庫・予告中・キャンペーン・通信・スマホ縦横の勝敗画面）
node tests/sortie.test.js       # 生産中は出口に薄いユニット、完成・倉庫からは待たずに出撃（封鎖・取消・占領・夜モードの視界・通信）
node tests/achievements.test.js # 実績と称号：判定・集計・以前の記録の反映・称号・オンライン・スマホ縦横（SHOT=出力先 で画像保存）
node tests/stats.test.js        # 戦績：与ダメージ・撃破・損失・生産・占領の集計、範囲攻撃の持ち主、MVP、戦績画面
node tests/gamepad.test.js      # 仮想パッドで タイトル→編成→出撃→生産→指揮モードのボタン操作→全体指示→メニュー
node tests/mobile-pad.test.js   # スマホ＋コントローラー：パッド切替でフリック非表示・移動/照準/射撃・タッチ復帰・カメラ倍率・消灯防止・キー重複無視・戻る対策（縦横）
node tests/tutorial.test.js     # チュートリアル：仮想パッドで開始・各ステップ達成・ボタン配置の表示反映・PC/タッチ表記・設定の復元・スキップ/中断
node tests/keyconfig.test.js    # キーコンフィグ：ボタン割り当て・重複の入れ替え・取消・保存/再読み込み・戦闘で反映・初期化
node tests/audio.test.js        # サウンド：解除・合成波形・兵種別発射音/爆発/占領/収入/クリック・発音数上限・音量/消音/Mキー・BGM切替
node tests/difficulty.test.js   # CPUの強さ：編成画面のボタン・パッド・難易度ごとの命中数と購入数・撤退HP
node tests/friends.test.js      # フレンド：3タブを ?net=local で接続し、申請・承認・状態・部屋への参加・招待・他人の招待の無視・削除
node tests/online.test.js       # オンライン対戦：2タブを ?net=local で接続し、入室・開始・同期・ゲスト操作（直接/命令/生産/交代）・霧・勝敗・退出
node tests/online.test.js       # オンライン対戦：4タブを ?net=local で接続し、ロビー（席・CPU・準備）・開始・出撃枠・直接操作（A/B）・同時操作禁止・味方への命令・生産の所有者・霧・切断でCPU化・勝敗・再戦・ホスト退出
node tests/factions.test.js     # 最大4陣営：設定画面・4陣営用マップ・脱落と順位・CPU戦・4タブのオンライン・観戦・席の組み直し（SHOT=出力先 で画像保存）
node tests/maps.test.js         # マップと地形：全マップの地形判定・車両経路・CPU同士の戦闘で水や山に入らない・編成画面の選択・オンラインのマップ同期
node tests/mapeditor.test.js    # 自作マップ：配置（マウス・タッチ・仮想パッド）・保存・検査・対戦・オンライン同期・はみ出し（SHOT=出力先 で画像保存）
node tests/random-islands.test.js # 離島6種×4サイズ、主役選択、港間の航路、CPU輸送・占領、日替わりの互換性
node tests/random-online.test.js # 協力・対戦の地形、主役、資金、引き直しと再戦の同期（ローカル通信）
node tests/randommode.test.js   # ランダム戦・連戦モード：地形の公平さと通行・自動戦闘・強化・保存と再開・設定の復元・スマホ縦横・パッド（SHOT=出力先 で画像保存）
node tests/boss.test.js         # ボス戦：戦場・弱点の仕組みと3段階・負けの条件・予告とよけ・記録・設定の復元・スマホ縦横・パッド・協力2人（SHOT=出力先 で画像保存）
node tests/ranking.test.js      # 連戦の全国ランキング：登録・自動更新・名前変更・送り直し・同順位・表示の無害化・スマホ縦横・パッド（EMU=http://127.0.0.1:9099 で Realtime Database エミュレーターを使い、ルールごと確認。SHOT=出力先 で画像保存）
node tests/shogun.test.js       # ショーグン：設定画面の選択・常時効果・作戦ゲージ・特殊作戦・F/R3/HUD・CPUの発動・通信同期
node tests/shogun-bgm.test.js   # ショーグンの曲：試合中はテーマ曲、特殊作戦中はスキル曲、終わるとテーマ曲に戻る
```
JSON の各項目が true（重なり数・川侵入数は 0）であれば合格。

キャンペーン地形図（Python Playwright と Microsoft Edge）:

```
python -m pip install playwright
python tests/campaign.test.py
python tests/map-art.test.py
python tests/commander-art.test.py
```

デスクトップ・スマホ縦横の表示、ピンと章の順次解放、進捗保存、作戦選択・編成への遷移を検証する。
マップ選択テストは全9種の画像の読込、選択と配置図切替、設定モード・編成への遷移を検証する。
将軍立ち絵テストには Pillow も必要。透過PNGの調査、ブラウザでの読込、選択・会話・特殊作戦・勝敗の表情、解放前グレー表示を検証し、未配置の将軍を出力する。

戦闘開始とテンポ（v0.38.3）:

```
node tests/battle-tempo.test.js    # ブラウザ不要：全兵種の移動・射撃と開始状態
node tests/battle-start-ui.test.js # Chromium：PC・スマホ縦横の指揮開始とモード切替
```

広域マップ（v0.39.0）:

```
node tests/wide-maps.test.js   # 全6マップ×PC/スマホ縦横、16体配置、経路、生産、寸法復帰
node tests/transport.test.js  # 輸送車・輸送ヘリ・輸送船・空母：載せ降ろし、上陸、発艦、命令、自由行動、CPU、通信、PC/スマホ縦横（SHOT=フォルダ で画像保存）
node tests/naval.test.js      # 艦船4種・港・海戦マップ：CPU同士の戦闘、潜水艦の発見、相性の1対1、魚雷・艦砲、命令・直接操作・修理・交代・生産・封鎖・占領、PC/スマホ縦横、通信（SHOT=フォルダ で画像保存）
node tests/wide-online.test.js # 全6マップで2タブ対戦、寸法・拠点・占領同期・参加者の直接操作
node tests/shogun-talk.test.js  # ショーグンの掛け合い：全組み合わせのセリフ、開戦・逆転、吹き出しの位置、キャンペーンの会話（PC/スマホ縦横）
```

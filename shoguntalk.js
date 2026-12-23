// ショーグンのセリフと掛け合い（v0.77.0）。セリフはこのファイルにまとめる。
// SG_LINES=特殊作戦、SG_WIN／SG_LOSE=勝敗画面（各3種）、SGT_OPEN=開戦の掛け合い、SGT_TURN=逆転した側、SGT_TURNED=逆転された側
'use strict';
const SG_LINES={
 nekketsu:'道は俺が開く。全員、ついてこい！',
 binwan:'死角を突きます。気づいた時には、もう遅い。',
 victor:'一歩も通すな。ここが国境だ。',
 sewayaki:'まだ立てます。私が、立たせてみせます。',
 yarikuri:'出し惜しみは終わりです。全額、投入します。',
 gouka:'全兵装、使用を許可。手加減は無礼です。',
 klaus:'蹂躙せよ。帝国の歩みは止まらぬ。',
 allen:'まばたきするなよ。見逃すぞ。',
 frederica:'射程、確保。逃げ場はありません。',
 veronica:'空を見なさい。それが最後の景色よ。',
 alicia:'盤面は整いました。詰めに参りましょう。',
 vargas:'エンジンを回せ。まとめて踏み潰す。'
};
const SG_WIN={
 nekketsu:['道は開けた。全員で帰るぞ。','ひとりじゃ勝てなかった。ありがとう、みんな。','これが、俺たちの答えだ。'],
 binwan:['三手前から、この結末は見えていました。','作戦終了。予定時刻どおりです。','見落としたのは、あなたのほうでしたね。'],
 victor:['守るべきものを守った。それで十分だ。','若い者に、明日を渡せたな。','勝者も敗者も、今日は眠るがいい。'],
 sewayaki:['全員の名前を呼べました。私の勝ちです。','さあ、敵も味方も手当てを始めます。','誰も諦めなかった。だから届いたんです。'],
 yarikuri:['収支、黒字。戦争にしては上出来です。','勝利の値段は、安いほど美しい。','勝因ですか？　帳簿に書いてありますよ。'],
 gouka:['勝って当然の準備をした。それだけです。','一分の隙もなく。これが私の流儀です。','次はもっと美しく勝ちます。'],
 klaus:['跪け。それが敗者の礼儀だ。','帝国の旗を掲げよ。ここは我が地となった。','よく抗った。その名は覚えておこう。'],
 allen:['悪いな。もう終わってる。','追いつけたのは、俺の影だけだったな。','次はもう少し、急いで来いよ。'],
 frederica:['照準を下ろしてください。もう、必要ありません。','想定内です。何もかも。','静かですね。……嫌いではありません。'],
 veronica:['この空に、もう私の敵はいないわ。','いい腕だったわ。私がいなければね。','見上げてごらんなさい。勝者はここよ。'],
 alicia:['王手。……お見事な抵抗でした。','散らした花より、守れた花を数えましょう。','あなたの次の一手も、見てみたかった。'],
 vargas:['轍を見ろ。それが俺たちの通った道だ。','鋼は嘘をつかん。鍛えたほうが勝つ。','いい戦だった。今夜の酒はうまいぞ。']
};
const SG_LOSE={
 nekketsu:['俺の責任だ。……だが、まだ終わっちゃいない。','この悔しさは、次の戦場まで持っていく。','倒れたなら、立てばいい。何度でもだ。'],
 binwan:['敗因は私の読みです。次は、修正します。','一手、足りませんでした。……たった一手。','記録します。二度と同じ負け方はしません。'],
 victor:['殿は私が務める。皆、生きて戻れ。','負け戦の退き方も、教えておかねばな。','国は残った。ならば、また守れる。'],
 sewayaki:['撤退を。命さえあれば、必ず治せます。','泣くのは後です。担架をこちらへ！','今日のことは忘れません。誰ひとり。'],
 yarikuri:['大赤字です。……命だけは、値切れました。','負債は必ず返します。利子をつけて。','計算は合っていた。相手が、それ以上でした。'],
 gouka:['言い訳はしません。私の準備が負けたのです。','この傷ひとつ、残しておきます。戒めとして。','完璧には、まだ先があるようですね。'],
 klaus:['見事だ。……次は、本気で潰す。','帝国は倒れぬ。膝をついたのは、この私だ。','この敗北、私ひとりが背負う。'],
 allen:['速さで負けたんじゃない。……そう言わせてくれ。','やるな。背中を見たのは久しぶりだ。','今日の貸しは、最速で返す。'],
 frederica:['射程の外から、負けるなんて。','氷にも、ひびは入るのですね。','認めます。あなたのほうが、冷静でした。'],
 veronica:['落ちたんじゃないわ。降りてあげたの。','翼を直して。すぐに飛ぶわよ。','今日の空は、あなたに貸してあげる。'],
 alicia:['投了です。美しい指し手でした。','白薔薇は散っても、根は残ります。','読み負けました。……悔しいものですね。'],
 vargas:['いい一撃だった。装甲の芯まで響いたぞ。','鋼は、折れてからが打ち直しだ。','退くぞ。戦車は捨てても、乗員は捨てるな。']
};
// 開戦：「先に話す人 答える人｜セリフ｜返し」。全78通り（同じショーグンどうしを含む）
const SGT_OPEN={};for(const r of `
victor nekketsu｜教えたことは覚えているな、レオン。｜ああ。今日はあんたを超えるために使う。
victor binwan｜君の策を、敵として見る日が来るとはな。｜手加減はしません。それが礼儀ですから。
victor sewayaki｜君に銃を向けるのは、気が重い。｜では早めに終わらせて、お茶にしましょう。
gouka victor｜老将の守り、正面から崩してみせます。｜正面から来るか。気持ちのいい娘だ。
yarikuri victor｜籠城は高くつきますよ、将軍。｜守るべきものに、値札はつけんよ。
klaus victor｜まだ立っているか、古い盾よ。｜貴様が進む限り、私はここに立つ。
allen victor｜その守り、回り込めば終わりだろ。｜回り込んだ先にも、私はいるぞ。
vargas victor｜あんたの壁、一度ぶち抜いてみたかった。｜来い。何台で足りるか、試すといい。
veronica victor｜地面ばかり守って、空はがら空きよ。｜降りてこい。君も地に足がつく。
alicia victor｜退いてはいただけませんか、将軍。｜優しい言葉だ。だが、退けん。
frederica victor｜動かない的は、外しません。｜当てるがいい。倒れるとは言っておらん。
nekketsu binwan｜エマ、俺の動きは読めてるんだろ？｜ええ。だから、読めないことをしてください。
nekketsu sewayaki｜怪我する前に降参してくれ、ミーナ。｜その台詞、包帯を巻きながら聞きますね。
gouka nekketsu｜勢いだけの指揮に、負ける気はしません。｜勢いだけかどうか、受けてみろよ。
yarikuri nekketsu｜あなたの突撃、経費がかさむんですよ。｜なら最短で終わらせる。それで帳消しだ。
klaus nekketsu｜若いな。その目は、敗北を知らぬ目だ。｜知ってるさ。だから、もう負けない。
allen nekketsu｜熱いのはいいが、足は動くのか？｜追いついたら、そのとき聞いてやる。
nekketsu vargas｜でかい図体だな。止めがいがある。｜坊主、止まるのはお前のほうだ。
veronica nekketsu｜かわいい顔。撃つのが惜しいわ。｜惜しんでる間に、墜ちるぞ。
nekketsu alicia｜あんたとは、戦わずに済むと思ってた。｜私もです。だからこそ、早く終わらせます。
frederica nekketsu｜感情は、照準を狂わせます。｜俺の感情は、足を前に出すんだよ。
binwan sewayaki｜あなたの優しさも、計算に入れています。｜優しさは、計算より少し多めですよ。
binwan gouka｜完璧な布陣ほど、崩れ方も読みやすい。｜では、崩れるまでお待ちなさい。
binwan yarikuri｜数字の戦いなら、私も得意です。｜では答え合わせは、最後の一円まで。
klaus binwan｜小細工は、力の前では紙に等しい。｜紙一枚でも、急所なら切れます。
allen binwan｜考えてる間に、もう着いてるぜ。｜ええ。そこに来ると思っていました。
binwan vargas｜正面装甲は見事です。背中はどうですか？｜見たけりゃ、俺の後ろまで来てみな。
veronica binwan｜空の動きまで読めるかしら、お嬢さん。｜風向きも含めて、計算済みです。
alicia binwan｜一局、お相手願えますか。｜喜んで。初手はもう、打ってあります。
binwan frederica｜あなたと私、先に動いたほうが負けですね。｜いいえ。先に外したほうが、です。
sewayaki gouka｜無理をしていませんか、セシリアさん。｜……戦場で脈を取るのは反則です。
yarikuri sewayaki｜包帯の請求書、溜まっていますよ。｜じゃあ、怪我人の出ない戦い方をしてください。
klaus sewayaki｜医者が戦場で何を守る。｜あなたが踏み越えようとしている、全部です。
allen sewayaki｜治すより速く、終わらせてやるよ。｜急ぐ人ほど、よく運ばれてくるんです。
vargas sewayaki｜どきな、嬢ちゃん。轢いちまうぞ。｜どきません。後ろに患者がいます。
veronica sewayaki｜白い服は、空からよく見えるわよ。｜見えるように着ています。逃げませんから。
sewayaki alicia｜あなたも、本当は止めたいんですよね。｜ええ。だから、勝って止めるのです。
frederica sewayaki｜あなたの戦い方は、甘い。｜冷たい手ですね。あとで温めます。
gouka yarikuri｜最高の装備に、値段を聞く必要が？｜その請求書、誰が処理していると？
klaus gouka｜飾り立てた軍で、我が鉄血に挑むか。｜飾りかどうか、その身でお確かめを。
gouka allen｜その髪、その襟。整えてから来なさい。｜悪いな。急いで来たもんで。
vargas gouka｜ぴかぴかの戦車だな。傷をつけてやる。｜一両でも傷つけたら、褒めてあげます。
veronica gouka｜あなたの完璧、上から見ると隙だらけよ。｜対空砲も一級品です。お試しになる？
gouka alicia｜気品だけで、戦は勝てませんよ。｜存じています。ですから、策もご用意しました。
gouka frederica｜私の部隊に、弱点はありません。｜あります。今、照準に入りました。
klaus yarikuri｜金で買える勝利など、たかが知れている。｜では、いくらで負けていただけます？
allen yarikuri｜節約家は、歩みも遅いのか？｜燃料代を見れば、あなたも歩きますよ。
yarikuri vargas｜その戦車、一両いくらかご存じで？｜知らんな。壊した数なら覚えてるが。
yarikuri veronica｜撃ち落とすと、機体は回収できますか？｜やってごらんなさい。高くつくわよ。
alicia yarikuri｜お金の流れは、人の流れ。よい戦い方です。｜お世辞は無料ですか。いただいておきます。
yarikuri frederica｜一発の値段を、考えたことは？｜外さなければ、一発で済みます。
allen klaus｜閣下、今日は俺が先に行きますよ。｜よかろう。追い越せるものならな。
klaus vargas｜バルガス、手を抜けば許さん。｜閣下に手加減できるほど、器用じゃありませんよ。
veronica klaus｜閣下、空の上に階級はありませんの。｜では撃ち落として、地上で教えよう。
alicia klaus｜閣下の道に、花は咲きますか。｜咲かせるのは勝った後だ、アリシア。
klaus frederica｜お前の氷で、私の鉄が止まるか。｜止めません。撃ち抜くだけです。
allen vargas｜重そうだな、先輩。押してやろうか？｜軽口も今のうちだ。轢かれるなよ。
allen veronica｜どっちが速いか、決着つけようぜ。｜道路の話？　空には制限速度がないのよ。
alicia allen｜急ぐ駒は、早く盤を去るものです。｜取れるならどうぞ。触れるならな。
frederica allen｜速さは、距離で殺せます。｜その距離、もう半分もないぜ。
veronica vargas｜地を這うのは、もう飽きたでしょう？｜降りてきな。翼ごと履帯の下だ。
vargas alicia｜薔薇の嬢さん、戦車の前に立つな。｜立ちます。止まっていただきたいので。
vargas frederica｜その細い弾で、俺の装甲が抜けるか。｜継ぎ目なら、もう見つけました。
alicia veronica｜赤い翼も、いつかは休むのですよ。｜休むのは勝ってから。お先にどうぞ？
veronica frederica｜私の動き、目で追えるかしら。｜追いません。来る場所で待ちます。
alicia frederica｜フレデリカ、今日は冷えますね。｜あなたの前では、いつもより少しだけ。
victor victor｜……鏡を見る歳でもないのだがな。｜同感だ。だが、道は譲らんぞ。
nekketsu nekketsu｜俺の真似か？　熱さまでは写せないぞ。｜そのまま返す。本物は、勝ったほうだ。
binwan binwan｜私なら、次は右から攻めます。｜私なら、そう言って左から来ます。
sewayaki sewayaki｜ちゃんと寝ていますか、私。｜そちらこそ。目の下に隈がありますよ。
gouka gouka｜完璧な者は、二人も要りません。｜ええ。ですから、お引き取りを。
yarikuri yarikuri｜共倒れが一番の無駄です。降りませんか？｜名案です。では、そちらからどうぞ。
klaus klaus｜帝国に、将は二人要らぬ。｜ならば問おう。どちらが帝国だ。
allen allen｜俺より速い奴なんて、いるわけない。｜だよな。じゃあ後ろの俺は誰だ？
vargas vargas｜面構えのいい野郎だ。正面から来るか？｜聞くまでもねえだろう。
veronica veronica｜この空に、紅い翼は一機でいいわ。｜そうね。落ちる練習をしておいて。
alicia alicia｜千日手は、望みませんわ。｜では、先に手を変えてくださいな。
frederica frederica｜……先に撃てば、位置が割れます。｜……ええ。だから、待っています。`.trim().split('\n')){const[k,a,b]=r.split('｜');SGT_OPEN[k]=[a,b]}
// 逆転：逆転した側が相手に向けて言う。並びは SGT_ORDER の順（自分自身も含む）
const SGT_ORDER=['victor','nekketsu','binwan','sewayaki','gouka','yarikuri','klaus','allen','vargas','veronica','alicia','frederica'];
const SGT_TURN=Object.fromEntries(Object.entries({
victor:`焦ったな、私よ。昔からの悪い癖だ。
息が切れたか、レオン。ここからが戦だ。
策は尽きたか、エマ。私はまだ立っている。
すまんな、ミーナ。勝ちは譲れん。
崩しきれなかったな。では、こちらの番だ。
籠城の費用、そちらに請求しよう。
退くのは貴様だ、クラウス。
回り込みすぎたな。背中が見えている。
壁は残ったぞ。次は、壁が前に出る。
空は広かろう。だが、降りる場所はもうない。
退かぬと言ったはずだ。前にしか出んよ。
撃ち尽くしたか。では、歩かせてもらう。`,
nekketsu:`待たせたな。守りの先は、俺が見せる。
目が覚めたか？　本物はこっちだ。
読めなかっただろ。俺も今、思いついた。
包帯は後でいい。このまま押し切る！
完璧ってのは、ここで崩れるもんだろ。
突撃の元は取れたぞ、オスカー。
あんたの鉄血より、俺の一歩が前だ。
追いついたぞ。さっきの答え、聞くか？
でかい壁ほど、倒れると派手だな。
空ばかり見てたら、足元をすくわれるぜ。
悪い、アリシア。この道は譲れない。
照準、ぶれてるぞ。熱くなったか？`,
binwan:`固い守りです。だから、動かせました。
熱くなった時の癖、変わりませんね。
やはり左からでしたか。私らしい。
優しさのぶん、一手遅れましたね。
崩れ始めたら、早いものです。
計算が合いませんか？　仕込みはこれからです。
力の流れ、変えさせていただきました。
速すぎて、罠の数を数えそこねましたね。
背中、見つけましたよ。
風が変わりました。予報どおりです。
その駒は、取らせたのです。
待っていました。あなたが動くのを。`,
sewayaki:`将軍、もう休んでください。あとは私が。
レオンさん、無茶の診断書を書きますね。
計算外でしょう？　みんな、立ち直ったんです。
寝不足の私には、負けません。
セシリアさん、肩の力を抜いてください。
包帯代の分、働いてもらいました。
踏み越えさせません。ここからは、私たちが進みます。
息、上がっていますよ。少し止まりましょうか。
どかないと、言いましたよね。
降りてきてください。墜ちる前に。
先に止めるのは、私のほうでしたね。
冷えきる前に、終わらせます。`,
gouka:`古い盾も、これで見納めです。
勢いが尽きましたね。では、本物をお見せします。
崩れるのを待っていたのでしょう？　あなたが。
手当ての準備を。そちらの、です。
模造品との差が、出ましたね。
ご覧なさい。払った額だけの働きです。
鉄血とやら、ずいぶん錆びていますね。
走り疲れましたか？　私は一歩も乱れていません。
傷は一つ。返すのは、百です。
見下ろす側が、入れ替わりましたね。
策ごと、正面から頂きました。
弱点を突いて、その程度ですか。`,
yarikuri:`守りの維持費、そろそろ尽きる頃です。
突撃三回分の赤字、ご愁傷さまです。
答え合わせです。私のほうが一円多い。
請求書は、敗者負担でお願いします。
高級品の弱点は、替えがないことです。
節約は、私のほうが上手でしたね。
お安く負けていただけそうですね。
燃料切れですか。計算どおりの時刻です。
一両ずつ、償却させていただきました。
回収業者を呼んでおきます。
流れが変わりましたね。お金も、人も。
その一発、高くつきましたね。`,
klaus:`古い盾が、ついに割れたな。
その目だ。敗北を知った目になったぞ。
策は終わりか。では、踏み越える。
守ってみせろ。まだ守るものがあるならな。
飾りは剥がれた。何が残る。
金庫の底が見えたな。
帝国は、私だ。
追い越したつもりか、アレン。百年早い。
どうした、バルガス。履帯が止まっているぞ。
地上へようこそ。階級を教えよう。
花は、我が軍旗の下に咲く。
氷は溶けた。鉄は残ったぞ。`,
allen:`どっしり構えすぎだ。もう抜いたぜ。
熱さじゃ縮まらないんだよ、この差は。
考える時間は、もうやらない。
治療より先に、決着が着きそうだな。
襟は曲がってても、勝ち筋はまっすぐだ。
節約しすぎて、出遅れたな。
閣下、お先に失礼。
やっぱり、俺のほうが速かったな。
重いと大変だな、先輩。曲がれないだろ。
制限速度、教えてやろうか？
その盤、もう俺が駆け抜けた後だ。
距離、ゼロだ。どうする？`,
vargas:`言ったろう。ぶち抜くってな。
坊主、踏ん張りは悪くなかったぞ。
背中を探す暇は、もうねえぞ。
どいてな。ここから先は荒れる。
傷だらけのほうが、強えんだよ。
壊した数、また増えちまったな。
閣下、道を空けてもらいますぜ。
速いだけの奴は、壁に当たって止まる。
力比べは、俺の勝ちだ。
翼の音が、近くなってきたな。
すまんな、薔薇の嬢さん。止まれんのだ。
抜けなかったな。次は俺の主砲だ。`,
veronica:`盾って、上には向けられないのね。
ほら、やっぱりかわいい顔。焦ってる。
今の風は、読めなかったでしょう？
白衣を汚したくなければ、下がりなさい。
完璧な景色ね。崩れていくところが。
残高、足りてる？　ここから高いわよ。
閣下、空から失礼いたします。
後ろを見てたの？　私は上よ。
ずいぶん小さく見えるわ、戦車さん。
落ちる練習、役に立ちそう？
薔薇の棘じゃ、翼には届かないわ。
来る場所、外れたみたいね。`,
alicia:`盾の内側に、もう一手ございました。
まっすぐな方。だから、道を塞げました。
良い手でした。ですが、二手先がございます。
あなたの願いも、わたくしが引き受けます。
美しい布陣でした。名残惜しいほどに。
流れは、こちらへ参りましたね。
閣下、花は先に咲いてしまいましたわ。
急ぐ駒を、お一つ頂きました。
お止まりいただけて、何よりです。
翼を休める時間ですよ、ヴェロニカ。
手を変えたのは、わたくしでしたね。
冷えてきましたか。勝負は、ここからです。`,
frederica:`動かない的でした。最後まで。
熱は、冷めるものです。
先に動きましたね。
温める前に、終わりそうです。
弱点は一つで足ります。
一発で済む、と言いました。
鉄にも、継ぎ目はあります。
距離は、私が決めます。
装甲の薄い場所、記録済みです。
来ましたね。待っていた場所に。
指が震えていますよ、アリシア。
……動いたのは、そちらでした。`}).map(([a,s])=>[a,Object.fromEntries(s.split('\n').map((l,k)=>[SGT_ORDER[k],l]))]));
const SGT_TURNED={
 victor:['流れが変わったか。……構え直すぞ。','慌てるな。まだ盾は割れていない。'],
 nekketsu:['ここで折れるかよ。まだ前は見えてる。','上等だ。もう一度ひっくり返す。'],
 binwan:['……修正します。三十秒ください。','その手は、想定の外でした。'],
 sewayaki:['下がって立て直します。まだ間に合います。','大丈夫。負けたわけじゃありません。'],
 gouka:['……今の一手だけは、認めます。','乱れを直しなさい。今すぐに。'],
 yarikuri:['おや、赤字に転落ですか。','損切りします。取り返すために。'],
 klaus:['ほう。……面白い。','退くな。帝国の背を見せるな。'],
 allen:['……へえ。いつ抜いた？','いいね。追うほうが燃えるんだ。'],
 vargas:['効いたぜ。だが、まだ走れる。','履帯を直せ。すぐ戻るぞ。'],
 veronica:['ちょっと。今のは聞いてないわよ。','高度を取り直すわ。見てなさい。'],
 alicia:['……長考が、必要なようです。','その手がございましたか。'],
 frederica:['……誤差です。修正します。','少し、寒くなりましたね。']
};

// ---- 戦闘中の吹き出し ----
// 画面だけの演出で、試合の状態には触れない。オンラインの参加者は自軍＝0 にそろえた状態を見るので、同じ処理で動く
const SGT_GAP=45;// 逆転の掛け合いは、終わってからこの秒数（試合時間）は次を出さない
const SGT_SMILE=new Set(['allen','vargas','veronica','alicia','sewayaki','yarikuri']);// 開戦の時に笑みを見せる人
let sgt={on:false,q:[],cur:null,left:0,lead:{},next:0,pos:0,open:false};
const sgtEl=document.createElement('div');sgtEl.id='sgTalk';sgtEl.setAttribute('role','status');document.body.appendChild(sgtEl);
const sgtTime=s=>1.5+s.length*.075;
function sgtOpen(a,b){const x=SGT_OPEN[a+' '+b];if(x)return[[0,x[0]],[1,x[1]]];const y=SGT_OPEN[b+' '+a];return y?[[1,y[0]],[0,y[1]]]:[]}
function sgtSay(t,s,face){sgt.q.push({t,s,face})}
function sgtBases(){const n=[0,0,0,0];for(const b of bases)if(b.team>=0)n[b.team]++;return n}
function sgtReset(){sgt={on:false,q:[],cur:null,left:0,lead:{},next:0,pos:0,open:false};sgtHide()}
function sgtHide(){if(sgtEl.style.display!=='none')sgtEl.style.display='none';for(const e of document.querySelectorAll('#sgFace .talk'))e.classList.remove('talk')}
function sgtStart(){sgtReset();sgt.on=true;sgt.left=.8}
// 開戦の掛け合いは話す直前に決める（オンラインの参加者は、開始直後はまだ本当のショーグンを受け取っていない）
function sgtOpening(){sgt.open=true;
 // 3陣営以上では、相手のうち1人と話す（毎回同じ人にならないように選ぶ）
 const o=NT>2?1+Math.floor(Math.random()*(NT-1)):1,me=sgOf(0),foe=sgOf(o);if(!me||!foe)return;
 for(const[w,s]of sgtOpen(me.id,foe.id)){const t=w?o:0;sgtSay(t,s,SGT_SMILE.has(sgOf(t).id)?'smile':'serious')}}
// 逆転：拠点の数で2つ以上負けていた側が、相手を上回った時。霧で見えない敵の数は使わない（拠点の色は元から全員に見える）
function sgtTurnCheck(){const n=sgtBases();for(let o=1;o<NT;o++){if(OUT[0]||OUT[o]){delete sgt.lead[o];continue}
  const d=n[0]-n[o],was=sgt.lead[o]||0;let win=-1;if(was<0&&d>0)win=0;else if(was>0&&d<0)win=o;
  if(d>=2)sgt.lead[o]=1;else if(d<=-2)sgt.lead[o]=-1;else if(win>=0)sgt.lead[o]=0;
  if(win<0||elapsed<sgt.next||sgt.cur||sgt.q.length)continue;
  const lose=win?0:o,a=sgOf(win)?.id,b=sgOf(lose)?.id;if(!a||!b)continue;sgt.next=elapsed+SGT_GAP;
  const r=SGT_TURNED[b];sgtSay(win,SGT_TURN[a][b],'smile');sgtSay(lose,r[Math.floor(Math.random()*r.length)],'serious')}}
function sgtShow(l){const q=sgOf(l.t);if(!q||OUT[l.t])return false;const d=SHOGUN[q.id];sgtEl.textContent='';const b=document.createElement('b'),p=document.createElement('span');b.textContent=d.name;p.textContent=l.s;sgtEl.append(b,p);
 sgtEl.style.setProperty('--sg',NT>2?tc(l.t).mark:d.col);sgtEl.classList.toggle('foe',l.t>0);sgtEl.style.animation='none';void sgtEl.offsetWidth;sgtEl.style.animation='';sgEv(l.t,l.face,sgtTime(l.s)*1000,2);return true}
// 話している人の顔の真下に置く。占領の警告やイベントの表示が顔の下に出ている時は、そのさらに下
function sgtPlace(){const f=document.querySelector(`#sgFace [data-t="${sgt.cur.t}"]`);if(!f)return;const r=f.getBoundingClientRect(),all=document.getElementById('sgFace').getBoundingClientRect();
 let top=all.bottom+9;const w=sgtEl.offsetWidth,left=clamp(all.left,8,Math.max(8,innerWidth-w-8));for(const c of['capBtn','evBtn'].map(i=>document.getElementById(i)).filter(e=>e&&e.style.display==='flex').map(e=>e.getBoundingClientRect()).sort((a,b)=>a.top-b.top))if(c.left<left+w&&c.right>left&&c.top<top+sgtEl.offsetHeight&&c.bottom>top-9)top=c.bottom+9;
 sgtEl.style.left=Math.round(left)+'px';sgtEl.style.top=Math.round(top)+'px';sgtEl.style.setProperty('--tail',Math.round(clamp(r.left+r.width/2-left-6,8,w-20))+'px')}
function sgtTick(dt){
 if(!running||tut||training||!sgOf(0)){if(sgt.on||sgt.cur)sgtReset();return}
 if(!sgt.on)sgtStart();
 if(sgt.open)sgtTurnCheck();
 // メニュー・生産画面・一時停止・カットインの間は隠して待つ（続きは戻ってから）
 const hold=paused||panel.style.display!=='none'||document.getElementById('sgBanner').style.display==='block';
 if(hold){sgtHide();return}
 if((sgt.left-=dt)<=0){sgt.cur=null;if(!sgt.open){if(net.role==='guest'&&!units.length){sgt.left=.3;return}sgtOpening()}while(sgt.q.length&&!sgt.cur){const l=sgt.q.shift();if(sgtShow(l)){sgt.cur=l;sgt.left=sgtTime(l.s)}}if(!sgt.cur){sgt.left=0;sgtHide();return}sgt.pos=0}
 if(!sgt.cur)return;
 if(sgtEl.style.display!=='block'){sgtEl.style.display='block';sgt.pos=0}
 if((sgt.pos-=dt)<=0){sgt.pos=.2;for(const e of document.querySelectorAll('#sgFace .fc'))e.classList.toggle('talk',+e.dataset.t===sgt.cur.t);sgtPlace()}}
// 1試合の中では同じセリフになるように、試合時間から選ぶ
const sgtPick=a=>Array.isArray(a)?a[Math.floor(elapsed*10)%a.length]:a||'';
{const c=document.createElement('style');c.textContent=`
#sgTalk{position:absolute;display:none;z-index:4;pointer-events:none;box-sizing:border-box;width:max-content;max-width:min(330px,calc(100vw - 16px));padding:6px 12px 8px;border-radius:10px;border:2px solid var(--sg);background:#10191ff0;color:#fff;font-size:15px;line-height:1.4;box-shadow:0 3px 10px #000a;animation:sgtIn .22s ease-out}
#sgTalk::before{content:'';position:absolute;left:var(--tail,20px);top:-8px;border:6px solid transparent;border-top:0;border-bottom:7px solid var(--sg)}
#sgTalk b{display:block;font-size:11px;line-height:1.3;color:var(--sg)}
#sgTalk.foe{background:#241414f0}
#sgFace .fc.talk{box-shadow:0 0 0 2px #fff,0 0 12px var(--sg)}
@keyframes sgtIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@media(max-height:480px),(max-width:600px){#sgTalk{font-size:14px;padding:5px 10px 6px;max-width:min(290px,calc(100vw - 16px))}}
@media(prefers-reduced-motion:reduce){#sgTalk{animation:none}}`;document.head.appendChild(c)}

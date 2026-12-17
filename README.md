# アミノ酸がつながる池

動くページ: https://oa-yk.github.io/amino-acid-pond/

アミノ酸が水の中でつながって鎖になる反応を、文献の反応速度の値を入れて動かす模型です。乾湿、温度、pH、流れ、雷、塩と銅、粘土、火山ガスといった条件を変えると、鎖の長さが何倍変わるかを見られます。

これは「生命の起源で鎖が伸びた条件を突き止めた」ものではありません。条件を動かしたときに何が効くかを手元で確かめるための道具です。実験と合わない点が3つあり、下に書いています。

## 何が入っているか

| 場所 | 中身 |
|---|---|
| `index.html` | 動くページ本体。ブラウザで開くだけで動きます(フォントの読み込みだけネットを使います) |
| `pond/` | ページと同じ計算コードを node で動かすためのもの。`core.js` が粒の反応と動き、`upcalc.js` が上流(雷・火山から池まで)の式、`ui.js` と `up.js` が画面 |
| `pond/derive.js` | 条件を1つずつ端から端まで動かして、平均の長さが何倍変わるかを出します。出力は `pond/derive-results.txt` |
| `conditions/` | 鎖が長さNまで伸びる条件の式と、実験との照合。説明は `conditions/RESULTS.md`、値の出典は `conditions/SOURCES.md` |

## 動かし方

- ページ: `index.html` をブラウザで開きます。
- 効く順の計算: `node pond/derive.js`
- 式と照合: `conditions/` の中で `python3 theory.py`、`python3 check_growth_scission.py`、`python3 compare_experiments.py`、`python3 sensitivity.py`。numpy と scipy が要ります。出力は `conditions/results/` に書かれます。

## 分かったこと

鎖が平均の長さNに届くには、「つながる勢い」と「結合1本が切れる勢い」の比 Λ が

    Λ ≥ N(N−1)

を満たす必要があります。エネルギーを入れない平衡でも、活性化したアミノ酸で押し込む場合でも同じ形でした。長さを2倍にするには、勢いを4倍にしなければなりません。

一番伸びる組み合わせ(乾湿のくり返し、乾く時130℃、濡れる時25℃、pH10、水の入れ替わり1年)でも、式で出した平均の長さは約7.4個です。そこから条件を1つだけ端から端まで動かしたときの倍率は次の通りでした(`pond/derive-results.txt`)。ただの池から始めると、どれを1つ動かしてもほぼ1倍で、効くのは組み合わせたときだけです。

| 条件 | 倍率 |
|---|---|
| 乾く時の温度(130℃前後が有利) | 約10 |
| 乾かすかどうか | 約7.4 |
| 流れの速さ(ゆっくりが有利) | 約7.2 |
| pH(10付近が有利) | 約7.2 |
| 濡れる時の温度(冷えている方が有利) | 約5.4 |
| 雷の量(材料が薄い間だけ効く) | 約3.7 |
| 1回に乾いている時間 | 約2.6 |
| 塩と銅、粘土、火山ガス | ほぼ1 |

この順位は、乾湿のくり返しの実験(Rodriguez-Garcia ら 2015 など)がすでに示している傾向とほぼ同じで、新しい主張ではありません。

## 実験と合わない3点

1. **乾いている間の速さ:** Rodriguez-Garcia ら(2015)の実験では、130℃・pH9.8で15時間乾かすとアミノ酸の約半分がつながりました。この模型は溶液中の速さから外挿しているため、同じ時間で進むのは置いた値の範囲で1〜26%です。実測の半分に届きません。
2. **鎖の長さの分布:** 同じ実験では3個以上の鎖が多数でしたが、模型では大半が2個組になります。
3. **銅を入れた熱水:** Imai ら(1999)は銅を加えた250℃の熱水で6個の鎖を見ていますが、平衡の計算では6個組の割合が1e-12以下で、説明できません。

## 値の区別

実験で測られた値、そこから計算した値、置いた値(仮定)を分けています。詳しくは `conditions/SOURCES.md` と、ページ下部の「この模型で本当のことと、置いたこと」にあります。主なものは次の通りです。

- **実測:** 結合が水で切れる速さ(Radzicka と Wolfenden 1996)、pH10で切れる速さが中性の6倍(Sun ら 2020)、つながる反応の平衡定数(Kitadai 2014)
- **当てはめ:** 活性化したアミノ酸がつながる速さと壊れる速さの比 300 /M(NASA 1997 の溶液実験に合わせた値)
- **置いた値:** 乾いた膜の濃さ 20 M、空気の湿り気 20%、端が輪になって外れる反応の速さ(中性で速く pH10 でほぼ止まる、という傾向だけが実測)、塩と銅の効果、雷のときの川のアミノ酸の濃さなど

## 見立て(確かめていないこと)

鎖を伸ばす条件と、鎖の写しを増やす条件は逆向きでした。鎖は乾いて濃い場所で伸び、写しは濡れて薄く、エネルギーの入る場所で増えます。両方が要るなら、乾きと湿りが交互に来る流れのある場所が候補になります。これは式と模型から出した見立てで、確かめた結果ではありません。

## 扱っていないこと

- アミノ酸の並び方、折りたたまれて働く形になるか、左右の型(L体)がそろう理由
- 端が輪になる反応、銅などの金属、鉱物の表面での反応の速さの実測値
- 画面の粒の動きは本物の分子運動ではありません。反応どうしの速さの比だけを保って、時間を縮めています。粒は完全には混ざらないので、粒の池の平均長は式より短めに出ます(130℃・pH10で式が約7個、粒の池は3〜4個)

---

## English summary

Interactive page: https://oa-yk.github.io/amino-acid-pond/

An interactive model of amino acids joining into chains in water, driven by literature rate constants. You can change drying, temperature, pH, flow, lightning supply, salt/copper, clay and volcanic gas, and see how much each changes the mean chain length.

It is a tool for exploring which conditions matter, not a claim about how chains actually formed. The core result is that reaching mean length N needs a growth-to-scission ratio of at least N(N−1). The ranking of conditions (drying, heat around 130 °C, pH ~10 matter most) matches what wet-dry cycling experiments already show.

Three known mismatches with experiment: (1) the reaction during drying runs at less than half the measured rate, (2) the chain-length distribution is dominated by dimers, unlike experiment, and (3) the hexamer formed with copper at 250 °C (Imai et al. 1999) is not explained. Measured, derived and assumed values are separated in `conditions/SOURCES.md`. The page text is in Japanese.

## ライセンス

MIT License(`LICENSE` を参照)。

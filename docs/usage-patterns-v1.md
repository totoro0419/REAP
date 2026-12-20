# REAP 重要語法・構文 v1 制作記録

2026-12-20 JST。main 2e3e93d57f1a4258849cc2f09499d61c59c9e802 から content/usage-patterns-v1 を作成。データ・検証・仕様を揃えた保存点は [8596e71](https://github.com/totoro0419/REAP/commit/8596e711873a0337f3b473edb107fa5e9a139471)。この記録を含む最新コミットは [ブランチ履歴の先頭](https://github.com/totoro0419/REAP/commits/content/usage-patterns-v1/) で確認できる。

## 選定・制作結果

|原本範囲|選定済み|収録語|採用なし|主見出し語側の解説|
|---|---:|---:|---:|---:|
|Standard 1〜2300|2,300|1,340|960|1,459|
|Basic 1〜716|716|476|240|614|
|計|3,016|1,816|1,200|2,073|

27語34件の試作を正式データに含めた。解説単位で集計し、同じ解説内で比較する型や活用形は別件に数えない。解説の平均は63.3文字。複数見出し語から共有する解説は48件、見出し語と解説の対応は延べ2,125組。収録語には共有先だけを持つ語も含む。例えば borrow と lend は同じ貸し借りの向きを一項目で比較する。原本に独立項目のない advice は piece、difficulty は have から引ける。FALSE、TRUE、afterward(s)、on behalf of ～ 等の原表記は維持。

## 検証と留保

- node scripts/check-usage.mjs で原本順・件数・番号・ID・綴り、必須値、品詞、状態、同一ID、解説と型全体の重複、共有先、索引からの参照と逆引きの一致を確認。未処理・参照切れは0。別コピーで語法ID不正、対象ID不正、解説欠落、参照切れ、選定状態不一致、共有先不正、型重複を個別に混入し、7件とも検出。
- 制作時の個別判断に加え、未採用語、重なる型、断定、地域差を重点確認。提案と事実判断の suggest / insist、動作と状態、可算性、節と不定詞の選択などを見直した。各型の部分一致は視点の異なる比較にも現れるので一律には落とさない。辞書見出しの再調査や第三者による全件校閲は行っていない。重要性の選定や近い意味の重なりには編集判断を含む。
- 確認資料の例は Cambridge の [suggest](https://dictionary.cambridge.org/grammar/british-grammar/word-patterns-suggest)、[prefer](https://dictionary.cambridge.org/ja/grammar/british-grammar/prefer)、[write](https://dictionary.cambridge.org/us/dictionary/english/write)、[used to](https://dictionary.cambridge.org/grammar/british-grammar/used-to)、[propose](https://dictionary.cambridge.org/dictionary/english/propose)、[late / lately](https://dictionary.cambridge.org/us/grammar/british-grammar/late-or-lately)、[lie / lay](https://dictionary.cambridge.org/grammar/british-grammar/lie-lay)、[data](https://dictionary.cambridge.org/dictionary/english/data)。照合した論点の参照先であり、全項目の出典を意味しない。
- 今回の選定・執筆範囲で判明している保留はなし。既存の例文やコアの状態は変更していない。例文に実例があるか、どの出現を採るべきかは未判定。

## 次工程

1. [仕様書第12節](SPECIFICATION.md) に従い両帳の解説を id で引く。索引の usageIds から候補を得る。例として main:308 → u:main:308:1。原本の番号以外に並び順を結合キーとして使わない。
2. pattern を正規表現として直に実行しない。活用・受動・挿入・代名詞の位置・省略を考慮して候補を絞り、前置詞や動作主、語義を確認する。例として basic:276 では中止と目的の対比が u:basic:276:1、行動の阻止が u:basic:276:2。文字列 stop だけでは決めない。
3. 例文原本の語ID＋key と語法IDの多対多対応を独立して保持する。既存の fingerprint を変更検出に利用し、本文変更時は文字範囲も再確認する。離れた箇所を含む複数区間に対応させ、開始・終了規約と文字単位は紐付け工程で統一する。例が見つからない場合も誤った用例で代用しない。
4. 今回は対応表・ハイライト・例文追加・アプリ変更・公開・mainへのマージを実施していない。

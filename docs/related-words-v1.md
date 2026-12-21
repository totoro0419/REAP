# 関連語 v1

基点は content/usage-audit-v1 の d01427481f280e63b497b9bccc86641572b8403c。直前の 4b36c6d9 が核統合。作業開始時の gh-pages の release.json は build 2b65771b3f72。公開用データやUIには変更なし。

## 読み方

data/related/ のUTF-8 JSON配列を使用する。順番に依存せずIDで結合する。

- entries.json は原本順。id と headword は原本と一致。forms が品詞違い、derivatives が派生語。各項目の pos は関連語の品詞、gloss は訳の配列。to は main:N、basic:N または ext: で始まるID。to を省いた forms は見出し語自体の別品詞であり、リンクを作らない。context は品詞や語義のつながりを補う任意の短い説明で、既存の核を書き換えない。sourceCore は多義語の見出し側の cores 内のID。
- external.json は未収録語の id、word、image。正式見出し語には加えない。正式語の綴りは entries、核は data/core の同一IDの cores を使う。複数系統のある語では比較文、訳、scope などから該当する意味を選ぶ。曖昧な場合に先頭の核だけを機械的に表示しない。
- synonyms.json と antonyms.json は a、b を端点とする共有ペア。pos は a から見た b の品詞（複数なら連記）。逆向きで品詞が違う場合は reversePos を使う。coreIds は端点IDごとの核ID、sense は語義を絞る短い補足。いずれも必要な場合のみ。show に含まれるIDだけに掲載し、反対側のIDから表示語を引く。contrast はどちらから読んでも同じ使い分け。scope は対義の内部語義情報。別カテゴリの gloss は混ぜない。派生語と対義語の兼用時も語IDは共通。参照先を再帰的に展開しない。
- 品詞は名・動・形・副・前・接・代・間・助・数・限・冠。間は間投詞、助は助動詞、限は限定詞。空配列は該当カテゴリの採用なし。対比だけ採った見出しもあるため、掲載有無は show も照合する。

## 制作と検証

1. リポジトリ直下で python3 scripts/related_index.py を実行すると、原本、例文、核のID・表記を照合した TSV が得られる。--candidates で既存の別品詞と綴りの近い収録語を抽出できる。候補は採用根拠にはしない。
2. 語義に即して本文を執筆し、既存IDへの置換と外部語の共通化を行う。同じペアの逆向きの掲載は show にまとめる。編集時はJSONを直接更新する。外部辞書の定義文や例文は収録しない。
3. python3 scripts/check-related.py で全件検証。既存IDへの参照数は同綴りの別品詞を除き、両側に表示するペアは方向ごとに計上する。ユニーク数はその参照先の異なり数。品詞違い・派生語の件数は見出し語、対象語、品詞の組で数える。外部核は外部ID単位。
4. 整合性検査は語義や自然さの保証にはならない。特に多義語、専門性や地域差、綴りが似た別語、慣用的な語法を編集時に確認する。

## 重点確認と既存教材の留意点

- 試作時の Standard 1〜100 は品詞違い354件、派生語111件、類義語84ペア、対義語21ペア。後続の補完と共通化の前の値。例として agreement は basic:530 を参照し、agree からのつながりを context で補った。hurt と injure は一つの比較を両方向から表示する。
- tear の「裂く」と「涙」、lie の「横たわる」と「うそ」、light の「光」と「軽さ」、bank の「岸」と「銀行」などで語義の対応を確認。既存の各核は変更していない。すべての多義語に核IDを指定したわけではない。
- 元の data/examples で main:1999 allegedly は副詞として使われる3例の pos が adjective。main:1801 misleading の senses は mislead の動詞用法（vt、vi）で、形容詞の独立用法はここにない。関連語の判断にはこの品詞ラベルをそのまま転用しなかった。既存例文の修正は別途検討。
- 訳語「未完成の」（unfinished）を未執筆と誤認しないよう検査を修正。millennium からの millennial は形容詞と世代を表す名詞を同じカテゴリで扱う。import と export の対義は動詞と名詞で共有。
- 外部語の実在性や全品詞の網羅性について、全項目を辞書と再照合したものではない。特に低頻度の形、語義が分かれる同綴り語、対比の文体差は追加検討の余地がある。
- 規則形の存在について [communicatively](https://dictionary.cambridge.org/dictionary/english/communicatively)、[informatively](https://dictionary.cambridge.org/us/dictionary/english/informatively)、[argumentatively](https://dictionary.cambridge.org/dictionary/english/argumentatively)、[blamelessly](https://www.collinsdictionary.com/dictionary/english/blamelessly) などを重点照合。本文は独自に執筆。
- 既存の senses から抽出した品詞では、main:2143 deterrent は形容詞のみ、main:2178 congestion は動詞のみ、main:2235 future-oriented は空。名詞 deterrent や congestion の関連語、形容詞 future-oriented の比較を今回収録した。例文側の品詞と収録範囲は再確認候補。

## 最終記録

全体の制作・検査状態と集計は status.json で管理する。Standard 2,300語とBasic 716語を対象に、品詞違い8,525件（うち同綴り1,857件）、派生語2,438件、類義語2,149組（2,598表示）、対義語770組（928表示）。外部核8,144件。既存IDへの参照は2,992回、異なる参照先は1,619語。UniqueByPos は見出し側の違いを除いた対象IDと品詞の組数。集計を更新する場合は status.json も更新する。

全3,016語を原本順に照合し、参照、重複、訳語、品詞、共有ペア、語義指定、集計値の自動検証を通過。tissue、forehead、lung、reef、mosquito、dementia、placebo、kidney は今回の選定では掲載なし。関連語が存在しないことを意味しない。UI未統合、未公開。

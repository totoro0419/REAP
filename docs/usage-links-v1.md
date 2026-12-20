# 既存例文と重要語法の照合 v1

2026-12-20 JST。content/usage-patterns-v1 の 3a59b8e50c9b3ed38131a834665873c03138ecdf を起点とした。8596e71 後の制作記録を含む。初回の対応表保存点は 194dac1a80fee7379c64e69938ef99e6c0e53bfe。再検査後の表・スクリプトは [作業ブランチ](https://github.com/totoro0419/REAP/tree/content/usage-links-v1) の先頭を参照。

## 対象と再検証

基準ブランチには例文原本がない。content/core-interpretation-v1 の 9c54fcc6e28f38dcea173bcfbe6f48d9b1f7a2d2 と implementation/reader の 4f977658d7ba7f300b5276e63a26adec2ffc2889 で data/examples の Git ツリーは同一（dae247dfc3d227ae9a34840bc1224bd2395cf791）。reader と同じく exampleStatus が draft の7例を除外。原本は複製せず、[仕様第13節](SPECIFICATION.md) の規約で結合した。

Node.js 24、Git、Bash、tar で検証。以下はリポジトリ直下で実行する。

- bash scripts/with-usage-examples.sh で全検証。data/examples がないときだけ固定版を一時展開する。Git に対象版がなければ origin から取得する。別の原本は REAP_EXAMPLES に main と basic の親ディレクトリを指定する。
- 原本配置済みなら node scripts/check-usage-links.mjs でも同じ。--stats は再集計用で、保存済み集計との比較のみ省略する。更新時は差分を確認してから summary.json に反映する。
- bash scripts/with-usage-examples.sh scripts/find-usage-links.mjs basic:276 --marked で確定位置を確認。語法IDでも抽出できる。無指定の表示モードでは固定語・活用候補と保存済みの例を表示する。--all で語内を絞り込まずに再探索できる。--gaps で不足のある解説に限定する。候補表示は編集補助で、意味判定やデータ上書きはしない。

## 集計

|指標|結果|
|---|---:|
|公開対象の原本例数 / 索引対象の例数|38,823 / 27,757|
|対象語 / 解説 / 共有解説|1,816 / 2,073 / 48|
|索引の組 / 1例以上が対応した組|2,125 / 2,057|
|完全 / 一部 / なし / 保留|1,373 / 643 / 57 / 0|
|例文実数 / 例文と解説の組|6,061 / 6,086|
|複数解説を持つ例 / 離れた区間を持つ組|25 / 1,307|
|実例のある型 / うち補完が必要 / 独立補完不要|3,810 / 15 / 74|
|不足型（解説別） / 同一表記をまとめた数|798 / 796|

[不足一覧](../data/usage-links/gaps.json) は700解説。1不足型につき1例を準備するなら約800例が初期見積もり。do A harm と set A on fire はそれぞれ異なる解説・索引に2件ずつある。同じ表記でも別の見出し語から参照可能か確認する。複数型の同時補完、他の見出し語の実例の再利用や編集判断で必要数は変わる。新規例文は未制作。

## 照合と検査

索引の逆引きで範囲を限定し、比較型ごとに固定語や屈折形で候補を抽出。stop、prevent、remember、provide などで先行確認し、語法別に担当範囲を分けて候補を判定。語順や活用、主語と目的語、前置詞の係り先、補完用法のラベルを照合し、必要に応じて除外候補や語内全文を再確認した。索引外の偶発的な出現は探索していない。

- provide for his family は直接目的語がないので provide B for A から除外。stop doing、stop to do、stop A from doing は区別し、英国用法の from 省略は阻止の解説に含めた。turn the heating down は分離し、機器が主語の turns on は他動詞型から除外。
- convenient for 人だけの例では it is convenient for A to do が揃ったことにしない。similar to と similar in が別例にある場合も併用形を不足に残した。look forward to doing だけでは名詞の型を埋めない。
- 抽出後は区間の英文を再表示し、比較、受動、分離、疑問文、省略、可算性、例なし等を重点確認。a piece of advice の範囲を修正。補完例のラベルも再照合し、疑問文の stand for、all but two、比較の in relation to などを追加した。
- 検証は原本・索引・型・重複・文字境界・指紋・不足一覧・集計の照合。検証用コピーで誤キー、指紋破損、異なる語ID、空区間、単語の分断、範囲外、重なり、重複、理由のない保留、欠落、誤状態、末尾空白の12件を拒否。機械検証は意味上の全件無誤や検索漏れゼロを保証しない。

## 引き継ぎ

- main:1861 mw/1/adjective/2b/1 は地域が主語。解説は成分を主語にした abundant in を例示するため、現状は紐付けを見送った。両方の主語の扱いを検討する。
- main:1030 mw/1/adjective/—/1 の形容詞 dedicate は現代教材での採用を再確認。basic:66 mw/1/conjunction/2/1 は would prefer … than … の自然さと rather の要否を再確認。いずれも原文は変更していない。
- 追加制作前に不足型を確認し、例の追加後は core と同じキー・指紋を再計算する。UI、公開、main への統合は未実施。

# REAP 例文制作進捗

Standard 2300/2300 語。辞書対応 19487、補完 3205、計 22692 組。省略 1967。verified 2293 語、draft 7 語。
Basic 716/716 語。辞書対応 11503、補完 4635、計 16138 組。省略 1139。verified 716 語、draft 0 語。
合計 3016 語、38830 組。未制作 0 語。再確認対象 7 語。全件構造検査合格。
JSONから集計。構造検査と意味検証は別。node scripts/check-examples.mjs data/examples/{main,basic}/*.json --complete で再検証済み。

## 前回の確認範囲（be572a5 時点）

- 起点 444567f6f382bbe4326b16823b341e5a26fc4f6f。Basic 570〜716の147語に1,817組を収録。既存範囲の修正を含む全体の純増は2,032組。
- 起点のdraft 879語のうち869語を解消。残る10語は起点でもdraft。次はmain:41から下記の語義だけを再開する。仮例は検証済みの教材として扱わない。main:2235だけは辞書対応例がなく、補完例のみ。
- 辞書対応30,990組、補完7,840組、計38,830組。省略3,106件。集計にはdraftを含む。検証対象の教材最終変更はbc2e8af6e92e0ca3410a1345330f4827c4a49281。
- 645ファイルに対する全件検査で原本との対応、欠落・重複、構造、語義ラベル、対訳の有無、省略理由、状態を確認。語義の意味・対象語の使い方は新規と疑義のある箇所を中心に確認し、全英文の再審査は行っていない。
- 既取得の辞書本文と項目数も照合し、fireの形容詞、as・markの項目番号、活用形や異綴りなどを修正。正規化後の英文重複は0。英字とアポストロフィで分けた6語以上の文で1語だけ違う組を抽出し、同じ場面の反復を中心に23組の対訳を書き換えた。残る136組はすべて別の見出し語間で、同一の型は最大2文。類似の全件を誤りとはみなしていない。

## 追加照合（2026-12-19）

10語を再確認。例文数は維持。全件の構造検査を再実行した。全38,830組の意味を再審査したものではない。

- [total](https://www.merriam-webster.com/dictionary/total) 第4項。副詞の実例欄で期間の後置用法を確認。形容詞の前に置く仮例を修正。
- [stem](https://www.merriam-webster.com/dictionary/stem) 第4項自動詞1・1.also は [歴史辞典](https://wehd.com/89/Stem_v2.html) 3b（1899年、前進に抵抗する）と5b（1844年、出血が止まる）に沿った作例。第5項名詞1は [Scottish National Dictionary](https://www.dsl.ac.uk/entry/snd/stem_n1) にある石の堰。いずれも使用域を usageNote に記録。
- [soul](https://www.merriam-webster.com/dictionary/soul) 名詞8eは [Routledge Dictionary of Modern American Slang and Unconventional English](https://can-ada.net/wp-content/uploads/2020/05/dictionary-of-modern-american-slang-and-unconventional-english.pdf#page=929) の soul 名詞2（米国、1968年）と照合。呼びかけを模した仮例を避け、当時の語の使い方を説明する独自の文に変更。実在人物の発言の引用ではない。
- future-oriented は [国連資料](https://www.un.org/sites/un2.un.org/files/soft-dfg-rev2-explanation-of-concepts.pdf) と [oriented](https://www.merriam-webster.com/dictionary/oriented)・[future](https://www.merriam-webster.com/dictionary/future) を照合。独立した辞書番号は付与していない。
- 残る6語の7例はMWの定義と仮例の自然さを区別し、該当する senses 要素に exampleStatus: draft を付与。検証済みの模範例として扱わない。[account の歴史的な他動詞用法](https://wehd.com/1/Account_v.html) は分析する意味の直接の裏付けにならず、[transfer の歴史的な用例](https://wehd.com/96/Transfer_v.html) でも移転と変化を区別できない。relevant の dated 表示だけでは廃語と判断しない。

## 再確認する語義（Standard）

- main:41 manage 第1項 自動詞2b。事業などが遂行可能という意味での自然な主語・構文を確認できず。船の扱いやすさを述べる既存案は仮。
- main:831 account 第2項 他動詞2。分析する意味で目的語を直接取る実例を特定できず。名詞4b・6bは再照合済み。
- main:897 transfer 第1項 他動詞1c。変化の意味はMWで確認。transfer A into B は移動・移し替え以外の自然な実例が不足。
- main:1114 relevant 形容詞2。datedだけで省略せず比例を明示する仮例を収録。関連性の意味と区別できる同時代の実例が必要。
- main:1556 random 第3項 副詞。MWに独立項目あり。詩的な単独使用の実例が不足。
- main:2224 imperial 名詞2・4。専門限定の根拠がないため省略を撤回。皇帝および並外れた大きさのものを指す一般名詞としての自然な実例は未確認。形容詞3aは再照合済み。
- main:2235 future-oriented 複合形容詞の使用は確認済み。MW独立項目の有無と語義番号だけ未確認。補完例のみ。

## 再確認する語義（Basic）

なし。

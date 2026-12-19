# REAP 例文制作進捗

Standard 2300/2300 語。辞書対応 19487、補完 3205、計 22692 組。省略 1967。verified 2290 語、draft 10 語。
Basic 716/716 語。辞書対応 11503、補完 4635、計 16138 組。省略 1139。verified 716 語、draft 0 語。
合計 3016 語、38830 組。未制作 0 語。再確認対象 10 語。全件構造検査合格。
JSONから集計。構造検査と意味検証は別。node scripts/check-examples.mjs data/examples/{main,basic}/*.json --complete で再検証済み。

## 再確認する語義（Standard）

- main:41 manage 第1項 自動詞2b。事業などが遂行可能という意味での自然な主語・構文を確認できず。船の扱いやすさを述べる既存案は仮。
- main:831 account 第2項 他動詞2。分析する意味で目的語を直接取る実例を特定できず。名詞4b・6bは再照合済み。
- main:897 transfer 第1項 他動詞1c。変化の意味はMWで確認。transfer A into B は移動・移し替え以外の自然な実例が不足。
- main:985 total 第4項 副詞。MWに語義あり。単独での使用域と自然な共起語を確認できず。校正例に変更。
- main:1114 relevant 形容詞2。datedだけで省略せず比例を明示する仮例を収録。関連性の意味と区別できる同時代の実例が必要。
- main:1342 soul 名詞8e。8b・8dは文脈を確認。soul単独でsoul brotherを表す実例と使用域が未確定。
- main:1376 stem 第4項 自動詞1と第5項 名詞1。再帰形を取り除き、省略していた堰の仮例も追加。両方とも実際の用例での裏付けが必要。第1項4.alsoは再照合済み。
- main:1556 random 第3項 副詞。MWに独立項目あり。詩的な単独使用の実例が不足。
- main:2224 imperial 名詞2・4。専門限定の根拠がないため省略を撤回。皇帝および並外れた大きさのものを指す一般名詞としての自然な実例は未確認。形容詞3aは再照合済み。
- main:2235 future-oriented MWのハイフン形・空白形とも本文取得不可、サイト内検索該当なし。https://www.merriam-webster.com/dictionary/oriented と https://www.merriam-webster.com/dictionary/future を参照。独立項目の有無・語義番号未確認、補完例のみ。

## 再確認する語義（Basic）


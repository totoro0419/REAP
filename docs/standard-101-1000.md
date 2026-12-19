# REAP 例文制作進捗

Standard 2300/2300 語。辞書対応 19483、補完 3199、計 22682 組。省略 1971。verified 2288 語、draft 12 語。
Basic 716/716 語。辞書対応 11503、補完 4635、計 16138 組。省略 1139。verified 715 語、draft 1 語。
合計 3016 語、38820 組。未制作 0 語。再確認対象 13 語。全件構造検査合格。
JSONから集計。構造検査と意味検証は別。node scripts/check-examples.mjs data/examples/{main,basic}/*.json --complete で再検証済み。

## 再確認する語義（Standard）

- main:41 manage 1 vi 2b 操作可能性の用法
- main:353 mean 第3項3はMWで論理学限定の表示なし。省略を撤回し、仲介を表す文語の実例を再照合。
- main:831 account vt2と名詞4b・6bの語法を再確認
- main:897 transfer 他動詞1cの変化用法の自然な構文
- main:985 total 副詞totalの実例と使用域を再確認
- main:1114 relevant datedの2は古語指定ではないため採用可能な用例を要調査
- main:1172 uncover 自動詞1の自然な単独用例
- main:1342 soul 8b・8d・8eで単独のsoulがその意味になる自然な文脈と時代性を要確認
- main:1376 stem 第4項自動詞1は再帰形を避けた実例が必要。第5項1の省略可否と第1項4.alsoの用域を再確認
- main:1556 random 副詞単独の実例・文体を確認。randomlyと区別する
- main:2224 imperial 名詞2・4の地域性や専門性の根拠と形容詞3aの用例を確認。
- main:2235 future-oriented MWのハイフン形・空白形とも本文取得不可、サイト内検索該当なし。https://www.merriam-webster.com/dictionary/oriented と https://www.merriam-webster.com/dictionary/future を参照。独立項目の有無・語義番号未確認、補完例のみ。

## 再確認する語義（Basic）

- basic:556 touch 名詞9bの欠点そのものを表す用例と動詞11の確認

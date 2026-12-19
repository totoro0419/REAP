# REAP 例文制作進捗

Standard 2300/2300 語。辞書対応 19471、補完 3200、計 22671 組。省略 1972。verified 2280 語、draft 20 語。
Basic 716/716 語。辞書対応 11499、補完 4634、計 16133 組。省略 1137。verified 709 語、draft 7 語。
合計 3016 語、38804 組。未制作 0 語。再確認対象 27 語。全件構造検査合格。
JSONから集計。構造検査と意味検証は別。node scripts/check-examples.mjs data/examples/{main,basic}/*.json --complete で再検証済み。

## 再確認する語義（Standard）

- main:41 manage 1 vi 2b 操作可能性の用法
- main:353 mean 第3項3はMWで論理学限定の表示なし。省略を撤回し、仲介を表す文語の実例を再照合。
- main:831 account vt2と名詞4b・6bの語法を再確認
- main:897 transfer 他動詞1cの変化用法の自然な構文
- main:985 total 副詞totalの実例と使用域を再確認
- main:1114 relevant datedの2は古語指定ではないため採用可能な用例を要調査
- main:1172 uncover 自動詞1の自然な単独用例
- main:1289 tough 形容詞9の現代用例と省略可否を再確認
- main:1290 conventional 形容詞4の通用範囲を確認し省略判断を再検討
- main:1342 soul 8b・8d・8eで単独のsoulがその意味になる自然な文脈と時代性を要確認
- main:1376 stem 第4項自動詞1は再帰形を避けた実例が必要。第5項1の省略可否と第1項4.alsoの用域を再確認
- main:1477 initiative 形容詞の現代用例を確認。initialとの混同に注意
- main:1556 random 副詞単独の実例・文体を確認。randomlyと区別する
- main:1802 obscure 第3項で名詞と形容詞の名詞的用法を区別できる用例を確認
- main:2039 inflict 2はafflictとの混用とされやすい。現代の使用例と採否を再確認。
- main:2203 cue 第4項2と第5項1はqueue参照。通常の綴りを使用したのでcueの異綴りとしての掲載方法を確認。
- main:2224 imperial 名詞2・4の地域性や専門性の根拠と形容詞3aの用例を確認。
- main:2235 future-oriented MWのハイフン形・空白形とも本文取得不可、サイト内検索該当なし。https://www.merriam-webster.com/dictionary/oriented と https://www.merriam-webster.com/dictionary/future を参照。独立項目の有無・語義番号未確認、補完例のみ。
- main:2280 detrimental 第2項名詞の複数形・現代用例を確認。
- main:2286 crude 名詞一般義で粗糖をcrude単独で指す用例を再確認。

## 再確認する語義（Basic）

- basic:21 do 他動詞20bの単独例に変更。英国口語での頻度と自然さを追加照合。
- basic:25 but 接続詞1dのunless相当の用例と1eの非標準性を再確認。
- basic:27 by 形容詞1・2の独立した修飾例と複合語の区別、名詞の成句以外での使用域。
- basic:99 down 自動詞、形容詞5a、名詞5のdowner参照先と語域、名詞8の標準的表現との関係を再確認。
- basic:301 social 形容詞4cのformalと1cの区別、名詞2の自然な口語使用例。
- basic:342 sometimes 参照先 sometime 形容詞1の former も sometimes に使えるか確認。
- basic:556 touch 名詞9bの欠点そのものを表す用例と動詞11の確認

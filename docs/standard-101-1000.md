# REAP 例文制作進捗

Standard 2300/2300 語。辞書対応 19471、補完 3200、計 22671 組。省略 1972。verified 2280 語、draft 20 語。
Basic 716/716 語。辞書対応 11495、補完 4630、計 16125 組。省略 1140。verified 653 語、draft 63 語。
合計 3016 語、38796 組。未制作 0 語。再確認対象 83 語。全件構造検査合格。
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
- basic:570 blue 形容詞5・6と名詞4a・7の歴史的語域、名詞9の魚名の訳を再確認。
- basic:571 box 名詞1の親区分と4fの単独用例、第6項の比喩用法を再確認。
- basic:572 message 名詞2の現代の地域的な使用範囲。
- basic:575 push 名詞2・3cの語域と第3項の略称の採否。
- basic:576 baby 名詞3a・3bの時代性と呼びかけの自然さ。
- basic:580 reference 他動詞2の表形式に整理する用例と名詞1・3cの違い。
- basic:583 fly 他動詞2bの文語性と第4項1の複合語の扱い。
- basic:584 pattern 名詞5の布の単位、9の単独用法、自動詞の自然さ。
- basic:585 application 名詞5の薬剤そのものを表す自然な用例。
- basic:586 hot 形容詞8bと副詞2の自然さ、名詞1の使用域。
- basic:589 separate 他動詞3aの法的別居と形容詞1cの使用域。
- basic:590 central 形容詞5の中道と名詞2の用例。
- basic:591 anyway 副詞1の一語表記と通常のany wayの使い分け。
- basic:593 dog 名詞1b、形容詞2の自然さと名詞9の侮蔑表現の文脈。
- basic:596 oil 名詞4と自動詞の現代での使用域。
- basic:597 dress 他動詞2の調理以外の準備用例と形容詞2の現代の使用域。
- basic:599 science 第4義のScience単独の宗教名としての用法。
- basic:600 balance 自動詞3の現代での使用域。
- basic:606 dark 形容詞4a・6と他動詞の使用域。
- basic:608 daughter 名詞1cと2の現代用例。
- basic:609 post 第2項2cの登録対象、第3項2b(2)・2c・2dの地域用例、第4項自動詞2・3と第5項の語域。
- basic:610 newspaper 動詞の現代での使用頻度と語域。
- basic:611 conclusion 2bの現代での使用域、2dと1aの区別。
- basic:612 clock 名詞2の計器一般に使うclockの語域を再確認。
- basic:617 green 名詞2・5.especiallyと他動詞2の自然さ。
- basic:618 song 5b・5cの文脈と6bの使用域。
- basic:619 ring 第2項自動詞1a・1b・2と第3項他動詞4の自然さ。
- basic:625 screen 他動詞5bの映画化と上映の区別、1の保護の用法。
- basic:630 sister 3b.especiallyと6a・6bの語域。
- basic:631 rock 第1項自動詞2、第3項4a(2)と5b単独用法。
- basic:636 dollar 2aの歴史的呼称と3でマレーシア通貨を直接指す用例。
- basic:637 garden 名詞2cの固有名例と他動詞1・2の自然さ。
- basic:639 cross 名詞2a・8・9・11、他動詞5a(2)・5b、形容詞2a・6、前置詞と副詞の使用域。
- basic:641 weight 他動詞3a・3bのweighとの違いと2bの省略範囲、名詞3aの単位自体の例。
- basic:645 pound 第1項2dのlira参照先と第2項2の監禁の比喩。
- basic:646 magazine 名詞2・4bの現代での使用域。
- basic:647 shape 自動詞1と名詞6の用例・省略範囲。
- basic:650 smile 他動詞1の結果構文と名詞2の比喩表現。
- basic:651 communication 名詞2a・3b・3cの自然さと5の使用域。
- basic:654 herself 3の有力な女性一般と3.especiallyの女主人を区別する地域用例。
- basic:663 six 3aのチームそのものを指すsixの現代用例。
- basic:673 breath 4bの呼気による曇り自体と5・6の比喩。
- basic:686 bloody 形容詞1bの歴史的用例と4a・4bの区別。
- basic:691 dear 第1項2、第2項2、第5項の歴史的使用域と自然さ。
- basic:694 till 第4項1b・2bの使用域。
- basic:695 million 3のthe millionの現代での使用域。
- basic:698 straight 形容詞2c・6、第4項1a・1c・2aの自然さ。
- basic:701 unless 接続詞2と1の違い、前置詞の使用域。
- basic:703 text 名詞4・9の使用域と2cの楽譜そのものの例。
- basic:704 fairly 1・5の現代用例と6との曖昧さ。
- basic:706 noise 名詞6のジャンルと両自動詞の現代語域。
- basic:707 tea 5の俗語としての使用時期と語を説明する形の例文。
- basic:708 bag 名詞2a(1)と4a.alsoの範囲、他動詞1・5bの自然さ。
- basic:710 plus 形容詞2・3c、名詞2・4と前置詞2の自然さ。
- basic:711 quick 形容詞3と名詞2の品詞区別、形容詞4aの語域。
- basic:712 lady 5aの爵位別用例と5bの称号、4a・4bの語域。

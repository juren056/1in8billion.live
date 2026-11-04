from pathlib import Path
import json
base=Path('content/i18n')
en=json.loads((base/'en.json').read_text(encoding='utf8'))
keys='skip|navigation|language|music|sound|soft|start|resume|quick|full|mode|poem|intro|free|how|faqTitle|births|sources|dataIntro|dataMethod|fiction|independent|compare|aboutIntro|saving|saveText|sharing|shareText|fallback|codexIntro|passportIntro|empty|export|import|reset|copy|merge|replace|cancel|continue|next|hold|saved|contact|sourceYear|education'.split('|')
def save(locale,lines,steps,faq,privacy,terms):
 c=json.loads((base/(locale+'.json')).read_text(encoding='utf8'))
 vals=lines.strip().split('\n')
 assert len(vals)==len(keys),(locale,len(vals),len(keys))
 c.update(zip(keys,vals)); c['steps']=[x.split('~') for x in steps.strip().split('\n')]; c['faq']=[x.split('~') for x in faq.strip().split('\n')]; c['privacyText']=privacy.strip().split('\n'); c['termsText']=terms.strip().split('\n'); c['localeStatus']='translated-editorial-review-pending'
 (base/(locale+'.json')).write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
save('zh-tw', '''跳至主要內容
主要導覽
選擇語言
音樂
音效
柔和模式：減少動態並靜音
開始這段人生
繼續你的人生
快速體驗 · 約 3 分鐘
完整故事 · 約 30 分鐘
選擇故事節奏
你會在哪裡開始？
換一個出生地，許下一個願望，走過七個篇章。看看你的選擇，會為誰留下什麼。
免費、無須註冊。進度保存在這台裝置。
一段人生，七個篇章
開始之前
新生命從哪裡開始
資料來源與方法
這個版本會在 30 個精選國家與地區中抽選出生地，合計占 2023 年全球出生人數約 {coverage}%。抽選時，以這一組的出生人數重新計算權重；遊戲中的條件機率並不等同各地占全球出生人數的比例。
出生占比計算一年內出生的嬰兒，人口占比計算某個時間點仍在世的人。兩者回答不同問題；本遊戲採用出生人數，而非人口總數。
這是一部互動小說。一個國家不能概括一個人的生活；家庭、文化與機會在各地內部也有差異。虛構情節不是任何真人經歷的證據。
獨立遊戲，與 1in8b.life 無關。
比較不同遊戲
出生地是一個起點，不是人生的判決。此生結合有資料依據的抽選與原創虛構故事。你真正做過的選擇會被記住，結局也會回應這些選擇。
照自己的步調閱讀
每次決定後，只要瀏覽器儲存空間可用，進度便會自動保存在這個瀏覽器。完整故事提供篇章間的停留；快速體驗則走過七個核心時刻。你可以隨時離開，再回來接續。更換裝置或清除網站資料前，請先從人生護照匯出備份；沒有備份的本機紀錄無法復原。
分享同一個起點
挑戰連結包含一組短種子碼。同樣的有效種子碼會開啟相同的虛構人生；相同選擇可重現路徑，不同決定則可能帶來不同結局。連結不包含私人筆記、護照或瀏覽紀錄。完成後的人生海報在本機製作，不會上傳你的遊戲紀錄。
故事尚未翻譯為繁體中文，目前顯示完整英文故事。
每段完成的人生都會為圖鑑添上一種結局。尚未解鎖的頁面會留下提示。探索結局、熟悉的人、記憶絲線與出生地；提示是邀請你嘗試另一種選擇，不是對真實人生的保證。
人生護照收錄你在這台裝置完成的虛構故事。你可以匯出備份碼，也可以匯入其他瀏覽器的紀錄。確認預覽後，再決定合併或取代目前進度。
還沒有完成的人生。第一頁，留給你書寫。
匯出護照
匯入護照
清除所有進度
複製代碼
合併
取代
取消
繼續
下一章
按住以選擇
已儲存在這台裝置
聯絡我們
來源：UN DESA WPP 2024 · 2023 年出生人數
課堂模式：虛構故事與群體統計資料，可隨時暫停。''','''出生~依據聯合國資料，在 30 個精選出生地間抽選。故事沒有預定好的結局。
選擇重要的事~許下一個願望，讀一段故事，認識會記住你的人。先前的選擇也許會在未來回響。
帶走一點記憶~完成故事以收集結局與記憶絲線。人生護照可以匯出，帶到另一個瀏覽器。''','''需要付費嗎？~不需要。遊玩、收集結局及匯出進度都免費，無須註冊或付款。
一段人生需要多久？~快速體驗約三分鐘；完整故事約三十分鐘，依閱讀速度而定。你可以暫停並回來繼續。
資料是真的嗎？~出生抽選採用聯合國 WPP 2024 的 2023 年資料。人物與故事都是虛構，並非對你的預測。
可以選擇出生地嗎？~國家挑戰連結可指定精選出生地之一；其他情況則依出生人數權重抽選。
進度儲存在哪裡？~只在這台裝置的這個瀏覽器。用護照備份碼轉移；清除網站資料會刪除本機紀錄。
需要帳號嗎？~不需要。沒有登入、公開個人頁面或遊戲進度伺服器。請自行保存備份碼。''','''遊戲進度只保存在此瀏覽器的 cisheng.v1；音效偏好另存於 cisheng:audio-v2。我們不建立遊戲帳號，也不上傳遊戲進度。匯出碼包含虛構遊戲紀錄，請自行妥善保存。清除瀏覽器資料會刪除本機紀錄。
網站使用 Google Analytics 4（G-NKD2PNDL3P）分析使用情況，並使用 Microsoft Clarity（z10y02dkut）分析互動、熱圖與工作階段重播。供應商可能處理 Cookie、裝置與網路資訊。私人故事文字、筆記及匯入匯出碼會在 Clarity 中遮罩。請勿輸入個人或敏感資料。
Google AdSense（ca-pub-2031710024449901）可能顯示廣告。我們尊重既有的拒絕設定、Global Privacy Control 以及伺服器回傳的地區政策。非個人化廣告並不表示無 Cookie。在要求認證 CMP 的地區，完成設定驗證前不投放廣告；法律頁面不載入廣告 SDK。
廣告供應商可能使用 IP 位址、裝置資訊、Cookie 與互動資料進行投放、衡量及防詐騙。你可以在此調整瀏覽器廣告偏好。問題請寄至 support@1in8billion.live。Google 與 Microsoft 適用其各自的隱私政策；瀏覽器設定及所在地規則也會影響資料處理。''','''此生是免費的虛構瀏覽器遊戲，供個人娛樂與思考。人物、選擇及結局不預測真人的健康、收入、關係或壽命。各國出生資料只描述群體的起點分布，不衡量人的價值。
網站沒有遊戲帳號。你須自行保存護照備份碼與瀏覽器資料。瀏覽器可能無法儲存或自行清除資料；我們無法復原僅保存在你裝置上的進度。匯入前請確認預覽，再選擇合併或取代。
請尊重網站與他人。不得用來騷擾、傳播違法內容，或將虛構故事冒充真人傳記。故事可能涉及失落、疾病及困難抉擇。柔和模式會減少動態並靜音；你可隨時停止。
軟體包含 MIT 授權元件，可從頁尾查閱授權。統計資料適用原供應商授權。外部網站有各自條款；功能可能調整。問題請寄至 support@1in8billion.live。''')
save('ja', '''本文へ移動
メインナビゲーション
言語を選択
音楽
効果音
穏やかモード：動きを抑えて消音
この人生を始める
人生の続きを開く
クイック · 約3分
フルストーリー · 約30分
読むペースを選ぶ
あなたは、どこから始めますか。
別の場所に生まれ、一つの願いを胸に七つの章を歩く。選んだことは、誰に何を残すのでしょう。
無料・登録不要。進行状況はこの端末に保存されます。
一つの人生、七つの章
始める前に
新しい命が生まれる場所
出典と抽選方法
この版では30の国・地域から出生地を抽選します。合計で2023年の世界の出生数の約{coverage}%を占めます。この30か国の出生数を合計して抽選の重みを計算するため、ゲーム内の確率は世界全体に対する各国の割合とは異なります。
出生の割合は一年間に生まれた子どもの数、人口の割合はある時点で生きている人の数です。本作の抽選には人口ではなく出生数を使います。
本作はインタラクティブ・フィクションです。国だけで一人の人生を説明することはできません。家庭、文化、機会には国内でも違いがあり、架空の場面は実在する人の暮らしを示すものではありません。
独立したゲームです。1in8b.lifeとは関係ありません。
ゲームを比較する
出生地は出発点であり、人生への判決ではありません。統計に基づく抽選と創作された物語を組み合わせ、あなたが実際に選んだことを記録します。結末はその選択に応えます。
自分のペースで読む
保存領域が利用できる場合、選択のたびにこのブラウザーに進行状況を保存します。フル版には章の区切りがあり、クイック版は七つの中心的な場面をたどります。いつでも離れて続きに戻れます。端末を変えたりサイトデータを消したりする前に、人生パスポートからバックアップを出力してください。端末内だけにある記録は復元できません。
同じ出発点を共有する
チャレンジリンクには短いシードが含まれます。同じ有効なシードからは同じ架空の人生が始まり、同じ選択で同じ道を再現できます。違う決断は違う結末につながることがあります。個人的なメモ、パスポート、閲覧履歴はリンクに含みません。完成後のポスターは端末内で作成します。
物語の日本語訳は準備中です。現在は省略のない英語版を表示しています。
人生を完走すると図鑑に結末が加わります。未開放のページには選択のヒントがあります。結末、出会った人、記憶の糸、出生地を探してみてください。ヒントは別の選択への誘いであり、実際の人生を保証するものではありません。
人生パスポートには、この端末で完走した架空の人生を記録します。コードを出力して保管したり、別のブラウザーから取り込んだりできます。プレビューを確認してから、現在の記録に統合するか置き換えるか選んでください。
まだ完走した人生はありません。最初の一ページは、あなたのものです。
パスポートを出力
パスポートを取り込む
すべての進行状況を消去
コードをコピー
統合する
置き換える
キャンセル
続ける
次の章へ
長押しして選択
この端末に保存済み
お問い合わせ
出典：UN DESA WPP 2024 · 2023年の出生数
授業モード：架空の物語と人口全体の統計です。いつでも中断できます。''','''生まれる~国連の出生数に基づき、30の出生地から抽選します。架空の主人公の結末はまだ決まっていません。
大切なものを選ぶ~願いを選び、決断の間にある時間を読み、あなたの行動を覚えている人と出会います。
記憶を持っていく~完走すると結末と記憶の糸が残ります。パスポートは別のブラウザーへ移せます。''','''無料ですか？~はい。プレイ、結末の収集、記録の出力はすべて無料で、登録も支払いも不要です。
一つの人生は何分ですか？~クイック版は約3分、フル版は読む速さにより約30分です。中断して再開できます。
データは本物ですか？~出生抽選は国連WPP 2024の2023年データを使います。人物と場面は架空で、あなたへの予測ではありません。
出生地は選べますか？~国を指定したチャレンジリンクなら対象の出生地を選べます。それ以外は出生数に基づく抽選です。
記録はどこにありますか？~この端末のブラウザー内だけです。移動にはパスポートの出力コードを使います。サイトデータを消すと記録も消えます。
アカウントは必要ですか？~不要です。ログインや公開プロフィール、進行状況のサーバーはありません。バックアップを保管してください。''','''ゲームの進行状況はブラウザーのcisheng.v1にのみ保存します。音の設定はcisheng:audio-v2に別途保存します。ゲーム用アカウントは作らず、進行状況も送信しません。出力コードには架空のプレイ履歴が含まれます。ブラウザーの保存データを消すと端末内の記録も消えます。
Google Analytics 4（G-NKD2PNDL3P）で利用状況を、Microsoft Clarity（z10y02dkut）で操作、ヒートマップ、セッション再生を分析します。各社がCookie、端末、ネットワーク情報を処理する場合があります。非公開の物語、メモ、入出力コードはClarityでマスクします。個人情報や機微な情報を入力しないでください。
Google AdSense（ca-pub-2031710024449901）で広告を表示する場合があります。既存の拒否設定、Global Privacy Control、サーバーの地域別ポリシーを尊重します。非パーソナライズ広告でもCookieを使う場合があります。認定CMPが必要な地域では設定確認まで広告を停止します。法的情報のページでは広告SDKを読み込みません。
広告事業者は配信、測定、不正防止にIPアドレス、端末情報、Cookie、操作データを使う場合があります。ここで広告設定を変更できます。連絡先はsupport@1in8billion.liveです。GoogleとMicrosoft独自の方針、ブラウザー設定、地域の規則も適用されます。''','''This One Lifeは、個人の娯楽と思索のための無料の架空ゲームです。人物、選択、結末は実在する人の健康、収入、関係、寿命を予測しません。国別の出生数は集団の分布を表すだけで、人の価値を示しません。
ゲームアカウントはありません。パスポートのバックアップとブラウザー内のデータはご自身で管理してください。保存が利用できなかったり、ブラウザーが記録を消したりする場合があります。端末にしかない記録は復元できません。取り込み前にプレビューを確認してください。
他者とサイトを尊重して利用してください。嫌がらせ、違法な内容の配布、架空の物語を実在の伝記と偽る行為は禁止します。喪失、病気、難しい決断を含むことがあります。穏やかモードで動きと音を抑え、いつでも終了できます。
MITライセンスのソフトウェアを含み、フッターからライセンスを確認できます。統計資料には提供元のライセンスが、外部サイトには各サイトの規約が適用されます。機能は変更される場合があります。お問い合わせはsupport@1in8billion.liveへ。''')
save('es', '''Ir al contenido
Navegación principal
Elegir idioma
Música
Efectos de sonido
Modo suave: menos movimiento y sin sonido
Empezar esta vida
Continuar tu vida
Rápido · unos 3 minutos
Completo · unos 30 minutos
Elige tu ritmo
¿Dónde empezarás?
Nace en otro lugar. Pide un deseo, recorre siete capítulos y descubre qué dejan tus decisiones.
Gratis y sin registro. El progreso se guarda en este dispositivo.
Una vida, siete capítulos
Antes de empezar
Donde empiezan nuevas vidas
Fuentes y método
Esta versión sortea entre 30 países que reunieron aproximadamente el {coverage}% de los nacimientos mundiales de 2023. Normalizamos sus cifras para sortear dentro de este grupo. Estas probabilidades del juego no equivalen a la proporción de cada país respecto al total mundial.
La proporción de nacimientos cuenta bebés nacidos en un año. La proporción de población cuenta personas vivas en un momento. El juego usa nacimientos, no población total.
Es ficción interactiva. Un país no describe por completo a una persona. Las familias, culturas y oportunidades varían dentro de cada país. Una escena ficticia no demuestra cómo vive alguien real.
Juego independiente. Sin afiliación con 1in8b.life.
Comparar los juegos
El lugar de nacimiento es un punto de partida, no una sentencia. Combinamos un sorteo ponderado con escenas originales. Tus decisiones forman el registro de una historia y su final responde a lo que elegiste realmente.
Lee a tu ritmo
Si el almacenamiento está disponible, cada decisión se guarda en este navegador. El modo completo tiene pausas entre capítulos; el rápido recorre siete momentos centrales. Puedes salir y volver a la vida guardada. Antes de cambiar de dispositivo o borrar los datos del sitio, exporta tu pasaporte. Un código de respaldo protege ese progreso: no podemos recuperar una partida que solo existía en tu dispositivo.
Comparte el punto de partida
El enlace de desafío contiene una semilla breve. La misma semilla válida inicia la misma vida ficticia; las mismas decisiones reproducen su recorrido. Otras decisiones pueden cambiar el final. El enlace no incluye notas privadas, pasaporte ni historial del navegador. El cartel final se genera en tu dispositivo y recoge la historia que terminaste.
La historia todavía no está traducida al español. Mostramos la versión completa en inglés.
Cada vida terminada añade un final a tu colección. Las entradas bloqueadas conservan pistas sobre otras decisiones. Explora finales, personas conocidas, hilos de memoria y lugares de nacimiento. Una pista invita a probar otra ruta; no promete que una vida real siga ese camino.
Tu pasaporte reúne las vidas ficticias terminadas en este dispositivo. Exporta un código de respaldo o importa uno de otro navegador. Revisa la vista previa antes de combinar los registros o sustituir el progreso actual.
Aún no has terminado ninguna vida. La primera página en blanco es tuya.
Exportar pasaporte
Importar pasaporte
Borrar todo el progreso
Copiar código
Combinar
Sustituir
Cancelar
Continuar
Siguiente capítulo
Mantén pulsado para elegir
Guardado en este dispositivo
Contacto
Fuente: UN DESA WPP 2024 · nacimientos de 2023
Modo aula: historias ficticias y datos de población. Puedes pausar cuando quieras.''','''Nacer~Sorteamos entre 30 países con cifras de nacimientos de la ONU. El personaje ficticio no tiene un final predeterminado.
Elegir lo importante~Pide un deseo, lee entre decisiones y conoce a personas que recuerdan tus actos. Una elección anterior puede volver.
Llevarte un recuerdo~Completa una vida para descubrir su final y un hilo de memoria. Exporta tu pasaporte a otro navegador.''','''¿Es gratis?~Sí. Jugar, coleccionar finales y exportar el progreso es gratis, sin cuenta ni pagos.
¿Cuánto dura una vida?~El modo rápido dura unos tres minutos; el completo, unos treinta según tu ritmo. Puedes pausar y volver.
¿Son reales los datos?~El sorteo utiliza WPP 2024 de la ONU para 2023. Los personajes y escenas son ficción, no predicciones.
¿Puedo elegir dónde nacer?~Un enlace de desafío puede fijar uno de los países incluidos. Sin él, se sortea con sus pesos de nacimientos.
¿Dónde se guarda el progreso?~Solo en este navegador y dispositivo. Exporta el pasaporte para trasladarlo. Borrar los datos elimina la copia local.
¿Necesito una cuenta?~No hay inicio de sesión, perfil público ni servidor de partidas. Conserva tu código de respaldo.''','''El progreso se guarda solo en este navegador bajo cisheng.v1. Las preferencias de audio se guardan aparte bajo cisheng:audio-v2. No creamos cuentas ni subimos partidas. Los códigos exportados contienen tu historial ficticio y debes conservarlos. Borrar el almacenamiento elimina la copia local.
Usamos Google Analytics 4 (G-NKD2PNDL3P) para analizar el uso y Microsoft Clarity (z10y02dkut) para interacciones, mapas de calor y reproducción de sesiones. Pueden procesar cookies e información del dispositivo y la red. El texto privado, las notas y los códigos se ocultan en Clarity. No introduzcas información personal o sensible.
Google AdSense (ca-pub-2031710024449901) puede mostrar publicidad. Respetamos los rechazos existentes, Global Privacy Control y la política regional del servidor. Los anuncios no personalizados pueden usar cookies. En regiones que exigen una CMP certificada, no solicitamos anuncios hasta verificar su configuración. Las páginas legales no cargan el SDK publicitario.
Los proveedores pueden usar direcciones IP, cookies, datos del dispositivo e interacciones para entrega, medición y prevención del fraude. Puedes cambiar aquí tu preferencia publicitaria. Contacto: support@1in8billion.live. También se aplican las políticas de Google y Microsoft, los ajustes del navegador y las normas regionales.''','''This One Life es un juego ficticio gratuito para entretenimiento y reflexión personal. Los personajes, decisiones y resultados no predicen la salud, ingresos, relaciones o esperanza de vida de personas reales. Los nacimientos describen una distribución poblacional, no el valor humano.
No hay cuentas. Tú debes conservar el respaldo del pasaporte y los datos del navegador. El almacenamiento puede no estar disponible o ser borrado. No podemos recuperar progreso que solo existe en tu dispositivo. Revisa los códigos importados antes de combinar o sustituir registros.
Respeta al sitio y a las demás personas. No lo uses para acosar, distribuir material ilegal ni presentar ficción como biografías reales. La historia puede incluir pérdidas, enfermedades y decisiones difíciles. El modo suave reduce movimiento y sonido. Puedes detenerte cuando quieras.
El software incluye componentes bajo licencia MIT, disponible en el pie de página. Los datos conservan las licencias de sus proveedores. Los sitios externos tienen condiciones propias. Las funciones pueden cambiar. Para cualquier consulta: support@1in8billion.live.''')
save('pt-br', '''Ir para o conteúdo
Navegação principal
Escolher idioma
Música
Efeitos sonoros
Modo suave: menos movimento e sem som
Começar esta vida
Continuar sua vida
Rápido · cerca de 3 minutos
Completo · cerca de 30 minutos
Escolha seu ritmo
Onde sua história vai começar?
Nasça em outro lugar. Faça um desejo, percorra sete capítulos e descubra o que suas escolhas deixam pelo caminho.
Grátis e sem cadastro. O progresso fica neste dispositivo.
Uma vida, sete capítulos
Antes de começar
Onde novas vidas começam
Fontes e método
Esta versão sorteia entre 30 países, responsáveis por cerca de {coverage}% dos nascimentos mundiais em 2023. Os números são normalizados dentro desse grupo. Por isso, a chance no jogo é diferente da participação de cada país no total mundial.
A proporção de nascimentos conta bebês nascidos em um ano. A proporção populacional conta pessoas vivas em determinado momento. O jogo usa nascimentos, não população total.
Esta é uma ficção interativa. Um país não resume uma pessoa. Famílias, culturas e oportunidades variam também dentro de cada país. Uma cena fictícia não comprova como alguém real vive.
Jogo independente, sem vínculo com 1in8b.life.
Comparar os jogos
O lugar de nascimento é um começo, não uma sentença. O jogo combina sorteio ponderado e cenas originais. Suas decisões registram uma história, e o final responde ao que você realmente escolheu.
Leia no seu ritmo
Quando o armazenamento está disponível, cada decisão é salva neste navegador. O modo completo oferece intervalos entre capítulos; o rápido passa por sete momentos principais. Você pode sair e retomar a vida salva. Antes de trocar de dispositivo ou limpar os dados do site, exporte um backup no passaporte. Não conseguimos recuperar um registro que existia apenas no seu dispositivo sem esse código.
Compartilhe o ponto de partida
O link de desafio contém uma semente curta. A mesma semente válida inicia a mesma vida fictícia; as mesmas escolhas reproduzem o caminho. Decisões diferentes podem levar a outros finais. O link não inclui suas notas particulares, passaporte ou histórico de navegação. O pôster da história concluída é criado no próprio dispositivo.
A história ainda não está traduzida para português. A versão completa em inglês será exibida.
Cada vida concluída acrescenta um final à coleção. Entradas bloqueadas mostram pistas sobre outras escolhas. Explore finais, pessoas conhecidas, fios de memória e lugares de nascimento. Uma pista convida a experimentar outra rota; não garante que uma vida real siga esse caminho.
Seu passaporte reúne as vidas fictícias concluídas neste dispositivo. Exporte um código de backup ou importe o de outro navegador. Confira a prévia antes de mesclar os registros ou substituir seu progresso atual.
Nenhuma vida concluída ainda. A primeira página em branco é sua.
Exportar passaporte
Importar passaporte
Apagar todo o progresso
Copiar código
Mesclar
Substituir
Cancelar
Continuar
Próximo capítulo
Segure para escolher
Salvo neste dispositivo
Contato
Fonte: UN DESA WPP 2024 · nascimentos de 2023
Modo sala de aula: histórias fictícias e dados populacionais. Pause quando quiser.''','''Nascer~O sorteio usa números de nascimentos da ONU entre 30 países. O personagem fictício começa sem um final determinado.
Escolher o que importa~Faça um desejo, leia entre decisões e conheça pessoas que lembram seus atos. Uma escolha pode voltar mais tarde.
Levar uma lembrança~Conclua uma vida para descobrir um final e um fio de memória. Exporte o passaporte para outro navegador.''','''É grátis?~Sim. Jogar, colecionar finais e exportar o progresso é grátis, sem conta nem pagamento.
Quanto dura uma vida?~O modo rápido leva cerca de três minutos; o completo, cerca de trinta, dependendo da leitura. Você pode pausar e voltar.
Os dados são reais?~O sorteio usa os dados de 2023 do WPP 2024 da ONU. Pessoas e cenas são ficção, não previsões.
Posso escolher onde nascer?~Um link de desafio pode definir um dos países incluídos. Nos outros casos, usamos o sorteio por nascimentos.
Onde o progresso fica salvo?~Apenas neste navegador e dispositivo. Exporte o passaporte para transferir. Limpar os dados apaga a cópia local.
Preciso de conta?~Não há login, perfil público nem servidor de partidas. Guarde seu código de backup.''','''O progresso fica apenas neste navegador, em cisheng.v1. As preferências de áudio ficam separadas, em cisheng:audio-v2. Não criamos conta nem enviamos partidas a um servidor. O código exportado contém seu histórico fictício; guarde-o com cuidado. Limpar o armazenamento apaga a cópia local.
Usamos Google Analytics 4 (G-NKD2PNDL3P) para analisar o uso e Microsoft Clarity (z10y02dkut) para interações, mapas de calor e reprodução de sessões. Podem tratar cookies e informações de dispositivo e rede. Texto privado, notas e códigos são mascarados no Clarity. Não insira informações pessoais ou sensíveis.
Google AdSense (ca-pub-2031710024449901) pode exibir anúncios. Respeitamos recusas anteriores, Global Privacy Control e a política regional do servidor. Anúncios não personalizados também podem usar cookies. Em regiões que exigem CMP certificada, aguardamos a verificação dessa configuração. Páginas legais não carregam o SDK de anúncios.
Fornecedores podem usar IP, cookies, informações do dispositivo e interações para entrega, medição e combate a fraudes. Você pode ajustar a preferência de anúncios aqui. Contato: support@1in8billion.live. Também se aplicam as políticas de Google e Microsoft, as configurações do navegador e regras regionais.''','''This One Life é um jogo fictício grátis, para diversão e reflexão pessoal. Pessoas, escolhas e resultados não preveem saúde, renda, relacionamentos ou longevidade de ninguém real. Os dados de nascimentos representam uma distribuição populacional, não o valor de pessoas.
Não há contas. Você é responsável por guardar o backup do passaporte e os dados do navegador. O armazenamento pode estar indisponível ou ser apagado. Não recuperamos registros que existem apenas no seu dispositivo. Confira a prévia antes de mesclar ou substituir dados importados.
Respeite o site e outras pessoas. Não use para assédio, material ilegal ou para apresentar ficção como biografia real. A história pode incluir perdas, doenças e decisões difíceis. O modo suave reduz movimento e som. Você pode parar a qualquer momento.
O software contém componentes sob licença MIT, disponível no rodapé. Os dados mantêm as licenças de suas fontes. Sites externos têm termos próprios. As funções podem mudar. Dúvidas: support@1in8billion.live.''')
save('fr', '''Aller au contenu
Navigation principale
Choisir la langue
Musique
Effets sonores
Mode doux : moins de mouvement, sans son
Commencer cette vie
Reprendre votre vie
Rapide · environ 3 minutes
Complet · environ 30 minutes
Choisissez votre rythme
Où votre histoire commencera-t-elle ?
Naître ailleurs. Faire un vœu, traverser sept chapitres et découvrir ce que vos choix laissent derrière eux.
Gratuit, sans inscription. Votre progression reste sur cet appareil.
Une vie, sept chapitres
Avant de commencer
Là où naissent de nouvelles vies
Sources et méthode
Cette version tire au sort parmi 30 pays représentant environ {coverage}% des naissances mondiales de 2023. Leurs nombres de naissances sont normalisés au sein de ce groupe. Les probabilités du jeu diffèrent donc de la part de chaque pays dans le total mondial.
La part des naissances compte les bébés nés dans une année. La part de population compte les personnes vivantes à une date donnée. Le jeu utilise les naissances, pas la population totale.
Il s’agit de fiction interactive. Un pays ne résume jamais une personne. Familles, cultures et possibilités varient aussi au sein des pays. Une scène fictive ne prouve rien sur la vie d’une personne réelle.
Jeu indépendant, sans affiliation avec 1in8b.life.
Comparer les jeux
Un lieu de naissance est un point de départ, pas une condamnation. Le jeu associe tirage pondéré et scènes originales. Vos décisions composent le souvenir d’une histoire, et sa fin répond à vos choix réels dans le jeu.
Lisez à votre rythme
Si le stockage est disponible, chaque décision est enregistrée dans ce navigateur. Le mode complet propose des pauses entre les chapitres ; le mode rapide traverse sept moments essentiels. Vous pouvez quitter la page et retrouver la vie en cours. Avant de changer d’appareil ou d’effacer les données du site, exportez votre passeport. Sans cette sauvegarde, nous ne pouvons pas récupérer un récit conservé uniquement sur votre appareil.
Partager le même départ
Un lien de défi contient une courte graine. La même graine valide lance la même vie fictive ; les mêmes choix reproduisent son parcours. D’autres décisions peuvent mener à une autre fin. Le lien ne contient ni notes privées, ni passeport, ni historique de navigation. L’affiche finale est créée localement à partir de l’histoire terminée.
L’histoire n’est pas encore traduite en français. La version intégrale en anglais est affichée.
Chaque vie terminée ajoute une fin à votre collection. Les pages verrouillées conservent des indices sur les décisions possibles. Explorez les fins, les rencontres, les fils de mémoire et les lieux de naissance. Un indice invite à essayer un autre chemin ; il ne prédit pas une vie réelle.
Votre passeport conserve les vies fictives terminées sur cet appareil. Exportez un code de sauvegarde ou importez celui d’un autre navigateur. Vérifiez l’aperçu avant de fusionner les données ou de remplacer votre progression actuelle.
Aucune vie terminée pour le moment. La première page blanche vous appartient.
Exporter le passeport
Importer un passeport
Effacer toute la progression
Copier le code
Fusionner
Remplacer
Annuler
Continuer
Chapitre suivant
Maintenez pour choisir
Enregistré sur cet appareil
Contact
Source : UN DESA WPP 2024 · naissances de 2023
Mode classe : histoires fictives et statistiques de population. Faites une pause à tout moment.''','''Naître~Le tirage porte sur 30 pays, avec les chiffres de naissances de l’ONU. Le personnage fictif n’a pas de fin prédéterminée.
Choisir ce qui compte~Faites un vœu, lisez entre les décisions et rencontrez des personnes qui se souviennent de vos actes.
Emporter un souvenir~Terminez une vie pour découvrir une fin et un fil de mémoire. Exportez votre passeport vers un autre navigateur.''','''Est-ce gratuit ?~Oui. Jouer, collectionner les fins et exporter la progression est gratuit, sans compte ni paiement.
Combien dure une vie ?~Environ trois minutes en mode rapide, trente en mode complet selon votre lecture. Vous pouvez faire une pause et revenir.
Les données sont-elles réelles ?~Le tirage utilise les chiffres 2023 de l’ONU WPP 2024. Les personnages et scènes sont fictifs, sans valeur prédictive.
Puis-je choisir mon lieu de naissance ?~Un lien de défi peut fixer l’un des pays proposés. Sinon, le tirage utilise les poids des naissances.
Où est enregistrée ma progression ?~Uniquement dans ce navigateur, sur cet appareil. Exportez le passeport pour la transférer. Effacer les données supprime la copie locale.
Faut-il un compte ?~Non. Aucun identifiant, profil public ou serveur de progression. Conservez votre code de sauvegarde.''','''La progression est enregistrée uniquement dans ce navigateur, sous cisheng.v1. Les préférences audio sont séparées, sous cisheng:audio-v2. Nous ne créons pas de compte et n’envoyons pas vos parties sur un serveur. Le code exporté contient votre historique fictif : conservez-le. Effacer le stockage supprime la copie locale.
Google Analytics 4 (G-NKD2PNDL3P) analyse l’utilisation du site. Microsoft Clarity (z10y02dkut) analyse les interactions, cartes de chaleur et rediffusions de sessions. Ces prestataires peuvent traiter cookies, informations réseau et appareil. Le texte privé, les notes et les codes sont masqués dans Clarity. Ne saisissez aucune information personnelle ou sensible.
Google AdSense (ca-pub-2031710024449901) peut afficher des publicités. Nous respectons les refus existants, Global Privacy Control et la politique régionale du serveur. Une publicité non personnalisée peut utiliser des cookies. Dans les régions exigeant une CMP certifiée, nous attendons la vérification de sa configuration. Les pages juridiques ne chargent pas le SDK publicitaire.
Les prestataires peuvent utiliser adresses IP, cookies, données d’appareil et interactions pour la diffusion, la mesure et la lutte contre la fraude. Vous pouvez modifier ici la préférence publicitaire. Contact : support@1in8billion.live. Les politiques de Google et Microsoft, vos réglages et les règles locales s’appliquent aussi.''','''This One Life est un jeu fictif gratuit destiné au divertissement et à la réflexion personnelle. Personnages, choix et résultats ne prédisent ni santé, ni revenus, ni relations, ni longévité réelles. Les statistiques décrivent une population, jamais la valeur humaine.
Il n’y a pas de compte. Vous devez conserver la sauvegarde du passeport et les données du navigateur. Le stockage peut être indisponible ou effacé. Nous ne pouvons pas récupérer une progression présente uniquement sur votre appareil. Vérifiez l’aperçu avant de fusionner ou remplacer les données.
Respectez le site et les autres personnes. Ne l’utilisez pas pour harceler, diffuser du contenu illégal ou présenter une fiction comme une biographie réelle. L’histoire peut évoquer perte, maladie et décisions difficiles. Le mode doux réduit les mouvements et le son. Vous pouvez arrêter à tout moment.
Le logiciel comprend des composants sous licence MIT, accessible en pied de page. Les données conservent les licences de leurs fournisseurs. Les sites externes ont leurs propres conditions. Les fonctionnalités peuvent évoluer. Questions : support@1in8billion.live.''')
save('de', '''Zum Inhalt springen
Hauptnavigation
Sprache auswählen
Musik
Soundeffekte
Sanfter Modus: weniger Bewegung, ohne Ton
Dieses Leben beginnen
Dein Leben fortsetzen
Kurz · etwa 3 Minuten
Vollständig · etwa 30 Minuten
Wähle dein Lesetempo
Wo beginnt deine Geschichte?
An einem anderen Ort geboren werden. Ein Wunsch, sieben Kapitel und die Frage, was deine Entscheidungen hinterlassen.
Kostenlos, ohne Anmeldung. Dein Fortschritt bleibt auf diesem Gerät.
Ein Leben, sieben Kapitel
Bevor es losgeht
Wo neue Leben beginnen
Quellen und Methode
Diese Version lost unter 30 Ländern aus. Zusammen entfielen auf sie etwa {coverage}% der weltweiten Geburten von 2023. Für die Auslosung werden ihre Geburtenzahlen innerhalb dieser Gruppe normiert. Die Spielwahrscheinlichkeit unterscheidet sich deshalb vom jeweiligen Anteil an allen weltweiten Geburten.
Der Geburtenanteil zählt Kinder, die innerhalb eines Jahres geboren werden. Der Bevölkerungsanteil zählt lebende Menschen zu einem Zeitpunkt. Das Spiel nutzt Geburtenzahlen, nicht die Gesamtbevölkerung.
Dies ist interaktive Fiktion. Ein Land beschreibt niemals einen ganzen Menschen. Familien, Kulturen und Möglichkeiten unterscheiden sich auch innerhalb jedes Landes. Eine erfundene Szene belegt nichts über ein wirkliches Leben.
Unabhängiges Spiel. Keine Verbindung zu 1in8b.life.
Spiele vergleichen
Ein Geburtsort ist ein Ausgangspunkt, kein Urteil. Das Spiel verbindet eine gewichtete Auslosung mit eigens geschriebenen Szenen. Deine wirklichen Entscheidungen im Spiel bleiben in der Geschichte erhalten und prägen ihr Ende.
Lies in deinem Tempo
Wenn Speicher verfügbar ist, wird nach jeder Entscheidung in diesem Browser gespeichert. Die vollständige Geschichte bietet Kapitelpausen; die Kurzfassung führt durch sieben Schlüsselmomente. Du kannst jederzeit aufhören und zum gespeicherten Leben zurückkehren. Exportiere deinen Lebenspass, bevor du das Gerät wechselst oder Websitedaten löschst. Ohne diesen Sicherungscode können wir einen nur auf deinem Gerät gespeicherten Spielstand nicht wiederherstellen.
Den Ausgangspunkt teilen
Ein Herausforderungslink enthält einen kurzen Startcode. Derselbe gültige Code startet dasselbe erfundene Leben; gleiche Entscheidungen wiederholen dessen Weg. Andere Entscheidungen können andere Enden ergeben. Der Link enthält keine privaten Notizen, keinen Lebenspass und keinen Browserverlauf. Das Poster entsteht lokal aus der abgeschlossenen Geschichte auf deinem Gerät.
Die Geschichte ist noch nicht auf Deutsch verfügbar. Du siehst die vollständige englische Fassung.
Jedes abgeschlossene Leben ergänzt deine Sammlung um ein Ende. Gesperrte Seiten geben Hinweise auf mögliche Entscheidungen. Entdecke Enden, vertraute Menschen, Erinnerungsfäden und Geburtsorte. Ein Hinweis lädt zu einem anderen Weg ein und verspricht nichts über das wirkliche Leben.
Dein Lebenspass bewahrt die erfundenen Leben auf, die du auf diesem Gerät abgeschlossen hast. Exportiere einen Sicherungscode oder importiere einen aus einem anderen Browser. Prüfe die Vorschau, bevor du zusammenführst oder den aktuellen Fortschritt ersetzt.
Noch kein abgeschlossenes Leben. Die erste leere Seite gehört dir.
Lebenspass exportieren
Lebenspass importieren
Gesamten Fortschritt löschen
Code kopieren
Zusammenführen
Ersetzen
Abbrechen
Weiter
Nächstes Kapitel
Zum Wählen gedrückt halten
Auf diesem Gerät gespeichert
Kontakt
Quelle: UN DESA WPP 2024 · Geburten 2023
Unterrichtsmodus: erfundene Geschichten und Bevölkerungsdaten. Pausen sind jederzeit möglich.''','''Geboren werden~Die Auslosung nutzt UN-Geburtenzahlen für 30 Länder. Für die erfundene Person steht noch kein Ende fest.
Wichtiges wählen~Wähle einen Wunsch, lies zwischen Entscheidungen und begegne Menschen, die sich an deine Handlungen erinnern.
Etwas mitnehmen~Schließe ein Leben ab und sammle ein Ende sowie einen Erinnerungsfaden. Exportiere deinen Pass in einen anderen Browser.''','''Ist das kostenlos?~Ja. Spielen, Enden sammeln und Fortschritt exportieren sind kostenlos, ohne Konto oder Zahlung.
Wie lange dauert ein Leben?~Etwa drei Minuten in der Kurzfassung, ungefähr dreißig in der vollständigen Geschichte, je nach Lesetempo. Pausen sind möglich.
Sind die Daten echt?~Die Auslosung nutzt UN WPP 2024 mit Zahlen für 2023. Menschen und Szenen sind erfunden und keine Vorhersagen.
Kann ich einen Geburtsort wählen?~Ein Länderlink kann einen der enthaltenen Geburtsorte festlegen. Ansonsten gelten die Gewichte der Geburtenzahlen.
Wo wird gespeichert?~Nur in diesem Browser auf diesem Gerät. Ein Passexport überträgt den Fortschritt. Das Löschen der Websitedaten entfernt die lokale Kopie.
Brauche ich ein Konto?~Nein. Keine Anmeldung, kein öffentliches Profil und kein Spielstandserver. Bewahre einen Sicherungscode auf.''','''Der Spielstand liegt nur in diesem Browser unter cisheng.v1. Audioeinstellungen werden getrennt unter cisheng:audio-v2 gespeichert. Wir erstellen kein Konto und übertragen keine Spielstände. Exportcodes enthalten deine erfundene Spielgeschichte; bewahre sie selbst auf. Das Löschen des Browserspeichers entfernt die lokale Kopie.
Google Analytics 4 (G-NKD2PNDL3P) erfasst die Websitenutzung. Microsoft Clarity (z10y02dkut) analysiert Interaktionen, Heatmaps und Sitzungswiedergaben. Die Anbieter können Cookies, Geräte- und Netzwerkdaten verarbeiten. Privater Spieltext, Notizen und Import-/Exportcodes werden in Clarity maskiert. Gib keine persönlichen oder sensiblen Daten ein.
Google AdSense (ca-pub-2031710024449901) kann Werbung anzeigen. Bestehende Ablehnungen, Global Privacy Control und regionale Serverregeln werden berücksichtigt. Nicht personalisierte Werbung kann Cookies verwenden. In Regionen mit Pflicht zu einer zertifizierten CMP bleiben Werbeanfragen bis zur geprüften Konfiguration aus. Rechtliche Seiten laden kein Werbe-SDK.
Anbieter können IP-Adressen, Cookies, Gerätedaten und Interaktionen für Auslieferung, Messung und Betrugsbekämpfung nutzen. Hier lässt sich die Werbepräferenz ändern. Kontakt: support@1in8billion.live. Zusätzlich gelten die Richtlinien von Google und Microsoft, Browsereinstellungen sowie regionale Regeln.''','''This One Life ist ein kostenloses erfundenes Spiel zur persönlichen Unterhaltung und Reflexion. Figuren, Entscheidungen und Ergebnisse sagen nichts über Gesundheit, Einkommen, Beziehungen oder Lebensdauer realer Menschen voraus. Geburtenstatistiken beschreiben Verteilungen, nicht den Wert eines Menschen.
Es gibt keine Konten. Du bist für die Sicherung deines Lebenspasses und deiner Browserdaten verantwortlich. Speicher kann fehlen oder gelöscht werden. Nur auf deinem Gerät vorhandene Daten können wir nicht wiederherstellen. Prüfe die Vorschau, bevor du importierte Daten zusammenführst oder ersetzt.
Respektiere die Website und andere Menschen. Nutze sie nicht für Belästigung, rechtswidrige Inhalte oder die Darstellung erfundener Geschichten als echte Biografien. Die Handlung kann Verlust, Krankheit und schwierige Entscheidungen enthalten. Der sanfte Modus verringert Bewegung und Ton. Du kannst jederzeit aufhören.
Die Software enthält MIT-lizenzierte Komponenten; die Lizenz ist in der Fußzeile verlinkt. Datensätze behalten die Lizenzen ihrer Anbieter. Externe Websites haben eigene Bedingungen. Funktionen können sich ändern. Fragen bitte an support@1in8billion.live.''')
save('ru', '''Перейти к содержимому
Основная навигация
Выбрать язык
Музыка
Звуковые эффекты
Мягкий режим: меньше движения, без звука
Начать эту жизнь
Продолжить свою жизнь
Быстро · около 3 минут
Полностью · около 30 минут
Выберите темп
Где начнётся ваша история?
Родиться в другом месте. Загадать желание, пройти семь глав и узнать, что останется после ваших решений.
Бесплатно, без регистрации. Прогресс хранится на этом устройстве.
Одна жизнь, семь глав
Перед началом
Где начинаются новые жизни
Источники и метод
В этой версии место рождения выбирается среди 30 стран. На них приходилось около {coverage}% рождений в мире в 2023 году. Для выбора мы нормируем числа рождений внутри этой группы. Поэтому вероятность в игре отличается от доли страны в общемировом числе рождений.
Доля рождений учитывает детей, родившихся за год. Доля населения — людей, живущих в определённый момент. Игра использует число рождений, а не общую численность населения.
Это интерактивная художественная история. Страна не описывает человека целиком. Семьи, культуры и возможности различаются и внутри стран. Вымышленная сцена ничего не доказывает о жизни реального человека.
Независимая игра, не связанная с 1in8b.life.
Сравнить игры
Место рождения — начало, а не приговор. В игре сочетаются взвешенная жеребьёвка и авторские сцены. Ваши настоящие решения внутри истории сохраняются, а финал откликается на них.
Читайте в своём темпе
Если хранилище доступно, после каждого решения прогресс сохраняется в этом браузере. В полной версии есть паузы между главами; быстрая проходит через семь ключевых моментов. Можно уйти и позже продолжить сохранённую жизнь. Перед сменой устройства или очисткой данных сайта экспортируйте паспорт. Без резервного кода мы не сможем восстановить запись, которая хранилась только на вашем устройстве.
Поделитесь отправной точкой
Ссылка на испытание содержит короткий код. Один и тот же действительный код начинает одну и ту же вымышленную жизнь; одинаковые решения повторяют её путь. Другие решения могут изменить финал. Ссылка не содержит личных заметок, паспорта или истории браузера. Плакат завершённой истории создаётся локально на вашем устройстве.
История пока не переведена на русский. Показана полная английская версия.
Каждая завершённая жизнь добавляет финал в коллекцию. Закрытые страницы содержат подсказки о решениях. Исследуйте финалы, знакомых людей, нити памяти и места рождения. Подсказка предлагает другой путь, а не обещает исход реальной жизни.
Паспорт хранит вымышленные жизни, завершённые на этом устройстве. Экспортируйте резервный код или импортируйте код из другого браузера. Проверьте предварительный просмотр, прежде чем объединять записи или заменять текущий прогресс.
Завершённых жизней пока нет. Первая чистая страница — ваша.
Экспортировать паспорт
Импортировать паспорт
Удалить весь прогресс
Скопировать код
Объединить
Заменить
Отмена
Продолжить
Следующая глава
Удерживайте для выбора
Сохранено на этом устройстве
Контакты
Источник: UN DESA WPP 2024 · рождения в 2023 году
Режим для занятий: вымышленные истории и статистика населения. Можно остановиться в любой момент.''','''Родиться~Место выбирается среди 30 стран по числу рождений ООН. Конец жизни вымышленного героя ещё не предрешён.
Выбрать важное~Загадайте желание, читайте между решениями и встречайте людей, которые помнят ваши поступки.
Унести воспоминание~Завершите жизнь, чтобы открыть финал и нить памяти. Паспорт можно перенести в другой браузер.''','''Это бесплатно?~Да. Игра, коллекция финалов и экспорт прогресса бесплатны. Аккаунт и оплата не нужны.
Сколько длится жизнь?~Около трёх минут в быстром режиме и тридцати в полном, в зависимости от чтения. Можно прерваться и вернуться.
Данные настоящие?~Для жеребьёвки используется WPP 2024 ООН за 2023 год. Герои и сцены вымышлены и не являются прогнозом.
Можно выбрать место рождения?~Ссылка на страну может задать одно из доступных мест. Иначе действует жеребьёвка по числу рождений.
Где хранится прогресс?~Только в этом браузере на этом устройстве. Для переноса экспортируйте паспорт. Очистка данных удаляет местную копию.
Нужен аккаунт?~Нет входа, публичного профиля или сервера сохранений. Храните резервный код самостоятельно.''','''Прогресс хранится только в этом браузере под ключом cisheng.v1. Настройки звука сохраняются отдельно в cisheng:audio-v2. Мы не создаём игровые аккаунты и не отправляем сохранения на сервер. Экспортный код содержит вымышленную игровую историю; храните его самостоятельно. Очистка хранилища удаляет местную копию.
Google Analytics 4 (G-NKD2PNDL3P) анализирует использование сайта, а Microsoft Clarity (z10y02dkut) — взаимодействия, тепловые карты и повторы сеансов. Провайдеры могут обрабатывать cookie, сведения об устройстве и сети. Личный игровой текст, заметки и коды скрываются в Clarity. Не вводите личные или чувствительные сведения.
Google AdSense (ca-pub-2031710024449901) может показывать рекламу. Мы учитываем прежние отказы, Global Privacy Control и региональную политику сервера. Неперсонализированная реклама тоже может использовать cookie. В регионах, требующих сертифицированную CMP, запросы отключены до проверки настройки. Юридические страницы не загружают рекламный SDK.
Провайдеры могут использовать IP-адреса, cookie, сведения об устройстве и взаимодействиях для показа, измерения и защиты от мошенничества. Здесь можно изменить рекламные предпочтения. Связь: support@1in8billion.live. Также действуют политики Google и Microsoft, настройки браузера и местные правила.''','''This One Life — бесплатная вымышленная игра для личного развлечения и размышлений. Герои, решения и исходы не предсказывают здоровье, доход, отношения или долголетие реальных людей. Числа рождений описывают распределение населения, а не человеческую ценность.
Аккаунтов нет. Вы отвечаете за резервный код паспорта и данные браузера. Хранилище может быть недоступно или очищено. Мы не можем восстановить прогресс, существующий только на вашем устройстве. Перед объединением или заменой импортируемых данных проверьте предварительный просмотр.
Уважайте сайт и других людей. Не используйте его для травли, незаконных материалов или выдачи вымысла за настоящие биографии. История может включать потери, болезни и трудные решения. Мягкий режим уменьшает движение и звук. Вы можете остановиться в любое время.
Программа содержит компоненты с лицензией MIT, доступной внизу страницы. Данные сохраняют лицензии поставщиков. У внешних сайтов собственные условия. Функции могут меняться. Вопросы: support@1in8billion.live.''')
save('ko', '''본문으로 건너뛰기
주요 메뉴
언어 선택
음악
효과음
편안한 모드: 움직임 줄이기 및 음소거
이 삶 시작하기
내 삶 이어하기
빠르게 · 약 3분
전체 이야기 · 약 30분
읽는 속도 선택
당신의 이야기는 어디서 시작될까요?
다른 곳에서 태어나 소원 하나를 품고 일곱 장을 걸어 보세요. 당신의 선택은 무엇을 남길까요?
무료이며 가입이 필요 없습니다. 진행 상황은 이 기기에 저장됩니다.
하나의 삶, 일곱 장
시작하기 전에
새로운 삶이 시작되는 곳
출처와 추첨 방식
이 버전은 30개 국가 가운데 출생지를 추첨합니다. 이 국가들은 2023년 전 세계 출생의 약 {coverage}%를 차지합니다. 해당 집단 안에서 출생 수를 정규화하므로 게임의 확률은 각 국가의 전 세계 출생 비중과 다릅니다.
출생 비중은 한 해에 태어난 아기 수이며, 인구 비중은 특정 시점에 살아 있는 사람 수입니다. 이 게임은 전체 인구가 아닌 출생 수를 사용합니다.
이 게임은 상호작용 소설입니다. 한 국가가 한 사람의 삶 전체를 설명하지는 않습니다. 가족과 문화, 기회는 같은 국가 안에서도 다릅니다. 허구의 장면은 실제 사람의 삶을 보여 주는 증거가 아닙니다.
독립 게임이며 1in8b.life와 관련이 없습니다.
게임 비교
출생지는 출발점이지 판결이 아닙니다. 통계에 기반한 추첨과 직접 쓴 이야기를 결합했습니다. 실제로 고른 선택이 기록되고 결말은 그 선택에 응답합니다.
나만의 속도로 읽기
저장 공간을 사용할 수 있으면 선택할 때마다 이 브라우저에 진행 상황이 저장됩니다. 전체 모드는 장 사이에 쉬어 갈 수 있으며 빠른 모드는 일곱 가지 핵심 순간을 다룹니다. 언제든 나갔다가 저장된 삶을 이어갈 수 있습니다. 기기를 바꾸거나 사이트 데이터를 지우기 전에 삶의 여권에서 백업 코드를 내보내세요. 기기에만 있던 기록은 백업 없이 복구할 수 없습니다.
같은 출발점 공유
도전 링크에는 짧은 시드가 들어 있습니다. 같은 유효한 시드는 같은 허구의 삶을 시작하며, 같은 선택으로 경로를 재현할 수 있습니다. 다른 선택은 다른 결말을 만들 수 있습니다. 링크에는 개인 메모, 여권이나 브라우저 기록이 포함되지 않습니다. 완성한 이야기의 포스터는 기기 안에서 만들어집니다.
이야기는 아직 한국어로 번역되지 않았습니다. 현재 전체 영어 이야기를 표시합니다.
삶을 마칠 때마다 도감에 결말이 추가됩니다. 잠긴 항목에는 다른 선택에 대한 힌트가 있습니다. 결말, 익숙한 사람, 기억의 실, 출생지를 찾아보세요. 힌트는 다른 길을 권할 뿐 실제 삶의 결과를 보장하지 않습니다.
삶의 여권은 이 기기에서 마친 허구의 삶을 모읍니다. 백업 코드를 내보내거나 다른 브라우저의 코드를 가져올 수 있습니다. 미리보기를 확인한 뒤 현재 기록과 합칠지 바꿀지 선택하세요.
아직 마친 삶이 없습니다. 첫 빈 페이지는 당신의 것입니다.
여권 내보내기
여권 가져오기
모든 진행 상황 지우기
코드 복사
합치기
바꾸기
취소
계속
다음 장
길게 눌러 선택
이 기기에 저장됨
문의
출처: UN DESA WPP 2024 · 2023년 출생 수
수업 모드: 허구의 이야기와 인구 통계입니다. 언제든 멈출 수 있습니다.''','''태어나기~UN 출생 통계에 따라 30개 출생지에서 추첨합니다. 허구의 인물에게 정해진 결말은 없습니다.
중요한 것 고르기~소원을 고르고 선택 사이의 순간을 읽으며 당신의 행동을 기억하는 사람을 만납니다.
기억 가져가기~삶을 마치면 결말과 기억의 실이 남습니다. 여권을 다른 브라우저로 옮길 수 있습니다.''','''무료인가요?~네. 플레이와 결말 수집, 진행 상황 내보내기는 무료이며 계정이나 결제가 필요 없습니다.
얼마나 걸리나요?~빠른 모드는 약 3분, 전체 모드는 읽는 속도에 따라 약 30분입니다. 멈췄다가 이어갈 수 있습니다.
실제 데이터인가요?~출생 추첨은 UN WPP 2024의 2023년 자료를 사용합니다. 인물과 장면은 허구이며 예측이 아닙니다.
출생지를 고를 수 있나요?~국가 도전 링크로 제공되는 출생지를 지정할 수 있습니다. 다른 경우는 출생 수에 따라 추첨합니다.
어디에 저장되나요?~이 기기의 이 브라우저에만 저장됩니다. 옮기려면 여권을 내보내세요. 사이트 데이터를 지우면 기록도 사라집니다.
계정이 필요한가요?~로그인이나 공개 프로필, 진행 서버는 없습니다. 백업 코드를 직접 보관하세요.''','''게임 진행은 이 브라우저의 cisheng.v1에만 저장합니다. 소리 설정은 cisheng:audio-v2에 별도로 저장합니다. 게임 계정을 만들거나 진행을 서버로 보내지 않습니다. 내보낸 코드에는 허구의 게임 기록이 담겨 있으므로 직접 보관하세요. 저장 공간을 비우면 로컬 기록이 삭제됩니다.
Google Analytics 4(G-NKD2PNDL3P)로 사용 현황을, Microsoft Clarity(z10y02dkut)로 상호작용, 히트맵 및 세션 재생을 분석합니다. 공급자는 쿠키와 기기·네트워크 정보를 처리할 수 있습니다. 개인 게임 문구, 메모, 가져오기·내보내기 코드는 Clarity에서 가립니다. 개인 정보나 민감한 정보를 입력하지 마세요.
Google AdSense(ca-pub-2031710024449901)가 광고를 표시할 수 있습니다. 기존 거부 설정과 Global Privacy Control, 서버의 지역 정책을 존중합니다. 비개인 맞춤 광고도 쿠키를 사용할 수 있습니다. 인증 CMP가 필요한 지역에서는 설정 확인 전까지 광고를 요청하지 않습니다. 법적 안내 페이지는 광고 SDK를 불러오지 않습니다.
광고 업체는 송출, 측정 및 사기 방지를 위해 IP 주소, 쿠키, 기기와 상호작용 정보를 사용할 수 있습니다. 여기에서 광고 설정을 바꿀 수 있습니다. 문의: support@1in8billion.live. Google과 Microsoft의 정책, 브라우저 설정 및 지역 규정도 적용됩니다.''','''This One Life는 개인의 오락과 성찰을 위한 무료 허구 게임입니다. 인물과 선택, 결과는 실제 사람의 건강, 소득, 관계나 수명을 예측하지 않습니다. 출생 통계는 집단의 분포이지 사람의 가치가 아닙니다.
게임 계정은 없습니다. 여권 백업과 브라우저 데이터는 직접 보관해야 합니다. 저장 공간을 사용할 수 없거나 브라우저가 데이터를 삭제할 수 있습니다. 기기에만 있는 기록은 복구할 수 없습니다. 가져오기 전 미리보기를 확인하세요.
사이트와 다른 사람을 존중해 주세요. 괴롭힘, 불법 자료 유포, 허구를 실제 전기로 속이는 용도로 사용하지 마세요. 상실과 질병, 어려운 결정이 등장할 수 있습니다. 편안한 모드는 움직임과 소리를 줄입니다. 언제든 중단할 수 있습니다.
소프트웨어에는 MIT 라이선스 구성 요소가 포함되며 하단에서 라이선스를 확인할 수 있습니다. 통계에는 제공자의 라이선스가 적용됩니다. 외부 사이트에는 별도의 약관이 있습니다. 기능은 바뀔 수 있습니다. 문의: support@1in8billion.live.''')
save('th', '''ข้ามไปยังเนื้อหา
เมนูหลัก
เลือกภาษา
เพลง
เสียงเอฟเฟกต์
โหมดนุ่มนวล: ลดการเคลื่อนไหวและปิดเสียง
เริ่มชีวิตนี้
ดำเนินชีวิตต่อ
แบบเร็ว · ประมาณ 3 นาที
เรื่องเต็ม · ประมาณ 30 นาที
เลือกจังหวะการอ่าน
เรื่องราวของคุณจะเริ่มที่ไหน?
ลองเกิดในอีกสถานที่หนึ่ง ตั้งความปรารถนา เดินผ่านเจ็ดบท แล้วดูว่าทางเลือกของคุณทิ้งอะไรไว้บ้าง
เล่นฟรี ไม่ต้องสมัคร ความคืบหน้าเก็บไว้ในอุปกรณ์นี้
หนึ่งชีวิต เจ็ดบท
ก่อนเริ่มต้น
จุดเริ่มต้นของชีวิตใหม่
แหล่งข้อมูลและวิธีสุ่ม
เวอร์ชันนี้สุ่มสถานที่เกิดจาก 30 ประเทศ ซึ่งรวมกันคิดเป็นประมาณ {coverage}% ของการเกิดทั่วโลกในปี 2023 เราปรับน้ำหนักตามจำนวนเกิดภายในกลุ่มนี้ โอกาสในเกมจึงต่างจากสัดส่วนการเกิดของแต่ละประเทศเมื่อเทียบกับทั้งโลก
สัดส่วนการเกิดนับเด็กที่เกิดในหนึ่งปี ส่วนสัดส่วนประชากรนับคนที่ยังมีชีวิต ณ เวลาหนึ่ง เกมนี้ใช้จำนวนเกิด ไม่ใช่ประชากรทั้งหมด
นี่คือนิยายแบบโต้ตอบ ประเทศหนึ่งไม่อาจอธิบายชีวิตคนได้ทั้งหมด ครอบครัว วัฒนธรรม และโอกาสยังแตกต่างกันภายในประเทศ ฉากสมมติไม่ใช่หลักฐานเกี่ยวกับชีวิตของบุคคลจริง
เกมอิสระ ไม่ได้เกี่ยวข้องกับ 1in8b.life
เปรียบเทียบเกม
สถานที่เกิดคือจุดเริ่มต้น ไม่ใช่คำตัดสินชีวิต เกมนี้ผสานการสุ่มแบบถ่วงน้ำหนักกับฉากที่เขียนขึ้น ทางเลือกที่คุณทำจริงจะถูกบันทึกไว้ และตอนจบจะตอบรับทางเลือกเหล่านั้น
อ่านตามจังหวะของคุณ
หากพื้นที่จัดเก็บใช้งานได้ เกมจะบันทึกในเบราว์เซอร์นี้หลังทุกการตัดสินใจ เรื่องเต็มมีช่วงพักระหว่างบท ส่วนแบบเร็วพาผ่านเจ็ดช่วงเวลาสำคัญ คุณออกไปและกลับมาเล่นชีวิตที่บันทึกไว้ต่อได้ ก่อนเปลี่ยนอุปกรณ์หรือล้างข้อมูลเว็บไซต์ ให้ส่งออกรหัสสำรองจากหนังสือเดินทางชีวิต เราไม่สามารถกู้ข้อมูลที่เคยอยู่เฉพาะในอุปกรณ์ของคุณโดยไม่มีรหัสสำรองได้
แบ่งปันจุดเริ่มต้นเดียวกัน
ลิงก์ท้าทายมีรหัสเริ่มต้นสั้น ๆ รหัสที่ใช้ได้เดียวกันจะเริ่มชีวิตสมมติเดียวกัน และทางเลือกเดียวกันจะสร้างเส้นทางเดิม ทางเลือกอื่นอาจนำไปสู่ตอนจบที่ต่างกัน ลิงก์ไม่มีบันทึกส่วนตัว หนังสือเดินทาง หรือประวัติการท่องเว็บ โปสเตอร์ของเรื่องที่จบแล้วสร้างภายในอุปกรณ์นี้
เรื่องราวยังไม่ได้แปลเป็นภาษาไทย ขณะนี้จะแสดงเรื่องเต็มภาษาอังกฤษ
ชีวิตที่จบแต่ละครั้งจะเพิ่มตอนจบในคลัง หน้าที่ยังล็อกมีคำใบ้เกี่ยวกับทางเลือก ลองสำรวจตอนจบ ผู้คน สายใยความทรงจำ และสถานที่เกิด คำใบ้เชิญชวนให้ลองเส้นทางอื่น ไม่ได้รับประกันผลของชีวิตจริง
หนังสือเดินทางชีวิตรวบรวมชีวิตสมมติที่คุณเล่นจบในอุปกรณ์นี้ ส่งออกรหัสสำรองหรือนำเข้าจากอีกเบราว์เซอร์ได้ ตรวจสอบตัวอย่างก่อนเลือกรวมหรือแทนที่ความคืบหน้าปัจจุบัน
ยังไม่มีชีวิตที่เล่นจบ หน้าแรกที่ว่างอยู่เป็นของคุณ
ส่งออกหนังสือเดินทาง
นำเข้าหนังสือเดินทาง
ล้างความคืบหน้าทั้งหมด
คัดลอกรหัส
รวมข้อมูล
แทนที่
ยกเลิก
ดำเนินต่อ
บทถัดไป
กดค้างเพื่อเลือก
บันทึกในอุปกรณ์นี้แล้ว
ติดต่อ
แหล่งข้อมูล: UN DESA WPP 2024 · จำนวนเกิดปี 2023
โหมดห้องเรียน: เรื่องสมมติและข้อมูลระดับประชากร หยุดพักได้ทุกเมื่อ''','''เกิดใหม่~สุ่มจาก 30 ประเทศตามจำนวนเกิดของสหประชาชาติ ชีวิตสมมติยังไม่มีตอนจบที่กำหนดไว้
เลือกสิ่งสำคัญ~ตั้งความปรารถนา อ่านช่วงเวลาระหว่างการตัดสินใจ และพบคนที่จำการกระทำของคุณได้
พกความทรงจำไปต่อ~เล่นจนจบเพื่อสะสมตอนจบและสายใยความทรงจำ ส่งออกหนังสือเดินทางไปอีกเบราว์เซอร์ได้''','''เล่นฟรีไหม?~ฟรี ทั้งการเล่น สะสมตอนจบ และส่งออกความคืบหน้า ไม่ต้องมีบัญชีหรือชำระเงิน
หนึ่งชีวิตใช้เวลานานเท่าไร?~แบบเร็วประมาณสามนาที เรื่องเต็มประมาณสามสิบนาทีตามความเร็วในการอ่าน หยุดแล้วกลับมาต่อได้
ข้อมูลจริงไหม?~การสุ่มใช้ข้อมูลปี 2023 จาก UN WPP 2024 ตัวละครและฉากเป็นเรื่องสมมติ ไม่ใช่คำทำนาย
เลือกสถานที่เกิดได้ไหม?~ลิงก์ท้าทายประเทศสามารถกำหนดหนึ่งในประเทศที่มีให้ได้ นอกนั้นจะสุ่มตามน้ำหนักจำนวนเกิด
บันทึกไว้ที่ไหน?~เฉพาะเบราว์เซอร์นี้บนอุปกรณ์นี้ ส่งออกหนังสือเดินทางเพื่อย้ายข้อมูล การล้างข้อมูลเว็บไซต์จะลบสำเนาในเครื่อง
ต้องมีบัญชีไหม?~ไม่มีการเข้าสู่ระบบ โปรไฟล์สาธารณะ หรือเซิร์ฟเวอร์บันทึกเกม โปรดเก็บรหัสสำรองไว้เอง''','''ความคืบหน้าเกมเก็บเฉพาะในเบราว์เซอร์นี้ที่คีย์ cisheng.v1 การตั้งค่าเสียงเก็บแยกที่ cisheng:audio-v2 เราไม่สร้างบัญชีเกมหรืออัปโหลดความคืบหน้า รหัสส่งออกมีประวัติเกมสมมติ โปรดเก็บรักษาเอง การล้างพื้นที่จัดเก็บจะลบข้อมูลในเครื่อง
เราใช้ Google Analytics 4 (G-NKD2PNDL3P) วิเคราะห์การใช้เว็บไซต์ และ Microsoft Clarity (z10y02dkut) วิเคราะห์ปฏิสัมพันธ์ แผนที่ความร้อน และการเล่นเซสชันย้อนหลัง ผู้ให้บริการอาจประมวลผลคุกกี้ ข้อมูลอุปกรณ์และเครือข่าย ข้อความส่วนตัว บันทึก และรหัสนำเข้า/ส่งออกถูกปิดบังใน Clarity อย่าป้อนข้อมูลส่วนตัวหรือข้อมูลอ่อนไหว
Google AdSense (ca-pub-2031710024449901) อาจแสดงโฆษณา เราเคารพการปฏิเสธเดิม Global Privacy Control และนโยบายภูมิภาคจากเซิร์ฟเวอร์ โฆษณาที่ไม่ปรับเฉพาะบุคคลอาจยังใช้คุกกี้ ในพื้นที่ที่ต้องใช้ CMP ที่ได้รับการรับรอง เราจะไม่ร้องขอโฆษณาจนกว่าจะตรวจสอบการตั้งค่า หน้ากฎหมายไม่โหลด SDK โฆษณา
ผู้ให้บริการอาจใช้ IP คุกกี้ ข้อมูลอุปกรณ์และปฏิสัมพันธ์เพื่อส่งโฆษณา วัดผล และป้องกันการฉ้อโกง เปลี่ยนการตั้งค่าโฆษณาได้ที่นี่ ติดต่อ support@1in8billion.live นโยบายของ Google และ Microsoft การตั้งค่าเบราว์เซอร์ และกฎท้องถิ่นมีผลเช่นกัน''','''This One Life เป็นเกมสมมติฟรีเพื่อความบันเทิงและการทบทวนตนเอง ตัวละคร ทางเลือก และผลลัพธ์ไม่ทำนายสุขภาพ รายได้ ความสัมพันธ์ หรืออายุขัยของบุคคลจริง สถิติการเกิดอธิบายการกระจายของประชากร ไม่ได้วัดคุณค่าของคน
ไม่มีบัญชีเกม คุณรับผิดชอบการเก็บรหัสสำรองหนังสือเดินทางและข้อมูลเบราว์เซอร์ พื้นที่จัดเก็บอาจใช้ไม่ได้หรือถูกลบ เรากู้ความคืบหน้าที่อยู่เฉพาะในอุปกรณ์ของคุณไม่ได้ ตรวจสอบตัวอย่างก่อนรวมหรือแทนที่ข้อมูลที่นำเข้า
โปรดเคารพเว็บไซต์และผู้อื่น ห้ามใช้เพื่อคุกคาม แจกจ่ายเนื้อหาผิดกฎหมาย หรืออ้างเรื่องสมมติเป็นประวัติจริง เรื่องอาจมีความสูญเสีย ความเจ็บป่วย และการตัดสินใจยาก โหมดนุ่มนวลลดการเคลื่อนไหวและเสียง คุณหยุดได้ทุกเมื่อ
ซอฟต์แวร์มีส่วนประกอบภายใต้ MIT ดูใบอนุญาตได้จากท้ายหน้า ข้อมูลสถิติคงใบอนุญาตของผู้ให้บริการ เว็บไซต์ภายนอกมีข้อกำหนดของตนเอง คุณสมบัติอาจเปลี่ยนแปลง สอบถามที่ support@1in8billion.live''')

<?php

/*
 * Words customers type, in many languages, and the English word our products use.
 * One line for each language: en, sw, fr, es, pt, it, de, tr, ru, ar, hi, zh, id. A word of a new language or a new
 * product goes here and nowhere else. Accents do not matter in the Latin alphabet.
 */
return [
    // Things we may sell. Matched on name, category and brand only: a chair's text may mention tables.
    'things' => [
        'chair' => 'seat kiti viti chaise chaises siege silla sillas cadeira cadeiras sedia sedie stuhl stuhle stuehle sandalye sandalyeler стул стулья кресло كرسي كراسي कुर्सी कुर्सियां कुर्सियाँ 椅子 椅 kursi',
        'table' => 'meza mesa mesas tavolo tavoli tisch tische masa masalar стол столы طاولة طاولات मेज़ मेज टेबल 桌子 桌 meja',
        'sofa' => 'couch kochi makochi canape canapes sillon divano divani kanepe диван диваны أريكة كنبة सोफा सोफ़ा 沙发',
        'light' => 'lamp lighting taa lampe lampes lumiere luz luces lampara lamparas luzes lampada luce luci licht lampen isik lamba лампа лампы свет светильник مصباح إضاءة اضاءة बत्ती लाइट दीपक 灯 灯具 lampu',
        'decor' => 'decoration decorations pambo mapambo decoracion decoracao decorazione decorazioni deko dekoration dekorasyon декор украшение украшения ديكور زينة सजावट 装饰 dekorasi hiasan',
        'flower' => 'ua maua fleur fleurs flor flores fiore fiori blume blumen cicek cicekler цветок цветы زهرة زهور ورد फूल 花 bunga',
        'tent' => 'hema mahema turubai tente tentes chapiteau carpa carpas tenda tende zelt zelte cadir палатка шатер шатёр خيمة خيام तंबू टेंट 帐篷',
        'carpet' => 'rug zulia mazulia tapis alfombra alfombras tapete tapetes tappeto tappeti teppich teppiche hali ковер ковёр ковры سجادة سجاد कालीन 地毯 karpet',
        'curtain' => 'backdrop pazia mapazia rideau rideaux cortina cortinas vorhang vorhange perde занавес штора шторы ستارة ستائر पर्दा परदा 窗帘 tirai',
        'cloth' => 'linen kitambaa vitambaa nappe tissu mantel tela tecido toalha tovaglia tessuto tischdecke stoff kumas ткань скатерть قماش مفرش कपड़ा 布 桌布 kain',
        'stage' => 'jukwaa scene escenario palco buhne sahne сцена مسرح मंच 舞台 panggung',
        'furniture' => 'samani fanicha meuble meubles mueble muebles movel moveis mobile mobili mobel mobilya мебель أثاث फर्नीचर 家具 mebel furnitur',
        'phone' => 'smartphone simu telephone telefono telefonos telefone telefoni telefon handy телефон телефоны هاتف جوال موبايل फोन फ़ोन मोबाइल 手机 ponsel',
        'bag' => 'handbag mkoba mikoba begi mabegi sac sacs bolso bolsos bolsa bolsas mochila borsa borse tasche taschen canta сумка сумки حقيبة حقائب شنطة बैग थैला 包 tas',
        'shoe' => 'footwear kiatu viatu chaussure chaussures zapato zapatos sapato sapatos scarpa scarpe schuh schuhe ayakkabi обувь туфли حذاء أحذية जूता जूते 鞋 鞋子 sepatu',
        'dress' => 'gauni magauni robe robes vestido vestidos vestito vestiti abito kleid kleider elbise платье платья فستان فساتين पोशाक ड्रेस 连衣裙 裙子 gaun',
        'watch' => 'saa montre montres reloj relojes relogio relogios orologio orologi uhr uhren saat часы ساعة ساعات घड़ी 手表 arloji',
        'toy' => 'toys mdoli midoli jouet jouets juguete juguetes brinquedo brinquedos giocattolo giocattoli spielzeug oyuncak игрушка игрушки لعبة ألعاب खिलौना खिलौने 玩具 mainan',
    ],
    // Colours and shapes: also looked for in the description and the colour of a photo.
    'looks' => [
        'gold' => 'golden dhahabu dore doree dores oro dorado dorada dourado dourada ouro dorato goldene altin золото золотой золотые золотая ذهبي ذهبية ذهب सुनहरा सोना सुनहरी 金色 金 emas',
        'silver' => 'fedha argent argente plata plateado prata prateado argento silber gumus серебро серебряный серебристый فضي فضية فضة चांदी चाँदी 银色 银 perak',
        'white' => 'nyeupe cheupe vyeupe jeupe blanc blanche blancs blanches blanco blanca blancos blancas branco branca brancos brancas bianco bianca bianchi bianche weiss weisse beyaz белый белая белые أبيض بيضاء सफेद सफ़ेद 白色 白 putih',
        'black' => 'nyeusi cheusi vyeusi jeusi noir noire noirs noires negro negra negros negras preto preta pretos pretas nero nera neri nere schwarz schwarze siyah черный чёрный черная чёрная черные чёрные أسود سوداء काला काली 黑色 黑 hitam',
        'red' => 'nyekundu chekundu vyekundu jekundu rouge rouges rojo roja rojos rojas vermelho vermelha rosso rossa rossi rosse rot rote kirmizi красный красная красные أحمر حمراء लाल 红色 红 merah',
        'blue' => 'bluu bleu bleue bleus azul azules azuis blu blau blaue mavi синий синяя синие голубой أزرق زرقاء नीला नीली 蓝色 蓝 biru',
        'green' => 'kijani vert verte verts verde verdes verdi grun grune yesil зеленый зелёный зеленая зелёная أخضر خضراء हरा हरी 绿色 绿 hijau',
        'round' => 'duara mviringo rond ronde rondes redondo redonda redondos redondas rotondo rotonda rotondi rund runde yuvarlak круглый круглая круглые دائري دائرية مستدير गोल 圆形 圆 bulat bundar',
        'folding' => 'foldable kukunja pliant pliante pliantes plegable plegables dobravel dobraveis pieghevole pieghevoli klappbar klappstuhl katlanir складной складная складные للطي فولدينج फोल्डिंग 折叠 lipat',
        'set' => 'seti ensemble conjunto juego takim набор комплект طقم सेट 套装',
    ],
    // What it is for. Next to another word these put the best matches first and hide nothing.
    'uses' => 'wedding banquet event party venue hall ceremony harusi arusi sherehe shughuli tukio matukio ukumbi ukumbini kumbi mariage fete evenement boda bodas fiesta evento eventos casamento festa matrimonio nozze hochzeit feier dugun parti свадьба свадебный свадебные свадьбы праздник زفاف عرس حفلة حفلات शादी विवाह समारोह 婚礼 婚宴 宴会 活动 派对 pernikahan nikah pesta acara',
    // How or for how much somebody buys. It says nothing about the product, so it never hides one.
    'deal' => 'wholesale bulk jumla rejareja retail price prices cheap bei nafuu rahisi gros grossiste prix mayor mayoreo mayorista precio precios barato atacado preco precos ingrosso prezzo prezzi grosshandel preis preise toptan fiyat fiyati оптом опт оптовый оптовая цена цены جملة بالجملة سعر أسعار थोक कीमत दाम 批发 价格 grosir harga murah',
    'small' => 'al por en all ya vya za la wa cha kwa na the a an of for and with in or de du des le les un une pour et avec en el los las una para y con do da dos das um uma e com il lo gli i di per der die das und mit fur ein eine ve icin для и с на في من و مع के का की और लिए में 的 和 dan untuk dengan yang',
];

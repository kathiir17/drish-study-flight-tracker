// study flight — app.js
// everything except the database (db.js). sections:
//   setup · cities · globe maths · sky and globe drawing · touch, mouse and zoom ·
//   audio · pomodoro · flight timing · interface · history · start-up
'use strict';

// ── Setup ─────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const canvas = $('globe');
const ctx = canvas.getContext('2d');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const fmtNum = n => Math.round(n).toLocaleString('en-GB');

// ── Cities ────────────────────────────────────────────────
const CITIES = [
  {n:'london',lat:51.51,lng:-0.13,c:'united kingdom'},{n:'paris',lat:48.86,lng:2.35,c:'france'},
  {n:'new york',lat:40.71,lng:-74.01,c:'united states'},{n:'tokyo',lat:35.69,lng:139.69,c:'japan'},
  {n:'sydney',lat:-33.87,lng:151.21,c:'australia'},{n:'dubai',lat:25.20,lng:55.27,c:'united arab emirates'},
  {n:'singapore',lat:1.35,lng:103.82,c:'singapore'},{n:'são paulo',lat:-23.55,lng:-46.63,c:'brazil'},
  {n:'cairo',lat:30.04,lng:31.24,c:'egypt'},{n:'mumbai',lat:19.08,lng:72.88,c:'india'},
  {n:'los angeles',lat:34.05,lng:-118.24,c:'united states'},{n:'nairobi',lat:-1.29,lng:36.82,c:'kenya'},
  {n:'moscow',lat:55.75,lng:37.62,c:'russia'},{n:'beijing',lat:39.90,lng:116.41,c:'china'},
  {n:'cape town',lat:-33.92,lng:18.42,c:'south africa'},{n:'mexico city',lat:19.43,lng:-99.13,c:'mexico'},
  {n:'shanghai',lat:31.23,lng:121.47,c:'china'},{n:'delhi',lat:28.61,lng:77.21,c:'india'},
  {n:'istanbul',lat:41.01,lng:28.95,c:'türkiye'},{n:'osaka',lat:34.69,lng:135.50,c:'japan'},
  {n:'karachi',lat:24.86,lng:67.01,c:'pakistan'},{n:'dhaka',lat:23.72,lng:90.41,c:'bangladesh'},
  {n:'bangkok',lat:13.76,lng:100.50,c:'thailand'},{n:'kolkata',lat:22.57,lng:88.36,c:'india'},
  {n:'lagos',lat:6.52,lng:3.38,c:'nigeria'},{n:'kinshasa',lat:-4.32,lng:15.32,c:'dr congo'},
  {n:'jakarta',lat:-6.21,lng:106.85,c:'indonesia'},{n:'seoul',lat:37.57,lng:126.98,c:'south korea'},
  {n:'taipei',lat:25.03,lng:121.56,c:'taiwan'},{n:'hong kong',lat:22.32,lng:114.17,c:'hong kong'},
  {n:'kuala lumpur',lat:3.14,lng:101.69,c:'malaysia'},{n:'manila',lat:14.60,lng:120.98,c:'philippines'},
  {n:'bogotá',lat:4.71,lng:-74.07,c:'colombia'},{n:'lima',lat:-12.05,lng:-77.04,c:'peru'},
  {n:'santiago',lat:-33.45,lng:-70.67,c:'chile'},{n:'buenos aires',lat:-34.60,lng:-58.38,c:'argentina'},
  {n:'johannesburg',lat:-26.20,lng:28.04,c:'south africa'},{n:'casablanca',lat:33.59,lng:-7.62,c:'morocco'},
  {n:'accra',lat:5.56,lng:-0.20,c:'ghana'},{n:'addis ababa',lat:9.03,lng:38.74,c:'ethiopia'},
  {n:'riyadh',lat:24.69,lng:46.72,c:'saudi arabia'},{n:'tehran',lat:35.69,lng:51.39,c:'iran'},
  {n:'baghdad',lat:33.34,lng:44.40,c:'iraq'},{n:'lahore',lat:31.55,lng:74.34,c:'pakistan'},
  {n:'chicago',lat:41.88,lng:-87.70,c:'united states'},{n:'toronto',lat:43.72,lng:-79.40,c:'canada'},
  {n:'miami',lat:25.77,lng:-80.19,c:'united states'},{n:'vancouver',lat:49.25,lng:-123.12,c:'canada'},
  {n:'amsterdam',lat:52.37,lng:4.90,c:'netherlands'},{n:'berlin',lat:52.52,lng:13.40,c:'germany'},
  {n:'madrid',lat:40.42,lng:-3.70,c:'spain'},{n:'rome',lat:41.90,lng:12.50,c:'italy'},
  {n:'lisbon',lat:38.72,lng:-9.14,c:'portugal'},{n:'vienna',lat:48.21,lng:16.37,c:'austria'},
  {n:'warsaw',lat:52.23,lng:21.01,c:'poland'},{n:'stockholm',lat:59.33,lng:18.07,c:'sweden'},
  {n:'auckland',lat:-36.86,lng:174.76,c:'new zealand'},{n:'melbourne',lat:-37.81,lng:144.96,c:'australia'},
  {n:'houston',lat:29.76,lng:-95.37,c:'united states'},{n:'anchorage',lat:61.22,lng:-149.90,c:'united states'},
  {n:'havana',lat:23.14,lng:-82.36,c:'cuba'},{n:'caracas',lat:10.48,lng:-66.88,c:'venezuela'},
  {n:'la paz',lat:-16.50,lng:-68.15,c:'bolivia'},{n:'dakar',lat:14.72,lng:-17.47,c:'senegal'},
  {n:'almaty',lat:43.22,lng:76.85,c:'kazakhstan'},{n:'tashkent',lat:41.30,lng:69.24,c:'uzbekistan'},
  {n:'ulaanbaatar',lat:47.91,lng:106.88,c:'mongolia'},{n:'krasnoyarsk',lat:56.01,lng:92.87,c:'russia'},
  {n:'perth',lat:-31.95,lng:115.86,c:'australia'},{n:'jaffna',lat:9.67,lng:80.02,c:'sri lanka'},
  // added nov 2026: every city has another within a 1h30 flight (gaps only across open ocean),
  // plus empty land filled in and a few island stepping-stones
  {n:'bordeaux',lat:44.84,lng:-0.58,c:'france'},{n:'cusco',lat:-13.53,lng:-71.97,c:'peru'},
  {n:'jaipur',lat:26.91,lng:75.79,c:'india'},{n:'minsk',lat:53.90,lng:27.56,c:'belarus'},
  {n:'mendoza',lat:-32.89,lng:-68.84,c:'argentina'},{n:'islamabad',lat:33.68,lng:73.05,c:'pakistan'},
  {n:'maracaibo',lat:10.65,lng:-71.64,c:'venezuela'},{n:'antalya',lat:36.90,lng:30.71,c:'türkiye'},
  {n:'muscat',lat:23.59,lng:58.41,c:'oman'},{n:'hohhot',lat:40.84,lng:111.75,c:'china'},
  {n:'bengaluru',lat:12.97,lng:77.59,c:'india'},{n:'belgrade',lat:44.79,lng:20.45,c:'serbia'},
  {n:'amman',lat:31.95,lng:35.93,c:'jordan'},{n:'varanasi',lat:25.32,lng:82.97,c:'india'},
  {n:'phuket',lat:7.88,lng:98.39,c:'thailand'},{n:'irkutsk',lat:52.29,lng:104.30,c:'russia'},
  {n:'monterrey',lat:25.69,lng:-100.32,c:'mexico'},{n:'upington',lat:-28.45,lng:21.26,c:'south africa'},
  {n:'yangon',lat:16.84,lng:96.17,c:'myanmar'},{n:'porto alegre',lat:-30.03,lng:-51.23,c:'brazil'},
  {n:'libreville',lat:0.42,lng:9.47,c:'gabon'},{n:'kingston',lat:17.97,lng:-76.79,c:'jamaica'},
  {n:'da nang',lat:16.05,lng:108.22,c:'vietnam'},{n:'juba',lat:4.86,lng:31.57,c:'south sudan'},
  {n:'atlanta',lat:33.75,lng:-84.39,c:'united states'},{n:'new orleans',lat:29.95,lng:-90.07,c:'united states'},
  {n:'salta',lat:-24.79,lng:-65.41,c:'argentina'},{n:'iquitos',lat:-3.75,lng:-73.25,c:'peru'},
  {n:'phoenix',lat:33.45,lng:-112.07,c:'united states'},{n:'chihuahua',lat:28.63,lng:-106.07,c:'mexico'},
  {n:'boise',lat:43.62,lng:-116.20,c:'united states'},{n:'las vegas',lat:36.17,lng:-115.14,c:'united states'},
  {n:'kisangani',lat:0.52,lng:25.20,c:'dr congo'},{n:'mbandaka',lat:0.05,lng:18.26,c:'dr congo'},
  {n:'asmara',lat:15.32,lng:38.93,c:'eritrea'},{n:'jeddah',lat:21.49,lng:39.19,c:'saudi arabia'},
  {n:'juneau',lat:58.30,lng:-134.42,c:'united states'},{n:'prince george',lat:53.92,lng:-122.75,c:'canada'},
  {n:'nouadhibou',lat:20.94,lng:-17.04,c:'mauritania'},{n:'las palmas',lat:28.12,lng:-15.43,c:'spain'},
  {n:'kerikeri',lat:-35.23,lng:173.95,c:'new zealand'},{n:'norfolk island',lat:-29.06,lng:167.96,c:'australia'},
  {n:'lord howe island',lat:-31.55,lng:159.08,c:'australia'},{n:'windhoek',lat:-22.56,lng:17.07,c:'namibia'},
  {n:'lubango',lat:-14.92,lng:13.49,c:'angola'},{n:'luanda',lat:-8.84,lng:13.23,c:'angola'},
  {n:'kuching',lat:1.55,lng:110.35,c:'malaysia'},{n:'kota kinabalu',lat:5.98,lng:116.07,c:'malaysia'},
  {n:'cebu',lat:10.32,lng:123.89,c:'philippines'},{n:'adelaide',lat:-34.93,lng:138.60,c:'australia'},
  {n:'ceduna',lat:-32.13,lng:133.68,c:'australia'},{n:'forrest',lat:-30.84,lng:128.11,c:'australia'},
  {n:'kalgoorlie',lat:-30.75,lng:121.47,c:'australia'},{n:'carnarvon',lat:-24.88,lng:113.66,c:'australia'},
  {n:'port hedland',lat:-20.31,lng:118.58,c:'australia'},{n:'broome',lat:-17.96,lng:122.24,c:'australia'},
  {n:'kupang',lat:-10.18,lng:123.61,c:'indonesia'},{n:'denpasar',lat:-8.65,lng:115.22,c:'indonesia'},
  {n:'edinburgh',lat:55.95,lng:-3.19,c:'united kingdom'},{n:'tórshavn',lat:62.01,lng:-6.77,c:'faroe islands'},
  {n:'reykjavík',lat:64.15,lng:-21.94,c:'iceland'},{n:'kulusuk',lat:65.57,lng:-37.19,c:'greenland'},
  {n:'nuuk',lat:64.18,lng:-51.72,c:'greenland'},{n:'iqaluit',lat:63.75,lng:-68.52,c:'canada'},
  {n:'kuujjuaq',lat:58.10,lng:-68.40,c:'canada'},{n:'chibougamau',lat:49.91,lng:-74.37,c:'canada'},
  {n:'xining',lat:36.62,lng:101.78,c:'china'},{n:'astana',lat:51.17,lng:71.45,c:'kazakhstan'},
  {n:'syktyvkar',lat:61.67,lng:50.84,c:'russia'},{n:'herat',lat:34.35,lng:62.20,c:'afghanistan'},
  {n:'harare',lat:-17.83,lng:31.05,c:'zimbabwe'},{n:'aktobe',lat:50.28,lng:57.17,c:'kazakhstan'},
  {n:'porto velho',lat:-8.76,lng:-63.90,c:'brazil'},{n:'khanty-mansiysk',lat:61.00,lng:69.02,c:'russia'},
  {n:'denver',lat:39.74,lng:-104.99,c:'united states'},{n:'harbin',lat:45.80,lng:126.53,c:'china'},
  {n:'hovd',lat:48.00,lng:91.64,c:'mongolia'},{n:'chongqing',lat:29.56,lng:106.55,c:'china'},
  {n:'brasília',lat:-15.79,lng:-47.88,c:'brazil'},{n:'kano',lat:12.00,lng:8.52,c:'nigeria'},
  {n:'alice springs',lat:-23.70,lng:133.88,c:'australia'},{n:'cuiabá',lat:-15.60,lng:-56.10,c:'brazil'},
  {n:'volgograd',lat:48.71,lng:44.51,c:'russia'},{n:'são gabriel da cachoeira',lat:-0.13,lng:-67.09,c:'brazil'},
  {n:'boa vista',lat:2.82,lng:-60.67,c:'brazil'},{n:'santarém',lat:-2.44,lng:-54.71,c:'brazil'},
  {n:'ouagadougou',lat:12.37,lng:-1.53,c:'burkina faso'},{n:'lubumbashi',lat:-11.66,lng:27.48,c:'dr congo'},
  {n:'fort mcmurray',lat:56.73,lng:-111.38,c:'canada'},{n:'nukus',lat:42.46,lng:59.60,c:'uzbekistan'},
  {n:'n\'djamena',lat:12.13,lng:15.06,c:'chad'},{n:'faya-largeau',lat:17.92,lng:19.11,c:'chad'},
  {n:'el fasher',lat:13.63,lng:25.35,c:'sudan'},{n:'kufra',lat:24.18,lng:23.31,c:'libya'},
  {n:'sebha',lat:27.04,lng:14.43,c:'libya'},{n:'oulu',lat:65.01,lng:25.47,c:'finland'},
  {n:'novosibirsk',lat:55.03,lng:82.92,c:'russia'},{n:'honolulu',lat:21.31,lng:-157.86,c:'united states'},
  {n:'suva',lat:-18.14,lng:178.44,c:'fiji'},{n:'papeete',lat:-17.54,lng:-149.57,c:'french polynesia'},
  {n:'nouméa',lat:-22.28,lng:166.46,c:'new caledonia'},{n:'port vila',lat:-17.73,lng:168.32,c:'vanuatu'},
  {n:'malé',lat:4.18,lng:73.51,c:'maldives'},{n:'port louis',lat:-20.16,lng:57.50,c:'mauritius'},
  {n:'victoria',lat:-4.62,lng:55.45,c:'seychelles'},{n:'praia',lat:14.93,lng:-23.51,c:'cabo verde'},
  {n:'ponta delgada',lat:37.74,lng:-25.68,c:'portugal'},{n:'longyearbyen',lat:78.22,lng:15.65,c:'svalbard'},
  {n:'easter island',lat:-27.11,lng:-109.35,c:'chile'},
];
// One fun fact per city (shown on the landed card, the "fun facts" toggle, passes, map and stats).
// Each was checked against a source: see city-facts-sources.md. Keep them lowercase, ≤120 characters.
const CITY_FACTS = {
  "london": "the tube is the world's oldest underground railway: its first trains ran in 1863, pulled by steam engines",
  "paris": "paris has its own little statue of liberty on an island in the seine, gazing west towards its big sister",
  "new york": "the library's stone lions are called patience and fortitude, named by the mayor in the 1930s to cheer the city on",
  "tokyo": "shinjuku is the world's busiest train station, with millions of people passing through every day",
  "sydney": "the opera house roof is covered in more than a million tiles, all made in sweden",
  "dubai": "high up in the burj khalifa, people break their ramadan fast a few minutes later: the sun sets later up there",
  "singapore": "singapore names new orchids after famous visitors: there's one for nelson mandela and one for shah rukh khan",
  "são paulo": "home to the biggest japanese community outside japan, centred on the lantern-lit liberdade district",
  "cairo": "al-azhar, founded around 970, is one of the oldest universities in the world that's still teaching",
  "mumbai": "home to the world's biggest paj",
  "los angeles": "it's named after the virgin mary, \"our lady, queen of the angels\", rather than after angels themselves",
  "nairobi": "nairobi has a national park inside the city, so you can spot giraffes with skyscrapers behind them",
  "moscow": "some metro stations have chandeliers and marble halls: they were built as \"palaces for the people\"",
  "beijing": "legend says the forbidden city has 9,999 rooms, one short of heaven's; surveys count about 8,886",
  "cape town": "table mountain alone has around 2,200 kinds of plant, more than the whole of the uk",
  "mexico city": "the aztecs built it on an island in a lake, and the old lakebed means it still sinks a little each year",
  "shanghai": "its maglev train floats on magnets and whisks you 30 km to the airport in about 8 minutes",
  "delhi": "the iron pillar at the qutb complex has stood outside for about 1,600 years with barely any rust",
  "istanbul": "istanbul sits on two continents, so lots of people ride a ferry from asia to europe on their way to work",
  "osaka": "osaka's food motto is \"kuidaore\": eat until you drop, or until your wallet gives up",
  "karachi": "karachi is home to the edhi foundation, which holds the record for the world's largest volunteer ambulance service",
  "dhaka": "called the rickshaw capital of the world, and its hand-painted rickshaw art is on unesco's heritage list",
  "bangkok": "bangkok's full ceremonial name is 168 letters long, the longest place name in the world",
  "kolkata": "the howrah bridge has no nuts or bolts: its whole steel frame is held together with rivets",
  "lagos": "lagos is portuguese for \"lakes\", but locals often still call their city by its yoruba name, eko",
  "kinshasa": "kinshasa and brazzaville are the world's closest pair of capital cities, with just a river between them",
  "jakarta": "under the dutch, jakarta was called batavia, after an ancient tribe the dutch saw as their ancestors",
  "seoul": "a motorway once covered seoul's cheonggyecheon stream, so the city tore it down and brought the stream back",
  "taipei": "taipei 101 hides a 660-tonne golden ball that stops it swaying in the wind, and the ball has its own mascot",
  "hong kong": "hong kong's 800-metre chain of hillside escalators runs downhill in the morning rush, then uphill the rest of the day",
  "kuala lumpur": "kuala lumpur means \"muddy confluence\": the city grew up right where two rivers meet",
  "manila": "manila's binondo, set up in 1594, is often called the oldest chinatown in the world",
  "bogotá": "every sunday, more than 100 km of bogotá's roads close to cars so people can cycle, skate and stroll",
  "lima": "lima almost never gets proper rain, just a soft misty drizzle that locals call garúa",
  "santiago": "chileans have \"once\" (eleven): a cosy teatime meal, often eaten instead of dinner, at nowhere near 11",
  "buenos aires": "avenida 9 de julio is so wide it fills a whole city block, with up to seven lanes each way",
  "johannesburg": "vilakazi street in soweto was home to two nobel peace prize winners: nelson mandela and desmond tutu",
  "casablanca": "the hassan ii mosque stands partly over the atlantic, and its prayer-hall roof slides open to the sky",
  "accra": "accra comes from \"nkran\", the akan word for ants, after the anthills that once dotted the land around it",
  "addis ababa": "addis ababa means \"new flower\", a name picked by empress taytu in the 1880s",
  "riyadh": "riyadh means \"gardens\", after the date-palm orchards and oasis towns it grew from",
  "tehran": "tehran's grand bazaar is a maze of more than 10 km of corridors, with mosques and banks tucked inside",
  "baghdad": "baghdad began in the 760s as a perfectly round city, with four gates and a palace at its centre",
  "lahore": "the novel kim opens with its hero sitting astride lahore's giant zamzama cannon, outside the museum",
  "chicago": "every st patrick's day chicago dyes its river bright green, a tradition going since 1962",
  "toronto": "under downtown toronto runs path, about 30 km of walkways lined with shops, so you can dodge the winter",
  "miami": "miami is the only major us city founded by a woman: julia tuttle, who owned the land it was built on",
  "vancouver": "stanley park is about a fifth bigger than new york's central park, with forest right next to downtown",
  "amsterdam": "many canal houses lean forward on purpose, so furniture hoisted up by the hook on top doesn't bump the windows",
  "berlin": "berlin has nearly 1,000 bridges, more than twice as many as venice",
  "madrid": "guinness lists madrid's botín, said to date from 1725, as the oldest restaurant in the world",
  "rome": "the coins people toss into the trevi fountain are scooped up and given to charity",
  "lisbon": "lisbon's livraria bertrand opened in 1732 and is the world's oldest bookshop that's still open",
  "vienna": "vienna's schönbrunn zoo opened in 1752, making it the oldest zoo in the world still running",
  "warsaw": "marie curie was born in warsaw, and she's still the only person with nobel prizes in two different sciences",
  "stockholm": "over 90 of stockholm's 100 metro stations are decorated with art: \"the world's longest art gallery\"",
  "auckland": "auckland is built on a field of about 50 volcanoes, including mount eden and rangitoto island",
  "melbourne": "melbourne has the biggest tram network in the world, with about 250 km of track",
  "houston": "after landing on the moon in 1969, neil armstrong's first message began \"houston, tranquility base here\"",
  "anchorage": "anchorage's lake hood is one of the busiest seaplane bases on earth, buzzing with little float planes",
  "havana": "havana's coppelia ice cream park, named after a ballet, serves thousands of scoops to happy queues every day",
  "caracas": "the university's concert hall is tuned by 31 floating \"clouds\" made by the artist alexander calder",
  "la paz": "la paz has the world's longest city cable car network, gliding people up and down the mountainside",
  "dakar": "dakar is the westernmost city on mainland africa: next stop west, the open atlantic",
  "almaty": "almaty is probably named after apples, and the wild apples in its hills are ancestors of the ones we eat",
  "tashkent": "tashkent is traditionally said to mean \"stone city\", from the turkic \"tash\" (stone) and \"kent\" (city)",
  "ulaanbaatar": "ulaanbaatar is the coldest capital city in the world, with winter nights below −30°c",
  "krasnoyarsk": "krasnoyarsk's big bridge over the yenisei river is pictured on russia's 10-rouble banknote",
  "perth": "a dutch explorer mistook the quokkas near perth for giant rats, so he named the island \"rats' nest\": rottnest",
  "jaffna": "home to the world's 2nd biggest paj",
  "bordeaux": "bordeaux's \"water mirror\" is a huge granite square under just 2 cm of water, made for reflections and splashing",
  "cusco": "inca walls here fit so snugly without mortar that, it's said, you can't slide a knife blade between the stones",
  "jaipur": "jaipur was painted pink to welcome a visiting prince in 1876, and the old city is still kept pink by law",
  "minsk": "minsk's national library is shaped like a giant 26-sided gem, a rhombicuboctahedron",
  "mendoza": "mendoza is in a desert, but little stone channels along its streets water about 100,000 trees",
  "islamabad": "islamabad's faisal mosque has no dome: it's shaped like a giant desert tent instead",
  "maracaibo": "lake maracaibo gets more lightning than anywhere else on earth, flickering on well over 100 nights a year",
  "antalya": "antalya's grand marble gate was built to honour the roman emperor hadrian, who visited in 130 ad",
  "muscat": "muscat's grand mosque has a 21-tonne hand-knotted carpet that took 600 weavers four years to make",
  "hohhot": "hohhot means \"blue city\" in mongolian, a colour tied to the sky",
  "bengaluru": "legend says a lost king was fed boiled beans here, so he called it \"town of boiled beans\": bengaluru",
  "belgrade": "belgrade means \"white city\", perhaps after the pale limestone it sits on, right where two rivers meet",
  "amman": "amman was once called philadelphia, and it still has a 6,000-seat roman theatre right downtown",
  "varanasi": "varanasi is one of the oldest continuously lived-in cities on earth, with more than 80 riverside ghats",
  "phuket": "phuket's name most likely comes from the malay word \"bukit\", meaning hill, which is how it looks from the sea",
  "irkutsk": "nearby lake baikal is the deepest lake on earth and holds about a fifth of the world's unfrozen fresh water",
  "monterrey": "monterrey's skyline is crowned by cerro de la silla, a mountain shaped like a horse's saddle",
  "upington": "upington's airport has a runway about 4.9 km long, one of the longest in the world, built for the kalahari heat",
  "yangon": "the tip of yangon's golden shwedagon pagoda is studded with thousands of diamonds and rubies",
  "porto alegre": "porto alegre means \"joyful port\", and it's also nicknamed \"smile city\"",
  "libreville": "libreville is french for \"free town\": it was founded in 1849 as a new home for freed people",
  "kingston": "bob marley's old house on hope road in kingston is now a museum all about him",
  "da nang": "da nang's dragon bridge is shaped like a dragon, and on weekend nights it breathes real fire and water",
  "juba": "juba is the capital of the world's newest country, south sudan, independent since 2011",
  "atlanta": "coca-cola was invented in atlanta in 1886 by a pharmacist, and first sold at a pharmacy for five cents a glass",
  "new orleans": "new orleans is known as the birthplace of jazz, which grew up on its streets in the early 1900s",
  "salta": "salta's \"train to the clouds\" climbs to about 4,220 m, crossing a viaduct high in the andes",
  "iquitos": "iquitos is the largest city on earth you can't drive to: you arrive by amazon riverboat or by plane",
  "phoenix": "phoenix gets more sunshine than any other big city on earth, nearly 3,900 hours a year",
  "chihuahua": "the tiny chihuahua dog is named after this part of mexico, where outsiders first found the breed",
  "boise": "boise's name probably comes from the french \"les bois\", the woods, after the trees along its river",
  "las vegas": "las vegas is spanish for \"the meadows\", after green springs that once bubbled up in the desert here",
  "kisangani": "just upriver of kisangani, the congo tumbles over boyoma falls, often called the biggest waterfall by volume",
  "mbandaka": "mbandaka sits almost exactly on the equator: the line passes just a few km south of town",
  "asmara": "asmara has a 1930s petrol station shaped like an aeroplane, and the whole city is a unesco site",
  "jeddah": "jeddah's king fahd fountain shoots seawater 312 m into the sky, the tallest fountain in the world",
  "juneau": "juneau is the only us mainland state capital with no road in: you arrive by boat or by plane",
  "prince george": "prince george's mascot is mr. pg, an 8-metre-tall figure built to celebrate the city's forests",
  "nouadhibou": "the iron ore trains that end at nouadhibou can be up to 3 km long, among the longest trains on earth",
  "las palmas": "columbus stopped at las palmas in 1492 to fix one of his ships before sailing across the atlantic",
  "kerikeri": "kerikeri has new zealand's oldest building, a wooden house from 1822, and its oldest stone one next door",
  "norfolk island": "many islanders descend from the bounty's crew and speak norf'k, a mix of old english and tahitian",
  "lord howe island": "its giant stick insect, the \"tree lobster\", was thought extinct until 24 were found on a nearby sea stack in 2001",
  "windhoek": "windhoek probably means \"windy corner\" in afrikaans, and its older names point to its hot springs",
  "lubango": "lubango has its own giant christ statue on a hilltop, inspired by the famous one in rio",
  "luanda": "luanda was founded in 1576, making it one of the oldest cities built by europeans in africa",
  "kuching": "kuching may be named after the malay word for cat, and it leans right in: cat statues and a whole cat museum",
  "kota kinabalu": "kota kinabalu is named after nearby mount kinabalu, the tallest mountain in malaysia and on borneo",
  "cebu": "anthony bourdain tried cebu's lechon, a whole roast pig, and called it the \"best pig ever\"",
  "adelaide": "adelaide's city centre is wrapped in a ring of parkland, planned that way all the way back in 1836",
  "ceduna": "ceduna throws an oyster festival every year, celebrating the oysters grown in its clear, clean bays",
  "forrest": "tiny forrest sits on the world's longest straight railway track: about 478 km without a single bend",
  "kalgoorlie": "kalgoorlie's super pit gold mine is about 3.5 km long and over 600 m deep, right on the edge of town",
  "carnarvon": "carnarvon's nasa station sent the command that pointed apollo astronauts towards the moon",
  "port hedland": "flatback sea turtles, which nest only in australia, lay their eggs right on port hedland's main beach",
  "broome": "at low tide under a rising full moon, broome's mudflats glow like a \"staircase to the moon\"",
  "kupang": "after the bounty mutiny, captain bligh steered a tiny open boat about 6,700 km to safety in kupang",
  "denpasar": "on nyepi, bali's day of silence, the whole island goes quiet for 24 hours, and even the airport closes",
  "edinburgh": "every august edinburgh hosts the fringe, the world's biggest arts festival, where anyone can put on a show",
  "tórshavn": "tórshavn's little tinganes peninsula has hosted a parliament since viking times, one of the oldest anywhere",
  "reykjavík": "reykjavík is the northernmost capital of any country, and hot spring water keeps its pavements free of ice",
  "kulusuk": "kulusuk is a tiny village of about 200 people on an island off greenland's icy east coast",
  "nuuk": "nuuk's tourist office was built with a giant postbox, ready for letters to santa",
  "iqaluit": "iqaluit means \"place of many fish\" in inuktitut, after the arctic char in its river",
  "kuujjuaq": "kuujjuaq means \"great river\" in inuktitut, and it's the biggest inuit community in northern quebec",
  "chibougamau": "chibougamau is a cree name, usually translated as \"gathering place\"",
  "xining": "xining is where the qinghai–tibet railway begins, the highest railway in the world, climbing past 5,000 m",
  "astana": "astana has changed its name six times since 1830, and today's name simply means \"capital\" in kazakh",
  "syktyvkar": "syktyvkar is komi for \"town on the sysola\", the river it sits beside",
  "herat": "herat's great mosque glows with blue mosaics, made from tiny chipped tiles fitted together by hand",
  "harare": "every october harare's streets turn purple as its jacaranda trees burst into bloom",
  "aktobe": "aktobe means \"white hill\" in kazakh, after the heights where the first settlement stood",
  "porto velho": "porto velho means \"old port\", and it sits on the madeira, one of the amazon's biggest tributaries",
  "khanty-mansiysk": "khanty-mansiysk sits just upriver from where the irtysh meets the mighty ob, and hosts biathlon world cups",
  "denver": "a step on denver's capitol is marked \"one mile above sea level\", which is how it's the mile high city",
  "harbin": "every winter harbin builds a glowing city of ice, from blocks sawn out of its frozen river",
  "hovd": "hovd is home to people from more than ten ethnic groups, a real mix for a small mongolian city",
  "chongqing": "in chongqing a monorail runs right through a 19-storey block of flats, with a station inside it",
  "brasília": "brasília was built from scratch in about 41 months, in a shape often compared to an aeroplane",
  "kano": "kano's kofar mata dye pits have been turning cloth indigo-blue for more than 500 years",
  "alice springs": "alice springs holds a boat race on a dry riverbed: crews run along the sand inside bottomless boats",
  "cuiabá": "an obelisk in cuiabá marks what was long reckoned the exact centre of south america",
  "volgograd": "volgograd is named after the volga, the river it stretches along for kilometres",
  "são gabriel da cachoeira": "the first town in brazil to make indigenous languages official, right alongside portuguese",
  "boa vista": "boa vista is the only brazilian state capital entirely north of the equator, so its seasons run backwards",
  "santarém": "at santarém the blue tapajós and the milky amazon flow side by side for kilometres without mixing",
  "ouagadougou": "every two years ouagadougou hosts fespaco, africa's biggest film festival",
  "lubumbashi": "lubumbashi was built around a copper smelter in 1910, and it's still the heart of congo's copper country",
  "fort mcmurray": "fort mcmurray sits deep in the boreal forest, right where four rivers meet",
  "nukus": "a museum in desert nukus hides one of the world's biggest collections of russian avant-garde art",
  "n'djamena": "n'djamena sits where two rivers meet, with cameroon just a short bridge away across the water",
  "faya-largeau": "faya-largeau is an oasis deep in the sahara, where date palm groves grow in the middle of the desert",
  "el fasher": "el fasher grew up in the late 1700s around the palace of the sultans of darfur",
  "kufra": "kufra's farms are giant green circles about 1 km across, watered from ancient groundwater and seen from space",
  "sebha": "sebha's hilltop fort is pictured on the back of libya's ten-dinar banknote",
  "oulu": "every summer oulu hosts the air guitar world championships, rocking out on invisible guitars since 1996",
  "novosibirsk": "novosibirsk began in 1893 as a camp for the builders of a trans-siberian railway bridge over the ob",
  "honolulu": "honolulu's ʻiolani palace is the only royal palace in the us, and it had electric lights by 1886",
  "suva": "suva gets about 3 metres of rain a year, which keeps its gardens wonderfully lush and green",
  "papeete": "papeete roughly means \"water from a basket\", after an old taboo that changed the everyday word for water",
  "nouméa": "nouméa sits on one of the world's largest lagoons, a unesco site ringed by a barrier reef 1,500 km long",
  "port vila": "near port vila you can post a waterproof postcard at the world's first underwater post office",
  "malé": "malé fits over 200,000 people on an island of about 2 km², making it one of the most crowded cities on earth",
  "port louis": "port louis has a museum for the 1847 \"blue penny\", one of the rarest postage stamps in the world",
  "victoria": "victoria's little silver clock tower is a copy of \"little ben\", a clock in london",
  "praia": "praia's old town sits up on a flat-topped hill called the plateau, looking down over the port",
  "ponta delgada": "in the 1800s ponta delgada's port grew by shipping pineapples and tea to europe",
  "longyearbyen": "just outside longyearbyen, a vault inside a frozen mountain stores over a million seed samples from around the world",
  "easter island": "easter island has nearly 900 giant moai statues, almost all carved from the rock of one volcano",
};
for (const c of CITIES) c.fact = CITY_FACTS[c.n] || '';
// Each city's main airport code, for the boarding passes.
const AIRPORTS = {
  'london':'LHR', 'paris':'CDG', 'new york':'JFK', 'tokyo':'HND', 'sydney':'SYD', 'dubai':'DXB', 'singapore':'SIN',
  'são paulo':'GRU', 'cairo':'CAI', 'mumbai':'BOM', 'los angeles':'LAX', 'nairobi':'NBO', 'moscow':'SVO', 'beijing':'PEK',
  'cape town':'CPT', 'mexico city':'MEX', 'shanghai':'PVG', 'delhi':'DEL', 'istanbul':'IST', 'osaka':'KIX', 'karachi':'KHI',
  'dhaka':'DAC', 'bangkok':'BKK', 'kolkata':'CCU', 'lagos':'LOS', 'kinshasa':'FIH', 'jakarta':'CGK', 'seoul':'ICN',
  'taipei':'TPE', 'hong kong':'HKG', 'kuala lumpur':'KUL', 'manila':'MNL', 'bogotá':'BOG', 'lima':'LIM', 'santiago':'SCL',
  'buenos aires':'EZE', 'johannesburg':'JNB', 'casablanca':'CMN', 'accra':'ACC', 'addis ababa':'ADD', 'riyadh':'RUH',
  'tehran':'IKA', 'baghdad':'BGW', 'lahore':'LHE', 'chicago':'ORD', 'toronto':'YYZ', 'miami':'MIA', 'vancouver':'YVR',
  'amsterdam':'AMS', 'berlin':'BER', 'madrid':'MAD', 'rome':'FCO', 'lisbon':'LIS', 'vienna':'VIE', 'warsaw':'WAW',
  'stockholm':'ARN', 'auckland':'AKL', 'melbourne':'MEL', 'houston':'IAH', 'anchorage':'ANC', 'havana':'HAV',
  'caracas':'CCS', 'la paz':'LPB', 'dakar':'DSS', 'almaty':'ALA', 'tashkent':'TAS', 'ulaanbaatar':'UBN',
  'krasnoyarsk':'KJA', 'perth':'PER', 'jaffna':'JAF',
  'bordeaux':'BOD', 'cusco':'CUZ', 'jaipur':'JAI', 'minsk':'MSQ', 'mendoza':'MDZ', 'islamabad':'ISB', 'maracaibo':'MAR',
  'antalya':'AYT', 'muscat':'MCT', 'hohhot':'HET', 'bengaluru':'BLR', 'belgrade':'BEG', 'amman':'AMM', 'varanasi':'VNS',
  'phuket':'HKT', 'irkutsk':'IKT', 'monterrey':'MTY', 'upington':'UTN', 'yangon':'RGN', 'porto alegre':'POA', 'libreville':'LBV',
  'kingston':'KIN', 'da nang':'DAD', 'juba':'JUB', 'atlanta':'ATL', 'new orleans':'MSY', 'salta':'SLA', 'iquitos':'IQT',
  'phoenix':'PHX', 'chihuahua':'CUU', 'boise':'BOI', 'las vegas':'LAS', 'kisangani':'FKI', 'mbandaka':'MDK', 'asmara':'ASM',
  'jeddah':'JED', 'juneau':'JNU', 'prince george':'YXS', 'nouadhibou':'NDB', 'las palmas':'LPA', 'kerikeri':'KKE', 'norfolk island':'NLK',
  'lord howe island':'LDH', 'windhoek':'WDH', 'lubango':'SDD', 'luanda':'LAD', 'kuching':'KCH', 'kota kinabalu':'BKI', 'cebu':'CEB',
  'adelaide':'ADL', 'ceduna':'CED', 'forrest':'FOS', 'kalgoorlie':'KGI', 'carnarvon':'CVQ', 'port hedland':'PHE', 'broome':'BME',
  'kupang':'KOE', 'denpasar':'DPS', 'edinburgh':'EDI', 'tórshavn':'FAE', 'reykjavík':'KEF', 'kulusuk':'KUS', 'nuuk':'GOH',
  'iqaluit':'YFB', 'kuujjuaq':'YVP', 'chibougamau':'YMT', 'xining':'XNN', 'astana':'NQZ', 'syktyvkar':'SCW', 'herat':'HEA',
  'harare':'HRE', 'aktobe':'AKX', 'porto velho':'PVH', 'khanty-mansiysk':'HMA', 'denver':'DEN', 'harbin':'HRB', 'hovd':'HVD',
  'chongqing':'CKG', 'brasília':'BSB', 'kano':'KAN', 'alice springs':'ASP', 'cuiabá':'CGB', 'volgograd':'VOG', 'são gabriel da cachoeira':'SJL',
  'boa vista':'BVB', 'santarém':'STM', 'ouagadougou':'OUA', 'lubumbashi':'FBM', 'fort mcmurray':'YMM', 'nukus':'NCU', 'n\'djamena':'NDJ',
  'faya-largeau':'FYT', 'el fasher':'ELF', 'kufra':'AKF', 'sebha':'SEB', 'oulu':'OUL', 'novosibirsk':'OVB', 'honolulu':'HNL',
  'suva':'SUV', 'papeete':'PPT', 'nouméa':'NOU', 'port vila':'VLI', 'malé':'MLE', 'port louis':'MRU', 'victoria':'SEZ',
  'praia':'RAI', 'ponta delgada':'PDL', 'longyearbyen':'LYR', 'easter island':'IPC',
};
// Each city's continent, for the flight map's colours and filter (and stats later).
const CONTINENTS = [
  { id: 'europe', label: 'europe', color: '#8cc4ff', cities: ['london', 'paris', 'moscow', 'istanbul', 'amsterdam', 'berlin',
    'madrid', 'rome', 'lisbon', 'vienna', 'warsaw', 'stockholm',
    'bordeaux', 'minsk', 'belgrade', 'edinburgh', 'tórshavn', 'reykjavík', 'syktyvkar', 'volgograd', 'oulu',
    'ponta delgada', 'longyearbyen'] },
  { id: 'asia', label: 'asia', color: '#ffbd5a', cities: ['tokyo', 'dubai', 'singapore', 'mumbai', 'beijing', 'shanghai', 'delhi',
    'osaka', 'karachi', 'dhaka', 'bangkok', 'kolkata', 'jakarta', 'seoul', 'taipei', 'hong kong', 'kuala lumpur', 'manila',
    'riyadh', 'tehran', 'baghdad', 'lahore', 'almaty', 'tashkent', 'ulaanbaatar', 'krasnoyarsk', 'jaffna',
    'jaipur', 'islamabad', 'antalya', 'muscat', 'hohhot', 'bengaluru', 'amman', 'varanasi', 'phuket', 'irkutsk',
    'yangon', 'da nang', 'jeddah', 'kuching', 'kota kinabalu', 'cebu', 'kupang', 'denpasar', 'xining', 'astana', 'herat',
    'aktobe', 'khanty-mansiysk', 'harbin', 'hovd', 'chongqing', 'nukus', 'novosibirsk', 'malé'] },
  { id: 'africa', label: 'africa', color: '#ff8f87', cities: ['cairo', 'nairobi', 'cape town', 'lagos', 'kinshasa', 'johannesburg',
    'casablanca', 'accra', 'addis ababa', 'dakar',
    'upington', 'libreville', 'juba', 'kisangani', 'mbandaka', 'asmara', 'nouadhibou', 'las palmas', 'windhoek',
    'lubango', 'luanda', 'harare', 'kano', 'ouagadougou', 'lubumbashi', 'n\'djamena', 'faya-largeau', 'el fasher',
    'kufra', 'sebha', 'port louis', 'victoria', 'praia'] },
  { id: 'north america', label: 'n. america', color: '#c3a6ff', cities: ['new york', 'los angeles', 'mexico city', 'chicago',
    'toronto', 'miami', 'vancouver', 'houston', 'anchorage', 'havana',
    'monterrey', 'kingston', 'atlanta', 'new orleans', 'phoenix', 'chihuahua', 'boise', 'las vegas', 'juneau',
    'prince george', 'kulusuk', 'nuuk', 'iqaluit', 'kuujjuaq', 'chibougamau', 'denver', 'fort mcmurray'] },
  { id: 'south america', label: 's. america', color: '#74e0a6', cities: ['são paulo', 'bogotá', 'lima', 'santiago', 'buenos aires',
    'caracas', 'la paz',
    'cusco', 'mendoza', 'maracaibo', 'porto alegre', 'salta', 'iquitos', 'porto velho', 'brasília', 'cuiabá',
    'são gabriel da cachoeira', 'boa vista', 'santarém'] },
  { id: 'oceania', label: 'oceania', color: '#5fd8e6', cities: ['sydney', 'auckland', 'melbourne', 'perth',
    'kerikeri', 'norfolk island', 'lord howe island', 'adelaide', 'ceduna', 'forrest', 'kalgoorlie', 'carnarvon',
    'port hedland', 'broome', 'alice springs', 'honolulu', 'suva', 'papeete', 'nouméa', 'port vila', 'easter island'] },
];
const CONTINENT_OF = {};
CONTINENTS.forEach(k => k.cities.forEach(n => { CONTINENT_OF[n] = k; }));
CITIES.forEach(c => { c.scale = 1; c.a = AIRPORTS[c.n]; c.ct = CONTINENT_OF[c.n]; }); // scale: eased size, for the hover/press "bulge"
function findCity(name) { return CITIES.find(c => c.n === String(name).trim().toLowerCase()); }

// ── Globe maths ───────────────────────────────────────────
// GOTCHA: ll2xyz negates longitude to fix a mirrored map, and the drag signs below are
// matched to that. Don't "tidy" either without testing orientation and drag direction.
// baseR = the globe's circle on screen (fixed: zooming never changes it).
// R = baseR × zoom = the radius the map is projected at. Zoomed in, R > baseR and the
// circle acts as a window onto a magnified globe, so the layout never shifts.
let W = 0, H = 0, DPR = 1, CX = 0, CY = 0, baseR = 100, zoom = 1, R = 100;
let rotX = 0.3, rotY = 0;

function ll2xyz(lat, lng) {
  const la = lat * Math.PI / 180, lo = lng * Math.PI / 180;
  return [Math.cos(la)*Math.cos(-lo), Math.sin(la), Math.cos(la)*Math.sin(-lo)];
}
function project(x, y, z) {
  const x1 =  x*Math.cos(rotY) + z*Math.sin(rotY);
  const z1 = -x*Math.sin(rotY) + z*Math.cos(rotY);
  const y2 =  y*Math.cos(rotX) - z1*Math.sin(rotX);
  const z2 =  y*Math.sin(rotX) + z1*Math.cos(rotX);
  // visible = on the near side AND inside the globe's circle (matters when zoomed in)
  return { sx: CX + x1*R, sy: CY - y2*R, vis: z2 > 0 && (x1*x1 + y2*y2) * zoom*zoom <= 1.0001, z: z2 };
}
function projectLL(lat, lng) { return project(...ll2xyz(lat, lng)); }
function slerp(a, b, t) {
  const d = Math.max(-1, Math.min(1, a[0]*b[0]+a[1]*b[1]+a[2]*b[2]));
  const om = Math.acos(d);
  if (om < 1e-6) return a;
  const s = 1/Math.sin(om);
  return a.map((v,i) => s*(Math.sin((1-t)*om)*v + Math.sin(t*om)*b[i]));
}
function haversine(la1, lo1, la2, lo2) {
  const Rk = 6371, D = Math.PI/180;
  const dLa = (la2-la1)*D, dLo = (lo2-lo1)*D;
  const a = Math.sin(dLa/2)**2 + Math.cos(la1*D)*Math.cos(la2*D)*Math.sin(dLo/2)**2;
  return 2*Rk*Math.asin(Math.sqrt(a));
}
function routeKm(from, to) { return haversine(from.lat, from.lng, to.lat, to.lng); }

// ── Flight profile ────────────────────────────────────────
// Airborne time only (no taxiing), built from simple speed ramps. Speeds km/h, times hours:
//   runway    0 → 280 over 40 s         (still on the ground: "preparing for takeoff")
//   climb     280 → 850 over 22 min
//   cruise    850
//   descent   850 → 250 over 28 min
//   landing   250 → 30 over 40 s        (done once it's down to taxi speed)
// Short hops never reach cruise: they climb part-way and start down again (same rates).
const V_CRUISE = 850, V_LIFTOFF = 280, V_TOUCHDOWN = 250, V_TAXI = 30;
const T_ROLL = 40 / 3600, T_CLIMB = 22 / 60, T_DESCENT = 28 / 60, T_ROLLOUT = 40 / 3600;
function makeProfile(segs) {
  let t = 0, d = 0;
  for (const g of segs) { g.t0 = t; g.d0 = d; t += g.T; d += (g.v0 + g.v1) / 2 * g.T; }
  return { segs: segs.filter(g => g.T > 1e-9), totalMs: t * 3600000, dist: d };
}
function buildProfile(km) {
  const a1 = (V_CRUISE - V_LIFTOFF) / T_CLIMB, a2 = (V_CRUISE - V_TOUCHDOWN) / T_DESCENT;   // km/h per hour
  const ground = V_LIFTOFF / 2 * T_ROLL + (V_TOUCHDOWN + V_TAXI) / 2 * T_ROLLOUT;
  const air = Math.max(0, km - ground);
  const climbD = v => (v * v - V_LIFTOFF ** 2) / (2 * a1), descD = v => (v * v - V_TOUCHDOWN ** 2) / (2 * a2);
  let vp = V_CRUISE;
  if (climbD(vp) + descD(vp) > air) {   // too short to reach cruise: find the top speed that fits
    vp = Math.sqrt((air + V_LIFTOFF ** 2 / (2 * a1) + V_TOUCHDOWN ** 2 / (2 * a2)) / (1 / (2 * a1) + 1 / (2 * a2)));
    vp = Math.max(vp, V_LIFTOFF + 1);
  }
  const tClimb = (vp - V_LIFTOFF) / a1, tDesc = (vp - V_TOUCHDOWN) / a2;
  const tCruise = Math.max(0, air - climbD(vp) - descD(vp)) / vp;
  return makeProfile([
    { phase: 'runway',  T: T_ROLL,    v0: 0,           v1: V_LIFTOFF },
    { phase: 'climb',   T: tClimb,    v0: V_LIFTOFF,   v1: vp },
    { phase: 'cruise',  T: tCruise,   v0: vp,          v1: vp },
    { phase: 'descent', T: tDesc,     v0: vp,          v1: V_TOUCHDOWN },
    { phase: 'landing', T: T_ROLLOUT, v0: V_TOUCHDOWN, v1: V_TAXI },
  ]);
}
// the old flat 900 km/h timing, kept only for a flight already in the air when this shipped
function legacyProfile(km) { return makeProfile([{ phase: 'cruise', T: km / 900, v0: 900, v1: 900 }]); }
// Where the plane is `ms` of flight time in: share of the distance, speed (km/h), phase.
function profileAt(prof, ms) {
  const t = ms / 3600000;
  let g = prof.segs[0];
  for (const s of prof.segs) if (t >= s.t0) g = s;
  const u = Math.max(0, Math.min(g.T, t - g.t0));
  const d = g.d0 + g.v0 * u + 0.5 * (g.v1 - g.v0) / g.T * u * u;
  return { frac: Math.min(1, d / prof.dist), v: g.v0 + (g.v1 - g.v0) * u / g.T, phase: g.phase };
}
function routeMs(km) { return buildProfile(km).totalMs; }

// The globe centres in whatever space the panel leaves: to its right on wide screens
// (sidebar), above it on narrow ones (bottom panel). When that space changes (a panel
// growing, a window resizing) the globe glides to its new place rather than jumping.
const panelEl = document.getElementById('panel');
let target = null;   // { cx, cy, r } the globe is easing towards
// sidebar vs bottom panel: the same width rule as styles.css (max-width: 699px = bottom panel)
const dockedQuery = window.matchMedia('(max-width: 699px)');
function panelDocked() { return dockedQuery.matches; }
function computeLayout() {
  const pr = panelEl.getBoundingClientRect();
  if (!panelDocked()) {
    const left = pr.right, w = W - left;
    return { cx: left + w / 2, cy: H / 2, r: Math.max(80, Math.min(w * 0.42, H * 0.42)) };
  }
  const h = pr.top;                                // the space above the bottom panel
  return { cx: W / 2, cy: h / 2 + 10, r: Math.max(70, Math.min(W * 0.44, h * 0.42)) };
}
function relayout(snap) {
  target = computeLayout();
  document.documentElement.style.setProperty('--globe-cx', target.cx + 'px');
  document.documentElement.style.setProperty('--panel-h', (H - panelEl.getBoundingClientRect().top) + 'px');
  if (snap) { CX = target.cx; CY = target.cy; baseR = target.r; R = baseR * zoom; }
}
// The canvas's drawing size must match its size on screen, or Safari stretches the drawing
// (a squished globe). So measure the canvas itself, not window.innerWidth/innerHeight: iPad
// Safari, coming back from the background after a rotation or Split View / Stage Manager
// resize, can skip the resize event or report stale window sizes.
function screenSize() {
  const r = canvas.getBoundingClientRect();
  return { w: r.width || window.innerWidth, h: r.height || window.innerHeight };
}
function wantDPR() { return Math.min(window.devicePixelRatio || 1, 3); }  // full Retina sharpness
function resize() {
  DPR = wantDPR();
  const s = screenSize();
  W = s.w; H = s.h;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  relayout(true);
}
// Cheap check, run every frame and on return: resize only if something no longer matches.
function checkSize() {
  const s = screenSize();
  if (Math.abs(s.w - W) > 0.5 || Math.abs(s.h - H) > 0.5 || wantDPR() !== DPR) resize();
}
if (window.ResizeObserver) new ResizeObserver(checkSize).observe(canvas);
function easeLayout(dt) {
  if (!target) return;
  const k = reduceMotion.matches ? 1 : 1 - Math.exp(-dt / 0.12);
  CX += (target.cx - CX) * k; CY += (target.cy - CY) * k; baseR += (target.r - baseR) * k; R = baseR * zoom;
}
if (window.ResizeObserver) new ResizeObserver(() => relayout(false)).observe(panelEl);

// ── Sky and globe drawing ─────────────────────────────────
// The sky, back to front: a painted backdrop (milky way, nebulae, ~900 faint stars), the
// sun, ~170 live stars that twinkle, and now and then a comet or a shooting star.
// Stars and backdrop drift a little as the globe turns (the far backdrop least). The sun stays
// put beside the globe: it's what lights it (see paintGlobe). Comets and shooting stars are
// off with reduced motion, and the twinkle is still.
function seeded(seed) {   // the same "random" sky on every open and every resize
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// star colours by temperature: mostly blue-white and white, some warm, a few orange
const STAR_COLOURS = [[0.35, '207,224,255'], [0.70, '244,246,255'], [0.90, '255,241,214'], [1, '255,210,166']];
function starColour(u) { return STAR_COLOURS.find(c => u <= c[0])[1]; }
const STARS = (() => {
  const rnd = seeded(7);
  return Array.from({ length: 170 }, () => {
    const m = rnd() ** 7;   // brightness: most faint, a handful bright
    return { x: rnd(), y: rnd(), r: 0.45 + m * 1.9, a: 0.35 + m * 0.6, bright: m > 0.35, col: starColour(rnd()),
             depth: 0.4 + rnd() * 0.6, tw: 0.4 + rnd() * 1.6, ph: rnd() * Math.PI * 2 };
  });
})();

// The backdrop, painted once per screen size onto its own canvas, tiling seamlessly (anything
// near an edge is painted again across it) so it can drift and wrap round.
const skyLayer = document.createElement('canvas');
let skyKey = '';
function paintBackdrop() {
  skyLayer.width = Math.round(W * DPR); skyLayer.height = Math.round(H * DPR);
  const g = skyLayer.getContext('2d'), rnd = seeded(11);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const wrap = (x, y, r, draw) => {   // draw at (x, y) and wherever it pokes over an edge
    for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H])
      if (x + dx > -r && x + dx < W + r && y + dy > -r && y + dy < H + r) draw(x + dx, y + dy);
  };
  const blob = (x, y, r, rgb, a) => wrap(x, y, r, (bx, by) => {
    const gr = g.createRadialGradient(bx, by, 0, bx, by, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(bx - r, by - r, r * 2, r * 2);
  });
  const D = Math.hypot(W, H);
  // the milky way: a soft band across the sky, brighter and warmer in its middle, with a
  // faint dark dust lane, and many more faint stars along it
  const band = t => [W * (-0.1 + 1.2 * t), H * (0.95 - 0.9 * t) + Math.sin(t * 5) * H * 0.04];
  for (let i = 0; i < 90; i++) {
    const t = rnd(), [x, y] = band(t), mid = 1 - Math.abs(t - 0.55) * 1.6;
    blob(x + (rnd() - 0.5) * D * 0.05, y + (rnd() - 0.5) * D * 0.05, D * (0.05 + rnd() * 0.07),
         rnd() < 0.3 ? '255,228,200' : '170,190,255', 0.018 + 0.02 * Math.max(0, mid));
  }
  for (let i = 0; i < 40; i++) {
    const t = rnd(), [x, y] = band(t);
    blob(x + (rnd() - 0.5) * D * 0.02, y + (rnd() - 0.5) * D * 0.02, D * (0.02 + rnd() * 0.03), '3,6,16', 0.10);
  }
  // nebulae: a few soft coloured clouds, each a cluster of glows
  for (const [cx, cy, rgb, size] of [[0.82, 0.18, '150,95,210', 0.16], [0.16, 0.82, '60,170,190', 0.13], [0.9, 0.78, '220,105,150', 0.11]]) {
    for (let i = 0; i < 14; i++)
      blob(W * cx + (rnd() - 0.5) * D * size, H * cy + (rnd() - 0.5) * D * size, D * size * (0.25 + rnd() * 0.45), rgb, 0.035 + rnd() * 0.035);
  }
  // faint stars: half anywhere, half gathered along the milky way
  for (let i = 0; i < 900; i++) {
    let x, y;
    if (i % 2) { const [bx, by] = band(rnd()); x = bx + (rnd() + rnd() + rnd() - 1.5) * D * 0.06; y = by + (rnd() + rnd() + rnd() - 1.5) * D * 0.06; }
    else { x = rnd() * W; y = rnd() * H; }
    x = (x % W + W) % W; y = (y % H + H) % H;
    g.fillStyle = `rgba(${starColour(rnd())},${(0.12 + rnd() * 0.35).toFixed(2)})`;
    g.fillRect(x, y, 0.6 + rnd() * 0.5, 0.6 + rnd() * 0.5);
  }
}

// The sun: beside the globe, up and to the right, kept on screen and clear of the panel.
let sun = { x: 0, y: 0 };
function placeSun() {
  const pr = panelEl.getBoundingClientRect(), m = 34;
  for (const deg of [-42, -60, -25, -75, -10, -95]) {   // first spot that fits, nearest to up-right
    const a = deg * Math.PI / 180, d = baseR * 1.5;
    const x = clamp(CX + Math.cos(a) * d, m, W - m), y = clamp(CY + Math.sin(a) * d, m, H - m);
    const clearOfPanel = x < pr.left - m || x > pr.right + m || y < pr.top - m || y > pr.bottom + m;
    if (clearOfPanel && Math.hypot(x - CX, y - CY) > baseR * 1.25) { sun = { x, y }; return; }
  }
  sun = { x: clamp(CX + baseR * 1.1, m, W - m), y: m };
}
// The sun: a smooth glow that fades steadily outwards (no bands, which read as rings) round a
// small bright core, breathing very gently (still with reduced motion).
function drawSun(t) {
  const { x, y } = sun;
  const k = reduceMotion.matches ? 0 : Math.sin(t * 0.0016);   // one slow breath every ~4 s
  const R0 = 230 * (1 + 0.05 * k), a = 1 + 0.08 * k;
  let g = ctx.createRadialGradient(x, y, 0, x, y, R0);
  g.addColorStop(0, `rgba(255,238,205,${(0.55 * a).toFixed(3)})`); g.addColorStop(0.07, `rgba(255,226,175,${(0.32 * a).toFixed(3)})`);
  g.addColorStop(0.18, `rgba(255,208,145,${(0.15 * a).toFixed(3)})`); g.addColorStop(0.38, `rgba(255,192,125,${(0.055 * a).toFixed(3)})`);
  g.addColorStop(0.68, `rgba(255,182,112,${(0.015 * a).toFixed(3)})`); g.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = g; ctx.fillRect(x - R0, y - R0, R0 * 2, R0 * 2);
  g = ctx.createRadialGradient(x, y, 0, x, y, 14);
  g.addColorStop(0, 'rgba(255,255,250,1)'); g.addColorStop(0.45, 'rgba(255,248,228,0.95)'); g.addColorStop(0.7, 'rgba(255,232,190,0.35)'); g.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
}

// Comets (every 40–90 s, a glowing head and a long tail, 1.6–2.6 s) and shooting stars
// (every 20–45 s, a quick thin streak). Behind the globe; none with reduced motion. A comet that
// goes behind the globe always comes out the other side (same speed, so it takes a bit longer);
// shooting stars are too short for that, so they keep to the open sky.
const skyStreaks = [];   // comets and shooting stars in flight
let nextComet = 0, nextShooting = 0;
// how far along the line from (x, y), heading (ux, uy), the globe is left behind; 0 = never behind it
function globeExit(x, y, ux, uy) {
  const along = (CX - x) * ux + (CY - y) * uy, off2 = (CX - x) ** 2 + (CY - y) ** 2 - along * along;
  return off2 >= baseR * baseR ? 0 : Math.max(0, along + Math.sqrt(baseR * baseR - off2));
}
function launchStreak(t, comet, tries = 0) {
  const ang = (comet ? 0.15 + Math.random() * 0.5 : 0.35 + Math.random() * 0.5) * (Math.random() < 0.5 ? 1 : -1) + Math.PI * (Math.random() < 0.5 ? 0 : 1);
  let len = Math.hypot(W, H) * (comet ? 0.35 + Math.random() * 0.2 : 0.12 + Math.random() * 0.1);
  const x = W * (0.1 + Math.random() * 0.8), y = H * (0.05 + Math.random() * 0.6);
  let dur = comet ? 1600 + Math.random() * 1000 : 500 + Math.random() * 400;
  const ux = Math.cos(ang), uy = Math.sin(ang), exit = globeExit(x, y, ux, uy);
  const enter = exit && 2 * ((CX - x) * ux + (CY - y) * uy) - exit;   // where it slips behind (negative: starts there)
  if (exit && enter < len) {
    if (!comet) { if (tries < 30) launchStreak(t, false, tries + 1); return; }   // pick another path
    const clear = exit + Math.hypot(W, H) * 0.2;   // far enough out to be seen before it fades
    if (clear > len) { dur *= clear / len; len = clear; }
  }
  skyStreaks.push({ comet, t0: t, dur,
                 x, y, dx: Math.cos(ang) * len, dy: Math.sin(ang) * len, tail: comet ? 140 + Math.random() * 90 : 50 + Math.random() * 40 });
}
function drawStreaks(t) {
  if (reduceMotion.matches) { skyStreaks.length = 0; return; }
  if (!nextComet) { nextComet = t + 15000 + Math.random() * 15000; nextShooting = t + 6000 + Math.random() * 8000; }   // the first ones come soon
  if (t > nextComet) { launchStreak(t, true); nextComet = t + 40000 + Math.random() * 50000; }
  if (t > nextShooting) { launchStreak(t, false); nextShooting = t + 20000 + Math.random() * 25000; }
  for (let i = skyStreaks.length - 1; i >= 0; i--) {
    const s = skyStreaks[i], k = (t - s.t0) / s.dur;
    if (k >= 1 || k < 0) { skyStreaks.splice(i, 1); continue; }
    const e = 1 - (1 - k) * (1 - k);   // eases out as it goes
    const fade = Math.min(1, k / 0.15, (1 - k) / 0.3);
    const hx = s.x + s.dx * e, hy = s.y + s.dy * e, L = Math.hypot(s.dx, s.dy);
    const tx = hx - s.dx / L * s.tail, ty = hy - s.dy / L * s.tail;
    const g = ctx.createLinearGradient(hx, hy, tx, ty);
    g.addColorStop(0, `rgba(225,238,255,${(0.75 * fade).toFixed(3)})`); g.addColorStop(1, 'rgba(160,200,255,0)');
    ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = s.comet ? 2.2 : 1.1;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
    if (s.comet) {
      ctx.lineWidth = 6; ctx.strokeStyle = `rgba(160,200,255,${(0.08 * fade).toFixed(3)})`;   // the tail's soft spread
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - s.dx / L * s.tail * 0.6, hy - s.dy / L * s.tail * 0.6); ctx.stroke();
      const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 9);
      hg.addColorStop(0, `rgba(240,248,255,${fade.toFixed(3)})`); hg.addColorStop(1, 'rgba(200,225,255,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawSky(t) {
  const key = [W, H, DPR].join();
  if (key !== skyKey) { skyKey = key; paintBackdrop(); }
  // the backdrop drifts least (furthest away), wrapping round
  const ox = ((rotY * 12) % W + W) % W, oy = ((rotX * 8) % H + H) % H;
  for (const dx of [ox - W, ox]) for (const dy of [oy - H, oy]) ctx.drawImage(skyLayer, dx, dy, W, H);
  placeSun(); drawSun(t);
  const still = reduceMotion.matches;
  for (const s of STARS) {
    const x = ((s.x * W + rotY * 30 * s.depth) % W + W) % W;
    const y = ((s.y * H + rotX * 20 * s.depth) % H + H) % H;
    const tw = still ? 1 : 0.7 + 0.3 * Math.sin(t * 0.001 * s.tw + s.ph);
    ctx.globalAlpha = s.a * tw;
    if (s.bright) {   // the brightest: a soft glow and a tiny four-point sparkle
      const g = ctx.createRadialGradient(x, y, 0, x, y, s.r * 5);
      g.addColorStop(0, `rgba(${s.col},0.35)`); g.addColorStop(1, `rgba(${s.col},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - s.r * 5, y - s.r * 5, s.r * 10, s.r * 10);
      ctx.strokeStyle = `rgba(${s.col},0.2)`; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(x - s.r * 3, y); ctx.lineTo(x + s.r * 3, y); ctx.moveTo(x, y - s.r * 3); ctx.lineTo(x, y + s.r * 3); ctx.stroke();
    }
    ctx.fillStyle = `rgb(${s.col})`;
    ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawStreaks(t);
}

let geo = null;
// Shapes as 3d points [x,y,z, x,y,z, …], worked out once when the atlas loads:
//   COAST   = the land (countries merged) as polygons, each a list of rings (outline, holes)
//   BORDERS = the lines between countries only (no coastline), drawn on top
//   LAKES   = the big lakes (geo/lakes.json, made by tools/make_geo.py), cut out of the land
//   STATES  = state/province borders in the big countries (geo/states.json), only zoomed in
let COAST = null, BORDERS = null, LAKES = null, STATES = null, STATE_LABELS = null, statesAsked = false;
// State lines fade in over 0.6 of zoom from each country's own starting zoom (following
// Natural Earth's detail levels: russia's many small regions only zoomed right in). Their
// file is only fetched once she first zooms in past STATES_FETCH, so opening never waits.
const STATES_FETCH = 1.6, STATES_FADE = 0.6;
const STATES_FROM = { 'united states of america': 1.8, canada: 1.8, australia: 1.8, brazil: 2.0, india: 2.2, china: 2.2, russia: 3.0 };
function loadStates() {
  statesAsked = true;
  fetch('geo/states.json?v=' + APP_VERSION)
    .then(r => r.json())
    .then(d => {
      STATE_LABELS = Object.entries(d.labels).map(([country, list]) => ({
        from: STATES_FROM[country] ?? 2.2,
        list: list.map(([code, lng, lat, km2]) => ({ code, p: ll2xyz(lat, lng), km: Math.sqrt(km2) })),
      }));
      STATES = Object.entries(d.lines).map(([country, lines]) => ({
        from: STATES_FROM[country] ?? 2.2,
        lines: lines.map(l => { const pts = []; for (let i = 0; i < l.length; i += 2) pts.push([l[i], l[i+1]]); return toXyz(pts); }),
      }));
    })
    .catch(e => { statesAsked = false; console.error('state lines failed to load', e); });   // try again next zoom
}
function statesAlpha(from) { return clamp((zoom - from) / STATES_FADE, 0, 1); }
// US and Indian states get their two-letter code in the middle, faintly. Each fades in once
// the state is big enough on screen (its size in px, from its area), so the big states show
// first and tiny ones (dc, delhi) never do. Biggest first; one that would overlap another, a
// city's dot or name (where its name would go, whether or not it fits), or the globe's edge is skipped.
const FONT_STATE = '600 9.5px ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif';
let stateLabelsDrawn = [];   // [code, x, y] of each drawn last time (for the tests)
function drawStateLabels(ctx) {
  stateLabelsDrawn = [];
  if (!STATE_LABELS) return;
  const boxes = [];
  ctx.font = FONT_LABEL;
  for (const c of CITIES) {
    const p = projectLL(c.lat, c.lng);
    if (p.vis) boxes.push([p.sx - 6, p.sy - 12, p.sx + 10 + ctx.measureText(c.n).width, p.sy + 8]);
  }
  ctx.font = FONT_STATE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const country of STATE_LABELS) {
    const sa = statesAlpha(country.from);
    if (sa <= 0) continue;
    for (const st of country.list) {
      const a = sa * clamp((st.km / 6371 * R - 40) / 20, 0, 1);
      if (a <= 0) continue;
      const p = project(...st.p);
      if (!p.vis || p.z < 0.3) continue;
      const w = ctx.measureText(st.code).width / 2 + 3, box = [p.sx - w, p.sy - 8, p.sx + w, p.sy + 8];
      if (Math.hypot(p.sx - CX, p.sy - CY) + w + 8 > baseR) continue;   // too close to the edge
      if (boxes.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      boxes.push(box); stateLabelsDrawn.push([st.code, p.sx, p.sy]);
      ctx.fillStyle = `rgba(215,235,225,${(0.32 * a).toFixed(3)})`; ctx.fillText(st.code, p.sx, p.sy);
    }
  }
}
function toXyz(line) {
  const a = new Float64Array(line.length * 3);
  line.forEach(([lng, lat], i) => { const v = ll2xyz(lat, lng); a[i*3] = v[0]; a[i*3+1] = v[1]; a[i*3+2] = v[2]; });
  return a;
}
function polygons(geom) {   // GeoJSON repeats a ring's first point at its end: drop it
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  return polys.map(rings => rings.map(r => toXyz(r.slice(0, -1))));
}
// Country shapes from the CDN, pinned to exact versions with integrity hashes: the
// browser refuses the file if its contents ever differ from what we checked. Upgrading
// either means updating the version AND recomputing its hash.
(function loadCountries() {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js';
  s.integrity = 'sha384-Ukv1p/xTma6P4/2bY5KzWBw+ydSpXmhCMtyciIQVDJ1RmOxtCYNMF1uXT9T63H67';
  s.crossOrigin = 'anonymous';
  s.onload = () => {
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json',
          { integrity: 'sha384-yOCJ+8ShBm8UDqtAVtAvxTDDf4gXo5edxl/YG0FmVC5OTmqVLl7utuVGBDEeZWHf' })
      .then(r => r.json())
      .then(t => {
        const countries = t.objects.countries;
        geo = topojson.feature(t, countries).features;
        COAST = polygons(topojson.merge(t, countries.geometries));
        BORDERS = topojson.mesh(t, countries, (a, b) => a !== b).coordinates.map(toXyz);
        makePassMap(geo);
      })
      .catch(e => console.error('country shapes failed to load', e));
    // the lakes are our own file (no integrity hash needed); the globe is fine without them
    fetch('geo/lakes.json?v=' + APP_VERSION)
      .then(r => r.json())
      .then(list => { LAKES = list.flatMap(l => l.p.map(poly => poly.map(r => {
        const pts = []; for (let i = 0; i < r.length; i += 2) pts.push([r[i], r[i+1]]);
        return toXyz(pts);
      }))); })
      .catch(e => console.error('lakes failed to load', e));
  };
  document.head.appendChild(s);
})();

// A line on the globe through sampled 3d points, lifting the pen on the far side.
function strokePath(points) {
  ctx.beginPath(); let pen = false;
  for (const pt of points) {
    const p = project(...pt);
    if (!p.vis) { pen = false; continue; }
    pen ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); pen = true;
  }
}
// Shapes → screen paths, with project() written out inline because it runs for ~10,000
// points whenever the view moves. GOTCHA: a shape reaching round to the far side of the
// planet has to be cut exactly at the horizon and closed along the globe's edge; anything
// cruder (e.g. pushing hidden points to the edge) makes big shapes like Russia or a merged
// Eurasia sometimes fill the sea instead of the land. tests/behaviour.py checks land and sea
// colours from hundreds of random views.
//   landPaths(COAST) → { fill, edge }: the visible land, and its visible coastline
//   linePaths(BORDERS) → the visible parts of open lines
let rotBuf = new Float64Array(3000);
function rotateRing(a, cY, sY, cX, sX) {   // → rotBuf as [x, y, z] in view space; any visible?
  const n = a.length / 3;
  if (rotBuf.length < n * 3) rotBuf = new Float64Array(n * 3);
  let any = false;
  for (let i = 0; i < n; i++) {
    const x = a[i*3], y = a[i*3+1], z = a[i*3+2];
    const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
    const y2 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
    rotBuf[i*3] = x1; rotBuf[i*3+1] = y2; rotBuf[i*3+2] = z2;
    if (z2 > 0) any = true;
  }
  return any;
}
// where the segment from hidden point i to visible point j (or back) crosses the horizon,
// as a screen point on the globe's rim plus its angle round the centre
function horizonPoint(i, j) {
  const zi = rotBuf[i*3+2], zj = rotBuf[j*3+2], t = zi / (zi - zj);
  let x = rotBuf[i*3] + t * (rotBuf[j*3] - rotBuf[i*3]), y = rotBuf[i*3+1] + t * (rotBuf[j*3+1] - rotBuf[i*3+1]);
  const d = Math.hypot(x, y) || 1; x /= d; y /= d;
  return { sx: CX + x * R, sy: CY - y * R, ang: Math.atan2(-y, x) };
}
function landPaths(polys, into) {   // `into`: add to these paths instead of new ones
  const cY = Math.cos(rotY), sY = Math.sin(rotY), cX = Math.cos(rotX), sX = Math.sin(rotX);
  const { fill, edge } = into || { fill: new Path2D(), edge: new Path2D() };
  const TAU = Math.PI * 2;
  for (const rings of polys) {
    const chains = [];   // the visible stretches of this polygon's rings: { pts: [sx, sy, …], inn, out }
    for (const a of rings) {
      if (!rotateRing(a, cY, sY, cX, sX)) continue;   // entirely on the far side
      const n = a.length / 3;
      let k = -1;
      for (let i = 0; i < n; i++) if (rotBuf[i*3+2] <= 0) { k = i; break; }
      if (k < 0) {   // all on the near side: draw it whole
        for (let i = 0; i < n; i++) {
          const sx = CX + rotBuf[i*3] * R, sy = CY - rotBuf[i*3+1] * R;
          i ? (fill.lineTo(sx, sy), edge.lineTo(sx, sy)) : (fill.moveTo(sx, sy), edge.moveTo(sx, sy));
        }
        fill.closePath(); edge.closePath();
        continue;
      }
      // walk once round from a hidden point, collecting each visible stretch
      let cur = null;
      for (let s = 1; s <= n; s++) {
        const i = (k + s) % n, prev = (k + s - 1) % n;
        const vis = rotBuf[i*3+2] > 0;
        if (vis && !cur) { const h = horizonPoint(prev, i); cur = { pts: [h.sx, h.sy], inn: h.ang }; }
        if (vis) cur.pts.push(CX + rotBuf[i*3] * R, CY - rotBuf[i*3+1] * R);
        if (!vis && cur) { const h = horizonPoint(i, prev); cur.pts.push(h.sx, h.sy); cur.out = h.ang; chains.push(cur); cur = null; }
      }
    }
    for (const c of chains) {   // the coastline: just the visible stretches
      edge.moveTo(c.pts[0], c.pts[1]);
      for (let i = 2; i < c.pts.length; i += 2) edge.lineTo(c.pts[i], c.pts[i+1]);
    }
    // The fill: each stretch, then along the rim (always the same way round, which keeps
    // the land on the inside) to the next stretch that starts there, until back at the first.
    const used = new Array(chains.length).fill(false);
    for (let c0 = 0; c0 < chains.length; c0++) {
      if (used[c0]) continue;
      let c = c0, first = true;
      while (true) {
        used[c] = true;
        const ch = chains[c];
        first ? fill.moveTo(ch.pts[0], ch.pts[1]) : fill.lineTo(ch.pts[0], ch.pts[1]);
        first = false;
        for (let i = 2; i < ch.pts.length; i += 2) fill.lineTo(ch.pts[i], ch.pts[i+1]);
        let best = -1, bestD = Infinity;
        for (let j = 0; j < chains.length; j++) {
          if (used[j] && j !== c0) continue;
          const d = ((chains[j].inn - ch.out) % TAU + TAU) % TAU;   // going clockwise on screen
          if (d < bestD) { bestD = d; best = j; }
        }
        if (best < 0) break;
        fill.arc(CX, CY, R, ch.out, ch.out + bestD, false);
        if (best === c0) break;
        c = best;
      }
      fill.closePath();
    }
  }
  return { fill, edge };
}
function linePaths(lines) {
  const cY = Math.cos(rotY), sY = Math.sin(rotY), cX = Math.cos(rotX), sX = Math.sin(rotX);
  const path = new Path2D();
  for (const a of lines) {
    if (!rotateRing(a, cY, sY, cX, sX)) continue;
    let pen = false;
    for (let i = 0; i < a.length / 3; i++) {
      if (rotBuf[i*3+2] <= 0) { pen = false; continue; }
      const sx = CX + rotBuf[i*3] * R, sy = CY - rotBuf[i*3+1] * R;
      pen ? path.lineTo(sx, sy) : path.moveTo(sx, sy); pen = true;
    }
  }
  return path;
}

// Shallow water along the coasts: the coastline stroked 12 times, widest first, each pass
// a solid colour a step lighter (deep blue → shallow teal); the land then covers the inner
// half. They're drawn with 'lighten', so each spot takes the lightest band that reaches it
// rather than adding them up: the colour depends only on the distance to the NEAREST shore,
// so a narrow sea (hudson bay, the baltic) is no brighter than any other coastal water.
// Widths are a share of the globe's size, so the band is the same width on the Earth however
// far she zooms (up to a cap, so it never turns into a wall of light).
// The widest band starts at the ocean's darkest colour (its rim), so a band never shows an edge.
const SHALLOWS = Array.from({ length: 12 }, (_, i) => {
  const t = ((i + 1) / 12) ** 1.1, deep = [5, 15, 36], shore = [30, 74, 110];
  return [0.09 * (1 - i / 12) ** 1.6 + 0.004, `rgb(${deep.map((d, j) => Math.round(d + (shore[j] - d) * t))})`];
});

// The globe (ocean, land, shading) is painted onto its own small canvas and only repainted
// when the view changes: while she's planning or the camera is resting mid-flight, every
// frame just copies the finished picture. `ctx` inside paintGlobe is that canvas.
const globeLayer = document.createElement('canvas'), globeCtx = globeLayer.getContext('2d');
let globeKey = '', globeBox = null;
function drawGlobe() {
  if (zoom > STATES_FETCH && !statesAsked) loadStates();
  const side = baseR * 2.5;
  const ox = Math.floor((CX - side / 2) * DPR) / DPR, oy = Math.floor((CY - side / 2) * DPR) / DPR;
  const px = Math.ceil(side * DPR) + 2;
  const key = [rotX, rotY, zoom, CX, CY, baseR, DPR, sun.x, sun.y, !!COAST, !!LAKES, !!STATES].join();
  if (key !== globeKey) {
    globeKey = key;
    if (globeLayer.width !== px) globeLayer.width = globeLayer.height = px;
    globeCtx.setTransform(DPR, 0, 0, DPR, -ox * DPR, -oy * DPR);
    globeCtx.clearRect(ox, oy, px / DPR, px / DPR);
    paintGlobe(globeCtx);
    globeBox = [ox, oy, px / DPR];
  }
  const [bx, by, bs] = globeBox;
  ctx.drawImage(globeLayer, bx, by, bs, bs);
}
function paintGlobe(ctx) {
  // atmosphere glow
  let g = ctx.createRadialGradient(CX, CY, baseR * 0.92, CX, CY, baseR * 1.22);
  g.addColorStop(0, 'rgba(110,170,255,0.28)'); g.addColorStop(0.35, 'rgba(80,140,255,0.10)'); g.addColorStop(1, 'rgba(60,120,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, CY, baseR * 1.22, 0, Math.PI * 2); ctx.fill();

  // lit from the sun's side (ux, uy = which way the sun is from the globe's centre)
  const sd = Math.hypot(sun.x - CX, sun.y - CY) || 1, ux = (sun.x - CX) / sd, uy = (sun.y - CY) / sd;
  // deep ocean, only gently lit (a strong shine washes the sea out)
  g = ctx.createRadialGradient(CX + ux * baseR * 0.53, CY + uy * baseR * 0.53, baseR * 0.05, CX, CY, baseR);
  g.addColorStop(0, '#11305a'); g.addColorStop(0.6, '#0a1d3d'); g.addColorStop(1, '#050f24');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, CY, baseR, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(CX, CY, baseR, 0, Math.PI * 2); ctx.clip();

  if (COAST) {
    // the lakes go into the same paths: their shores get the shallow water too, and the
    // even-odd fill leaves them as holes in the land, showing the water beneath
    const land = landPaths(COAST);
    if (LAKES) landPaths(LAKES, land);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const k = Math.min(R, baseR * 2.5);
    ctx.globalCompositeOperation = 'lighten';
    for (const [w, col] of SHALLOWS) { ctx.strokeStyle = col; ctx.lineWidth = w * k; ctx.stroke(land.edge); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#28524b'; ctx.fill(land.fill, 'evenodd');
    ctx.strokeStyle = 'rgba(150,215,190,0.30)'; ctx.lineWidth = 0.7; ctx.stroke(land.edge);
    ctx.save(); ctx.clip(land.fill, 'evenodd');   // borders stop at the coast and lake shores
    for (const st of STATES || []) {   // state lines: fainter and finer than country borders, lightly dashed
      const sa = statesAlpha(st.from);
      if (sa <= 0) continue;
      ctx.setLineDash([3, 2.5]);
      ctx.strokeStyle = `rgba(150,215,190,${(0.22 * sa).toFixed(3)})`; ctx.lineWidth = 0.55; ctx.stroke(linePaths(st.lines));
      ctx.setLineDash([]);
    }
    // Country borders get firmer as she zooms in, so they stand apart from state lines: a
    // soft lavender band under a slightly brighter line (like apple maps). Zoomed out (≤1.5x)
    // they're plain thin lines.
    const bz = clamp((zoom - 1.5) / 1.5, 0, 1), borders = linePaths(BORDERS);
    if (bz > 0) {
      ctx.strokeStyle = `rgba(200,180,230,${(0.08 * bz).toFixed(3)})`; ctx.lineWidth = 1 + 3 * bz; ctx.stroke(borders);
    }
    ctx.strokeStyle = `rgba(${Math.round(150 + 40 * bz)},${Math.round(215 - 15 * bz)},${Math.round(190 + 35 * bz)},${(0.20 + 0.10 * bz).toFixed(3)})`;
    ctx.lineWidth = 0.6 + 0.4 * bz; ctx.stroke(borders);
    drawStateLabels(ctx);
    ctx.restore();
  }
  // shade the edge so it reads as a sphere, plus a soft highlight and a faint warm glow on
  // the edge facing the sun
  g = ctx.createRadialGradient(CX + ux * baseR * 0.32, CY + uy * baseR * 0.32, baseR * 0.5, CX, CY, baseR * 1.02);
  g.addColorStop(0, 'rgba(2,8,22,0)'); g.addColorStop(0.75, 'rgba(2,8,22,0.25)'); g.addColorStop(1, 'rgba(2,8,22,0.7)');
  ctx.fillStyle = g; ctx.fillRect(CX - baseR, CY - baseR, baseR * 2, baseR * 2);
  const hx = CX + ux * baseR * 0.67, hy = CY + uy * baseR * 0.67;
  g = ctx.createRadialGradient(hx, hy, 0, hx, hy, baseR * 0.7);
  g.addColorStop(0, 'rgba(200,225,255,0.05)'); g.addColorStop(1, 'rgba(200,225,255,0)');
  ctx.fillStyle = g; ctx.fillRect(CX - baseR, CY - baseR, baseR * 2, baseR * 2);
  const rx = CX + ux * baseR, ry = CY + uy * baseR;
  g = ctx.createRadialGradient(rx, ry, 0, rx, ry, baseR * 0.55);
  g.addColorStop(0, 'rgba(255,214,160,0.10)'); g.addColorStop(1, 'rgba(255,214,160,0)');
  ctx.fillStyle = g; ctx.fillRect(CX - baseR, CY - baseR, baseR * 2, baseR * 2);
  ctx.restore();

  ctx.strokeStyle = 'rgba(150,195,255,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(CX, CY, baseR, 0, Math.PI * 2); ctx.stroke();
}

const FONT_LABEL = '500 12px ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif';
const FONT_HERE = '500 10px ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif';
function drawLabel(text, x, y, color, font) {
  ctx.font = font || FONT_LABEL;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(4,9,20,0.75)'; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

// Where each city's name was drawn this frame, so the name can be hovered/tapped like its dot.
let labelBoxes = [];
function drawCities() {
  const showAll = zoom >= 1.7;
  labelBoxes = [];
  const ends = currentEnds(), labels = [];
  // "you're here": where she last landed, while she's planning (until she picks another start)
  const youHere = youHereNow(), hereCol = HERE_COLOURS[pilot()];
  for (const c of CITIES) {
    const isFrom = ends.from === c, isTo = ends.to === c;
    const target = c === pressedCity ? 2.4 : c === hoverCity ? 2.0 : (isFrom || isTo) ? 1.6 : 1;
    c.scale += (target - c.scale) * (1 - Math.exp(-frameDt / 0.06));
    const p = projectLL(c.lat, c.lng);
    if (!p.vis) continue;
    const r = 2.4 * c.scale;
    if (c === youHere) {   // a soft ring breathing outwards (a still one with reduced motion)
      const k = reduceMotion.matches ? 0.35 : (performance.now() / 2600) % 1;
      ctx.strokeStyle = hexA(hereCol, 0.9 * (1 - k)); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r + 3 + k * 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = hexA(hereCol, 0.25);
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r + 4, 0, Math.PI * 2); ctx.fill();
    }
    const theirs = c === otherParked;   // the other pilot's plane stands here instead of the dot (drawOther)
    if (isTo) {
      ctx.fillStyle = '#ffbd5a'; ctx.shadowColor = 'rgba(255,189,90,0.8)'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    } else if (isFrom) {
      ctx.strokeStyle = c === youHere ? hereCol : '#8cc4ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r + 1, 0, Math.PI * 2); ctx.stroke();
    } else if (!theirs) {
      ctx.fillStyle = c === hoverCity || c === pressedCity ? '#ffffff' : c === youHere ? hereCol : 'rgba(220,235,255,0.75)';
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.fill();
    }
    const must = isFrom || isTo || c === hoverCity || c === pressedCity || c === youHere || theirs;
    if (showAll || must) labels.push({ c, p, r, must, color: isTo ? '#ffd79a' : c === youHere || theirs ? '#f3f7ff' : isFrom ? '#cfe6ff' : 'rgba(235,242,255,0.92)' });
  }
  // Names after all the dots. With many cities close together, a name that would overlap one
  // already drawn is skipped (zoom in further to see it). The chosen/hovered ones go first and
  // always show; the rest in list order, so the big original cities win over the small ones.
  ctx.font = FONT_LABEL;
  labels.sort((a, b) => b.must - a.must);
  for (const { c, p, r, must, color } of labels) {
    const captions = [c === youHere && ['you’re here', HERE_CAPTION[pilot()]],
                      c === otherParked && [`${pilotName(OTHER)}’s here`, HERE_CAPTION[OTHER]]].filter(Boolean);
    const lx = p.sx + (c === otherParked ? Math.max(r, 9) : r) + 5, ly = p.sy + 4;
    const box = { c, x0: p.sx - r, x1: lx + ctx.measureText(c.n).width, y0: ly - 12, y1: ly + 4 + 12 * captions.length };
    if (!must && [...labelBoxes, ...otherBoxes].some(b => box.x0 < b.x1 + 3 && box.x1 + 3 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue;
    drawLabel(c.n, lx, ly, color);
    captions.forEach(([text, col], i) => drawLabel(text, lx, ly + 13 + 12 * i, col, FONT_HERE));   // little lines under the name
    ctx.font = FONT_LABEL;
    labelBoxes.push(box);
  }
}

// The route: faint dashes ahead, an amber contrail behind, and the plane facing its heading.
function drawRoute(from, to, prog, withPlane, paused, t) {
  const a = ll2xyz(from.lat, from.lng), b = ll2xyz(to.lat, to.lng);
  const steps = 160, cut = Math.round(steps * prog);
  const pts = Array.from({ length: steps + 1 }, (_, i) => slerp(a, b, i / steps));
  ctx.lineCap = 'round';
  ctx.setLineDash([3, 6]); strokePath(pts.slice(cut));
  ctx.strokeStyle = 'rgba(235,242,255,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.setLineDash([]);
  if (cut > 0) {
    const flown = pts.slice(0, cut + 1).concat([slerp(a, b, prog)]);
    strokePath(flown); ctx.strokeStyle = 'rgba(255,189,90,0.18)'; ctx.lineWidth = 8; ctx.stroke();
    strokePath(flown); ctx.strokeStyle = '#ffbd5a'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  if (withPlane) drawRoutePlane(a, b, prog, paused, t, pilotOf(flight));
}
// How a plane lies on the globe: flat on the surface, nose along the route from a to b, so near
// the edge it's seen from the side, like everything else there. Returns the canvas matrix that
// turns the plane's shape (nose along +x) that way. Right at the edge it would thin to a line, so
// it never gets flatter than PLANE_FLAT.
const PLANE_FLAT = 0.5;
function planePose(a, b, prog) {
  const P = slerp(a, b, prog), q = slerp(a, b, Math.min(1, prog + 0.004)), back = slerp(a, b, Math.max(0, prog - 0.004));
  let F = q.map((v, i) => v - back[i]);                          // forward, kept level with the ground
  const up = F[0]*P[0] + F[1]*P[1] + F[2]*P[2];
  F = F.map((v, i) => v - up * P[i]);
  const n = Math.hypot(...F) || 1; F = F.map(v => v / n);
  const W = [P[1]*F[2] - P[2]*F[1], P[2]*F[0] - P[0]*F[2], P[0]*F[1] - P[1]*F[0]];   // out along a wing
  const onScreen = v => { const s = project(...v); return [(s.sx - CX) / R, (s.sy - CY) / R]; };
  const p = onScreen(P), z = Math.max(0.001, project(...P).z), d = Math.hypot(...p);
  const m = [onScreen(F), onScreen(W)];
  if (d > 1e-6 && z < PLANE_FLAT) {                              // squashed towards the edge: ease it back out
    const ux = p[0] / d, uy = p[1] / d;
    for (const v of m) { const along = (v[0]*ux + v[1]*uy) * (PLANE_FLAT / z - 1); v[0] += along * ux; v[1] += along * uy; }
  }
  return [...m[0], ...m[1]];
}
// `who`'s plane, `prog` of the way from a to b (unit vectors), facing its heading.
function drawRoutePlane(a, b, prog, paused, t, who) {
  const p = project(...slerp(a, b, prog));
  if (!p.vis) return;
  if (paused) {   // a slow pulse round the plane, so it's clear the flight is holding
    const k = reduceMotion.matches ? 0.5 : ((t || 0) / 1800) % 1;
    ctx.strokeStyle = `rgba(168,183,207,${(0.55 * (1 - k)).toFixed(3)})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p.sx, p.sy, 10 + k * 18, 0, Math.PI * 2); ctx.stroke();
  }
  drawPlane(p.sx, p.sy, planePose(a, b, prog), paused ? null : 'rgba(255,189,90,0.9)', paused ? '#a8b7cf' : PLANE_COLOURS[who]);
}
// Each pilot's plane: drish forest green, kathiir crimson. The glow and contrail are gold for both.
const PLANE_COLOURS = { drish: '#2f8f4e', kathiir: '#ff4057' };
// "you're here" (dot, pulse and caption) in the same colours; the green is a little brighter,
// because plane green gets lost on the land in something this small
const HERE_COLOURS = { drish: '#4db56c', kathiir: '#ff4057' };
const HERE_CAPTION = { drish: '#9fdcb0', kathiir: '#ff9aa6' };
function drawPlane(x, y, pose, glow, fill) {   // pose: see planePose
  ctx.save();
  ctx.transform(...pose, x, y);
  ctx.shadowColor = glow || 'rgba(0,0,0,0)'; ctx.shadowBlur = glow ? 12 : 0;
  ctx.fillStyle = fill;
  ctx.beginPath();   // a small plane, nose pointing along +x
  ctx.moveTo(11, 0); ctx.lineTo(7, -1.6); ctx.lineTo(1, -1.6); ctx.lineTo(-3, -9); ctx.lineTo(-6, -9);
  ctx.lineTo(-3, -1.6); ctx.lineTo(-8, -1.6); ctx.lineTo(-10, -4.5); ctx.lineTo(-12, -4.5); ctx.lineTo(-10.5, 0);
  ctx.lineTo(-12, 4.5); ctx.lineTo(-10, 4.5); ctx.lineTo(-8, 1.6); ctx.lineTo(-3, 1.6); ctx.lineTo(-6, 9);
  ctx.lineTo(-3, 9); ctx.lineTo(1, 1.6); ctx.lineTo(7, 1.6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ── Camera: turning and zooming the globe ─────────────────
// All motion is time-based (same feel at 60 Hz or 120 Hz). The key piece is
// solveRotation(): "which rotation puts this point of the Earth at this spot on
// screen?". It powers three things:
//   • dragging: the point you grabbed stays under your finger/cursor
//   • zooming: the point under the cursor (or between your fingers) stays put
//   • facing a route: put the route's midpoint at the centre (spot 0,0)
// tests/behaviour.py checks it against project() for hundreds of random cases.
const ROT_X_LIMIT = 1.4;                 // ~80° tilt either way: a soft stop at the poles
const ZOOM_MIN = 1, ZOOM_MAX = 4;        // never smaller than the circle; up to 4x inside it
const FOLLOW_AFTER_MS = 12000;           // in flight, drift back to the route after 12 s untouched
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));   // → (-π, π]

const cam = {
  vx: 0, vy: 0,          // momentum, radians per second (tilt, spin)
  tZoom: 1,              // zoom we're gliding towards
  anchor: null,          // { P, sx, sy }: keep world point P under screen spot (sx, sy) while zooming
  auto: null,            // { rotX, rotY, zoom }: a glide the app started (facing a route)
  lastInteract: 0,
  samples: [],           // recent drag positions, for the flick speed on release
};
function setZoom(z) { zoom = clamp(z, ZOOM_MIN, ZOOM_MAX); R = baseR * zoom; }
function interacted() { if (replay) stopReplay();   // touching the globe stops a map replay
  cam.auto = null; cam.lastInteract = performance.now(); setOffFrame(true); }

// ── Recentre ──
// Once she drags or zooms away from a route, a button (bottom left) glides back to its
// framing. It hides again when the globe is reframed, by the button or the 12 s drift.
const btnRecentre = document.getElementById('btn-recentre');
let offFrame = false;
function currentRoute() {
  if (activeView === 'map') return null;   // the map tab shows every route, not one
  if (viewRoute && activeView === 'passes') return { from: viewRoute.from, to: viewRoute.to, prog: 0.5 };
  if (flight) return { from: flight.from, to: flight.to, prog: flightState(Date.now()).frac };
  if (sel.from && sel.to && sel.from !== sel.to) return { from: sel.from, to: sel.to, prog: 0 };
  return null;
}
function setOffFrame(v) {
  offFrame = v;
  btnRecentre.hidden = !(offFrame && currentRoute());
}
function recentre() {
  const r = currentRoute();
  if (r) { frameRoute(r.from, r.to, r.prog); cam.lastInteract = performance.now(); }
}
btnRecentre.addEventListener('click', recentre);

// Screen spot → point on the Earth (unit vector, world coordinates), or null if the spot
// isn't on the globe. The exact inverse of project().
function unproject(sx, sy) {
  const x1 = (sx - CX) / R, y2 = (CY - sy) / R;
  const d2 = x1 * x1 + y2 * y2;
  if (d2 * zoom * zoom > 1) return null;           // outside the globe's circle
  const z2 = Math.sqrt(Math.max(0, 1 - d2));
  const cX = Math.cos(rotX), sX = Math.sin(rotX), cY = Math.cos(rotY), sY = Math.sin(rotY);
  const y = y2 * cX + z2 * sX, z1 = -y2 * sX + z2 * cX;   // undo the tilt
  return [x1 * cY - z1 * sY, y, x1 * sY + z1 * cY];        // undo the spin
}

// The rotation that puts world point P at screen offset (qx, qy) — measured from the
// globe's centre in units of R — on the near side. Of the two answers, it returns the
// one closest to the current view, with the tilt held within the pole limits.
// Note: the globe only spins and tilts (never rolls), so a point near a pole can't be put
// far to the left or right of centre (|qx| can't exceed the point's distance from the
// axis); then it gives the closest reachable position.
function solveRotation(P, qx, qy) {
  const [x, y, z] = P;
  const A = Math.hypot(x, z), phi = Math.atan2(z, x);
  const a = Math.acos(clamp(qx / Math.max(A, 1e-9), -1, 1));
  let best = null;
  for (const Y of [phi + a, phi - a]) {
    const z1 = -x * Math.sin(Y) + z * Math.cos(Y);
    const B = Math.hypot(y, z1), psi = Math.atan2(z1, y);
    const X = wrapAngle(Math.acos(clamp(qy / Math.max(B, 1e-9), -1, 1)) - psi);
    const Xc = clamp(X, -ROT_X_LIMIT, ROT_X_LIMIT);
    const dY = wrapAngle(Y - rotY);
    const cost = Math.abs(dY) + Math.abs(Xc - rotX) + Math.abs(X - Xc) * 10;
    if (!best || cost < best.cost) best = { cost, rotX: Xc, rotY: rotY + dY };
  }
  return best;
}
function applyRotation(s) { rotX = s.rotX; rotY = s.rotY; }

// Keep the point under (sx, sy) fixed while zoom changes.
function setAnchor(sx, sy) {
  const P = unproject(sx, sy);
  cam.anchor = P ? { P, sx, sy } : null;
}
function holdAnchor() {
  if (!cam.anchor) return;
  const { P, sx, sy } = cam.anchor;
  applyRotation(solveRotation(P, (sx - CX) / R, (CY - sy) / R));
}

// ── Facing places ──
function viewCentredOn(P, z) { const s = solveRotation(P, 0, 0); return { rotX: s.rotX, rotY: s.rotY, zoom: z }; }
function faceCity(c) {
  cam.auto = viewCentredOn(ll2xyz(c.lat, c.lng), Math.max(1, Math.min(cam.tZoom, 2)));
}
// Centre the route and zoom so it fills about three quarters of the circle. Routes too
// long to fit on one side of the planet centre on the plane instead.
function frameRoute(from, to, prog) {
  setOffFrame(false);
  const a = ll2xyz(from.lat, from.lng), b = ll2xyz(to.lat, to.lng);
  const th = Math.acos(clamp(a[0]*b[0] + a[1]*b[1] + a[2]*b[2], -1, 1));   // angle between them
  if (th < 2.0) {
    cam.auto = viewCentredOn(slerp(a, b, 0.5), clamp(0.72 / Math.sin(th / 2 + 1e-6), ZOOM_MIN, ZOOM_MAX));
  } else {
    cam.auto = viewCentredOn(slerp(a, b, prog || 0), 1);
  }
}

// ── Per-frame update ──
function updateCamera(dt) {   // dt in seconds
  const now = performance.now();
  if (cam.auto && !dragging && !pinch) {
    const k = reduceMotion.matches ? 1 : 1 - Math.exp(-dt / (cam.auto.tau || 0.35));   // ease out, settles in ~2 s
    const dY = wrapAngle(cam.auto.rotY - rotY);
    rotY += dY * k; rotX += (cam.auto.rotX - rotX) * k;
    setZoom(zoom + (cam.auto.zoom - zoom) * k); cam.tZoom = zoom; cam.anchor = null;
    if (Math.abs(dY) < 2e-3 && Math.abs(cam.auto.rotX - rotX) < 2e-3 && Math.abs(cam.auto.zoom - zoom) < 4e-3) {
      rotY += wrapAngle(cam.auto.rotY - rotY); rotX = cam.auto.rotX; setZoom(cam.auto.zoom); cam.tZoom = zoom;   // within a hair: settle exactly
      cam.auto = null;
    }
    cam.vx = cam.vy = 0;
    return;
  }
  if (!dragging && !pinch) {
    // momentum after a flick, fading smoothly
    rotY += cam.vy * dt; rotX += cam.vx * dt;
    const decay = Math.exp(-dt / 0.35);
    cam.vx *= decay; cam.vy *= decay;
    if (Math.abs(rotX) > ROT_X_LIMIT) { rotX = Math.sign(rotX) * ROT_X_LIMIT; cam.vx = 0; }
    // zoom glides to its target (scroll wheel / trackpad), holding the spot under the cursor
    if (Math.abs(cam.tZoom - zoom) > 1e-4) {
      const k = reduceMotion.matches ? 1 : 1 - Math.exp(-dt / 0.09);
      setZoom(zoom + (cam.tZoom - zoom) * k);
      holdAnchor();
    } else if (zoom !== cam.tZoom) { setZoom(cam.tZoom); holdAnchor(); cam.anchor = null; }
  }
  // in flight and left alone: drift back to the route
  if (flight && !flight.landed && activeView !== 'map' && !dragging && !pinch && !cam.auto && now - cam.lastInteract > FOLLOW_AFTER_MS
      && Math.abs(cam.vx) + Math.abs(cam.vy) < 0.01 && Math.abs(cam.tZoom - zoom) < 1e-3) {
    frameRoute(flight.from, flight.to, flightState(Date.now()).frac);
    cam.lastInteract = now;
  }
}

// ── Touch, mouse and trackpad ──
// Pointer events cover mouse, pen and touch. One pointer drags (the grabbed point stays
// under it); two pinch and pan together; a tap that barely moves picks the nearest city.
const pointers = new Map();
let dragging = false, pinch = null, press = null, grab = null, lastPos = null;
let hoverCity = null, pressedCity = null;
let mouseX = 0, mouseY = 0;

function hitCity(x, y, touch) {
  const max = touch ? 24 : 14;
  let best = null, bestD = max, onDot = null, dotD = 6;
  for (const c of CITIES) {   // right on a dot wins over a name drawn across it (nearest dot, as they can be close)
    const p = projectLL(c.lat, c.lng);
    const d = p.vis ? Math.hypot(p.sx - x, p.sy - y) : Infinity;
    if (d < dotD) { onDot = c; dotD = d; }
  }
  if (onDot) return onDot;
  const pad = touch ? 6 : 2;  // then a city's name (latest drawn is on top)
  for (let i = labelBoxes.length - 1; i >= 0; i--) {
    const b = labelBoxes[i];
    if (x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad) return b.c;
  }
  for (const c of CITIES) {
    const p = projectLL(c.lat, c.lng);
    if (!p.vis) continue;
    const d = Math.hypot(p.sx - x, p.sy - y);
    if (d < bestD) { best = c; bestD = d; }
  }
  return best;
}
function twoPointers() { const [a, b] = [...pointers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
function sampleDrag() {
  const t = performance.now();
  cam.samples.push({ t, rx: rotX, ry: rotY });
  while (cam.samples.length > 2 && t - cam.samples[0].t > 100) cam.samples.shift();
}
// Drag the globe so that `grab` (a point on the Earth) sits under screen spot (x, y).
// If the spot is off the globe, the point is held at the circle's edge.
function dragTo(x, y) {
  let qx = (x - CX) / R, qy = (CY - y) / R;
  const lim = 0.999 / zoom, d = Math.hypot(qx, qy);
  if (d > lim) { qx *= lim / d; qy *= lim / d; }
  applyRotation(solveRotation(grab, qx, qy));
}

canvas.addEventListener('pointerdown', e => {
  try { canvas.setPointerCapture(e.pointerId); } catch(err) {}  // keeps the drag if the finger leaves the canvas
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  interacted(); closeAC();
  cam.vx = cam.vy = 0; cam.anchor = null; cam.tZoom = zoom; cam.samples = [];
  if (pointers.size === 1) {
    dragging = true; lastPos = { x: e.clientX, y: e.clientY };
    grab = unproject(e.clientX, e.clientY);       // null when grabbing the sky
    pressedCity = hitCity(e.clientX, e.clientY, e.pointerType !== 'mouse');
    press = { x: e.clientX, y: e.clientY, moved: false, city: pressedCity };
  } else if (pointers.size === 2) {
    const tp = twoPointers();
    pinch = { d0: tp.d, z0: zoom, P: unproject(tp.mx, tp.my) };
    press = null; pressedCity = null; dragging = false;
  }
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', e => {
  mouseX = e.clientX; mouseY = e.clientY;
  if (!pointers.has(e.pointerId)) {      // mouse hovering, no button down
    if (e.pointerType === 'mouse' && activeView === 'map') {
      hoverCity = null; mapState.hover = mapHit(e.clientX, e.clientY, false);
      canvas.style.cursor = mapState.hover ? 'pointer' : 'grab';
    } else if (e.pointerType === 'mouse') {
      hoverCity = hitCity(e.clientX, e.clientY, false);
      canvas.style.cursor = hoverCity && uiState() === 'plan' ? 'pointer' : 'grab';
    }
    return;
  }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  interacted();
  if (pinch && pointers.size === 2) {   // pinch: zoom with the fingers, and pan with their midpoint
    const tp = twoPointers();
    setZoom(pinch.z0 * tp.d / pinch.d0); cam.tZoom = zoom;
    if (pinch.P) applyRotation(solveRotation(pinch.P, (tp.mx - CX) / R, (CY - tp.my) / R));
    return;
  }
  if (!dragging) return;
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) { press.moved = true; pressedCity = null; }
  if (grab) dragTo(e.clientX, e.clientY);
  else {                                 // grabbed the sky: turn by distance moved
    const k = 1 / R;
    rotY += (e.clientX - lastPos.x) * k; rotX = clamp(rotX + (e.clientY - lastPos.y) * k, -ROT_X_LIMIT, ROT_X_LIMIT);
  }
  lastPos = { x: e.clientX, y: e.clientY };
  sampleDrag();
});
function pointerEnd(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (pointers.size === 1) {            // one finger left after a pinch: carry on dragging from it
    const [p] = pointers.values();
    dragging = true; lastPos = { x: p.x, y: p.y }; grab = unproject(p.x, p.y); cam.samples = [];
  }
  if (pointers.size === 0) {
    // flick: carry on at the speed of the last ~100 ms of the drag (none if it had stopped)
    const s = cam.samples, now = performance.now();
    if (dragging && s.length >= 2 && now - s[s.length - 1].t < 60) {
      const a = s[0], b = s[s.length - 1], dt = (b.t - a.t) / 1000;
      if (dt > 0.008) { cam.vx = (b.rx - a.rx) / dt; cam.vy = wrapAngle(b.ry - a.ry) / dt; }
      const max = 6; cam.vx = clamp(cam.vx, -max, max); cam.vy = clamp(cam.vy, -max, max);
    }
    dragging = false; grab = null;
    if (e.type === 'pointerup' && press && !press.moved) {
      if (activeView === 'map') mapTap(press.x, press.y, e.pointerType !== 'mouse');
      else {
        if (factsOn && e.pointerType !== 'mouse') factTap = press.city;   // touch: a tap shows that city's fact (empty space hides it)
        if (press.city) onCityTap(press.city);
      }
    }
    press = null; pressedCity = null;
    canvas.style.cursor = 'grab';
  }
}
canvas.addEventListener('pointerup', pointerEnd);
canvas.addEventListener('pointercancel', pointerEnd);
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pointers.size) { hoverCity = null; mapState.hover = null; } });

// Scroll wheel / trackpad: zoom glides towards the cursor. Chrome sends trackpad pinches
// as ctrl+wheel; Safari sends its own gesture events (ignored during a touch pinch,
// which the pointer code handles).
canvas.addEventListener('wheel', e => {
  e.preventDefault(); interacted();
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
  cam.tZoom = clamp(cam.tZoom * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0022)), ZOOM_MIN, ZOOM_MAX);
  setAnchor(e.clientX, e.clientY);
}, { passive: false });
let gestureZoom0 = 1;
document.addEventListener('gesturestart', e => { e.preventDefault(); gestureZoom0 = cam.tZoom; });
document.addEventListener('gesturechange', e => {
  e.preventDefault();
  if (pointers.size >= 2 || e.target !== canvas) return;
  interacted();
  cam.tZoom = clamp(gestureZoom0 * e.scale, ZOOM_MIN, ZOOM_MAX);
  setAnchor(e.clientX ?? mouseX, e.clientY ?? mouseY);
});
document.addEventListener('gestureend', e => e.preventDefault());

// ── Audio ─────────────────────────────────────────────────
// Browsers (iOS Safari especially) only allow sound after a tap or key press, so the
// audio context is created and "unlocked" on the first interaction, and woken up again
// whenever the browser has paused it (tab hidden, device locked).
let audioCtx = null, audioUnlocked = false;
function unlockAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  if (!audioUnlocked) {
    // a silent one-sample sound played inside the tap unlocks older iOS versions
    try {
      const s = audioCtx.createBufferSource();
      s.buffer = audioCtx.createBuffer(1, 1, 22050);
      s.connect(audioCtx.destination); s.start(0);
    } catch(e) {}
    audioUnlocked = true;
  }
}
['pointerdown','touchend','keydown'].forEach(ev => window.addEventListener(ev, unlockAudio, { passive:true }));

function playChime(type) {
  const ac = audioCtx;
  if (!ac) return; // no tap yet (e.g. a restored flight landing on page load): stay silent
  if (ac.state === 'running') { scheduleNotes(ac, type); return; }
  // paused: try to wake it, but don't let a stale chime play much later
  Promise.race([ac.resume(), new Promise((_, rej) => setTimeout(rej, 1000))])
    .then(() => scheduleNotes(ac, type)).catch(() => {});
}
function scheduleNotes(ac, type) {
  try {
    let notes;
    if      (type === 'takeoff') notes = [{f:330,d:0.3},{f:392,d:0.3},{f:523,d:0.5}];
    else if (type === 'halfway') notes = [{f:440,d:0.4},{f:554,d:0.4},{f:659,d:0.4},{f:880,d:0.6}];
    else if (type === 'landing') notes = [{f:523,d:0.25},{f:523,d:0.25},{f:523,d:0.25},{f:659,d:0.5},{f:523,d:0.5},{f:659,d:0.5},{f:784,d:0.8}];
    else if (type === 'break')   notes = [{f:523,d:0.5},{f:392,d:0.5}];
    else if (type === 'resume')  notes = [{f:392,d:0.5},{f:523,d:0.5},{f:659,d:0.5}];
    else if (type === 'other')   notes = [{f:587,d:0.35},{f:784,d:0.6}];   // the other pilot took off
    let t = ac.currentTime;
    notes.forEach(({f,d}) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain); gain.connect(ac.destination);
      osc.type = type === 'landing' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + d);
      osc.start(t); osc.stop(t + d);
      t += d * 0.85;
    });
  } catch(e) {}
}

// ── Pilots ────────────────────────────────────────────────
// Two people fly: drish and kathiir. There's no sign-in: each device remembers who flies on it
// (localStorage 'pilot', only ever set on kathiir's devices). EVERY device is drish's unless it
// was switched to kathiir, by opening the link ?pilot=kathiir (?pilot=drish switches back) or by
// the hidden switch (tap the version line in stats 5 times; needed for home-screen apps, which
// keep their own storage). Nothing about pilots ever shows on her devices.
// In the database kathiir's flights and modules carry pilot: "kathiir"; drish's never carry a
// `pilot` field, so all her old data stays hers, untouched. Every view shows only the device
// pilot's flights (`isMine`), except `seq`, which counts everyone's flights.
const PILOT_KEY = 'pilot';
let devicePilot = 'drish';
try { if (localStorage.getItem(PILOT_KEY) === 'kathiir') devicePilot = 'kathiir'; } catch(e) {}
function pilot() { return devicePilot; }
function pilotOf(rec) { return rec && rec.pilot === 'kathiir' ? 'kathiir' : 'drish'; }   // no pilot = drish
function isMine(rec) { return pilotOf(rec) === devicePilot; }
function setDevicePilot(p) {
  devicePilot = p === 'kathiir' ? 'kathiir' : 'drish';
  try {
    if (devicePilot === 'kathiir') localStorage.setItem(PILOT_KEY, 'kathiir');
    else localStorage.removeItem(PILOT_KEY);   // drish's devices keep no trace of this
  } catch(e) {}
}
(function pilotFromLink() {
  const q = new URLSearchParams(location.search), p = q.get('pilot');
  if (p !== 'kathiir' && p !== 'drish') return;
  setDevicePilot(p);
  q.delete('pilot');   // tidy the address bar (and a home-screen app added from here won't carry it)
  const rest = q.toString();
  try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); } catch(e) {}
})();
// The hidden switch: 5 taps on the version line within 3 s. Not while a flight is in the air
// (a flight keeps the pilot it took off with). Switching reloads, so every view starts afresh.
let pilotTaps = [];
function versionTapped() {
  const now = Date.now();
  pilotTaps = [...pilotTaps.filter(t => now - t < 3000), now];
  if (pilotTaps.length < 5) return;
  pilotTaps = [];
  if (flight && !flight.landed) { setPill('land or stop this flight before switching pilot.'); return; }
  const other = devicePilot === 'kathiir' ? 'drish' : 'kathiir';
  askConfirm('switch pilot', `this device flies as ${pilotName(devicePilot)}. switch it to ${pilotName(other)}?`,
             'no, keep it', `yes, fly as ${pilotName(other)}`, yes => {
    if (!yes) return;
    setDevicePilot(other);
    location.reload();
  });
}
function pilotName(p) { return p === 'kathiir' ? 'kathiir' : 'drish'; }

// ── Pomodoro ──────────────────────────────────────────────
// Runs on real wall-clock time from takeoff. The phase is worked out from the clock (not
// by counting ticks), so it can't drift. Lengths are her choice (remembered on this
// device); each flight keeps the lengths it took off with.
const POMO_DEFAULT = { focus: 50, brk: 10 };   // minutes
const POMO_LIMITS = { focus: [1, 180], brk: [1, 60] };
const PREFS_KEY = 'pomoPrefs';
let pomo = null; // { start, focus, brk (ms), onBreak } while a pomodoro flight is in the air

function pomoPhase(now) {
  const cycle = pomo.focus + pomo.brk;
  const pos = Math.max(0, now - pomo.start) % cycle;
  return pos < pomo.focus
    ? { onBreak:false, left:pomo.focus - pos, limit:pomo.focus }
    : { onBreak:true,  left:cycle - pos,      limit:pomo.brk };
}
function loadPrefs() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PREFS_KEY)); } catch(e) {}
  return {
    on: !!(p && p.on),
    focus: validMinutes(p && p.focus, POMO_LIMITS.focus) ?? POMO_DEFAULT.focus,
    brk: validMinutes(p && p.brk, POMO_LIMITS.brk) ?? POMO_DEFAULT.brk,
  };
}
function savePrefs(p) { try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch(e) {} }
function validMinutes(v, [lo, hi]) {
  const n = Number(v);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
}

// ── Milestone pill ────────────────────────────────────────
// The message follows the flight's phase at the ends (runway, climb, descent,
// touchdown) and her study time in between.
const LANDED_MSG = 'landed. great session 🎉';
const BREAK_MSG = 'break time. step away 🧘';
const PAUSED_MSG = 'paused. take your time ☕';
const pillEl = $('pill');
let pillTarget = '', pillTimer = null;
// A note (news of the other pilot) covers the usual message for a few seconds, on any tab.
// Messages set meanwhile wait underneath and show when it ends.
const NOTE_MS = 8000;
let pillUnder = '', pillNote = null, noteTimer = null;
function setPill(text) { pillUnder = text; if (pillNote === null) showPill(text); }
function showNote(text) {
  pillNote = text;
  document.body.classList.add('has-note');
  showPill(text);
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    pillNote = null;
    document.body.classList.remove('has-note');
    showPill(pillUnder);
  }, NOTE_MS);
}
function showPill(text) {   // crossfade to new text
  if (text === pillTarget) return;
  pillTarget = text;
  if (!pillEl.textContent || reduceMotion.matches) { pillEl.textContent = text; return; }
  pillEl.classList.add('out');
  clearTimeout(pillTimer);
  pillTimer = setTimeout(() => { pillEl.textContent = pillTarget; pillEl.classList.remove('out'); }, 280);
}
function bannerFor(now) {
  if (flight.landed) return LANDED_MSG;
  if (flight.paused) return PAUSED_MSG;
  if (pomo && pomo.onBreak) return BREAK_MSG;
  const { phase } = flightState(now), p = flightProgress(now);
  if (phase === 'runway')  return 'preparing for takeoff 🛫';
  if (phase === 'climb')   return 'wheels up — lock in 👀';
  if (phase === 'descent') return 'starting our descent. almost there';
  if (phase === 'landing') return LANDED_MSG;   // one message from touchdown on
  return p >= 0.5 ? 'past halfway. keep going ⏳' : 'stay focused. 🫡';
}
function updateBanner(now) { if (flight) setPill(bannerFor(now)); }

// ── Flight timing ─────────────────────────────────────────
// Flight time runs at `speed` × real time, and stands still while paused. We store how
// much flight time had passed (virtMs) at the last change of speed or pause (lastT);
// everything else is worked out from the clock. So a speed change never makes progress
// jump, and a tick that runs late (background tab) still gives the right numbers.
// Two kinds of progress:
//   flightProgress = share of the flight's TIME done: study timer, messages, halfway chime
//   flightState    = where the plane IS (share of distance), its speed and phase
let flight = null;
const chkPomo  = $('chk-pomo');
const speedBtns = [...document.querySelectorAll('[data-speed]')];
let chosenSpeed = 1;

function selectedSpeed() { return chosenSpeed; }
function showSpeed(v) { speedBtns.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === v))); }
function newFlightId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
function flightVirt(now) { return flight.paused ? flight.virtMs : flight.virtMs + (now - flight.lastT) * flight.speed; }
function flightProgress(now) { return flight.landed ? 1 : Math.min(1, flightVirt(now) / flight.totalMs); }
function flightState(now) {
  return flight.landed ? { frac: 1, v: 0, phase: 'landed' } : profileAt(flight.prof, Math.min(flight.totalMs, flightVirt(now)));
}
// active real time so far, leaving out pauses
function activeMs(now) { return (now - flight.startT) - flight.pausedMs - (flight.paused ? now - flight.pausedAt : 0); }

// The flight in the air is kept on this device so a refresh (or reopening the tab)
// carries on where it was. Only the unfinished flight lives here; finished flights are
// in Firestore. If the browser clears this, only the current flight is lost.
const ACTIVE_KEY = 'activeFlight';
function persistFlight() {
  try {
    if (!flight || flight.landed) { localStorage.removeItem(ACTIVE_KEY); return; }
    localStorage.setItem(ACTIVE_KEY, JSON.stringify({
      v:1, model:flight.model, id:flight.id, pilot:flight.pilot, from:flight.from.n, to:flight.to.n, module:flight.module, startT:flight.startT,
      virtMs:flight.virtMs, lastT:flight.lastT, speed:flight.speed, sped:flight.sped,
      paused:flight.paused, pausedAt:flight.pausedAt, pausedMs:flight.pausedMs,
      pomoStart: pomo ? pomo.start : null,
      pomoFocus: pomo ? pomo.focus : null, pomoBreak: pomo ? pomo.brk : null,
    }));
  } catch(e) {}
}
function restoreFlight() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(ACTIVE_KEY)); } catch(e) {}
  if (!s || s.v !== 1) return;
  const from = findCity(s.from), to = findCity(s.to);
  if (!from || !to || from === to) { try { localStorage.removeItem(ACTIVE_KEY); } catch(e) {} return; }
  launch({ ...s, from, to }, true);
}

function startFlight(from, to, pomoMins) {
  stopFlight();
  const now = Date.now(), speed = selectedSpeed();
  launch({ model:2, id:newFlightId(), pilot: pilot(), from, to, module: sel.module, startT:now, virtMs:0, lastT:now, speed, sped: speed > 1,
           paused:false, pausedAt:null, pausedMs:0,
           pomoStart: pomoMins ? now : null,
           pomoFocus: pomoMins ? pomoMins.focus * 60000 : null,
           pomoBreak: pomoMins ? pomoMins.brk * 60000 : null }, false);
}

function launch(s, restored) {
  const km = routeKm(s.from, s.to);
  // model 2 = the realistic profile. A flight saved before it existed (no model) keeps
  // the old flat 900 km/h timing, so its progress doesn't jump when the app updates.
  const model = s.model === 2 ? 2 : 1;
  const prof = model === 2 ? buildProfile(km) : legacyProfile(km);
  // the pilot it took off with; a flight kept from before two pilots belongs to this device's pilot
  const who = s.pilot === 'kathiir' || s.pilot === 'drish' ? s.pilot : pilot();
  flight = { id:s.id, pilot:who, model, from:s.from, to:s.to, module:s.module || null, km, prof, totalMs:prof.totalMs,
             startT:s.startT, virtMs:s.virtMs, lastT:s.lastT, speed:s.speed, sped:!!s.sped,
             paused:!!s.paused, pausedAt:s.pausedAt ?? null, pausedMs:s.pausedMs || 0,
             landed:false, halfwayChimed:false };
  const now = Date.now();
  pomo = s.pomoStart != null
    ? { start:s.pomoStart, focus:s.pomoFocus || POMO_DEFAULT.focus * 60000, brk:s.pomoBreak || POMO_DEFAULT.brk * 60000, onBreak:false }
    : null;
  if (pomo && !flight.paused) pomo.onBreak = pomoPhase(now).onBreak;   // no chime for the current phase
  if (restored) flight.halfwayChimed = flightProgress(now) >= 0.5;     // or for a halfway already passed
  sel.from = flight.from; sel.to = flight.to;
  chosenSpeed = flight.speed; showSpeed(chosenSpeed);
  persistFlight();
  if (!restored) { playChime('takeoff'); reportProgress(flight, 'flying', 0); }
  showLivePass(!restored);   // takeoff: the boarding pass prints and tears; after a refresh it's just there
  frameRoute(flight.from, flight.to, flightState(now).frac);
  cam.lastInteract = performance.now();
  renderState();
  tick();
  if (flight && !flight.landed) reportLive(flight, flight.paused ? 'paused' : 'flying');   // after a refresh too, in case the last one was lost
}

function tick() {
  if (!flight || flight.landed || flight.paused) return;
  const now = Date.now();
  const virt = flightVirt(now);
  if (virt >= flight.totalMs) { land(); return; }
  if (flight.pilot === 'kathiir' && activeMs(now) - (flight.reportedMs ?? -Infinity) >= PROGRESS_EVERY) {
    reportProgress(flight, 'flying', activeMs(now));
  }
  const p = virt / flight.totalMs;
  if (pomo) {
    const onBreak = pomoPhase(now).onBreak;
    if (onBreak !== pomo.onBreak) { pomo.onBreak = onBreak; playChime(onBreak ? 'break' : 'resume'); }
  }
  if (p >= 0.5 && !flight.halfwayChimed) { flight.halfwayChimed = true; playChime('halfway'); }
  if (activeView === 'fly') updateBanner(now);
}

function land() {
  // the exact moment it reached 100%, even if this tick ran late or the page was closed
  const landT = Math.max(flight.startT, flight.lastT + (flight.totalMs - flight.virtMs) / flight.speed);
  flight.landed = true;
  flight.landT = landT;
  flight.activeMs = Math.max(0, (landT - flight.startT) - flight.pausedMs);   // real study time, pauses left out
  pomo = null;
  persistFlight(); // clears the stored in-progress flight
  reportProgress(flight, 'flying', flight.activeMs);   // the final minutes; 'landed' only once it's saved (saveToHistory)
  playChime('landing');
  landLivePass();
  here = flight.to; landedIn.add(flight.to.n);
  recentLegs = [...recentLegs, [flight.from, flight.to]].slice(-2);   // she's now here (no need to wait for the save)
  renderState();
  saveToHistory(flight, landT);
}

function stopFlight() {
  if (flight && !flight.landed) {
    reportProgress(flight, 'stopped', activeMs(Date.now()));   // kathiir's study time still counts
    reportLive(flight, 'stopped');
    dropLivePass();
  }
  flight = null; pomo = null;
  persistFlight(); // clears the stored in-progress flight
  renderState();
}

// Pause freezes the flight clock and the pomodoro. Resuming starts a fresh focus period
// (the pause was a break in itself). Paused time isn't counted anywhere.
function pauseFlight() {
  if (!flight || flight.landed || flight.paused) return;
  tick();                        // land first if it was already due
  if (flight.landed) return;
  const now = Date.now();
  flight.virtMs = flightVirt(now); flight.lastT = now;
  flight.paused = true; flight.pausedAt = now;
  persistFlight();
  reportProgress(flight, 'paused', activeMs(now));
  reportLive(flight, 'paused');
  renderState();
}
function resumeFlight() {
  if (!flight || !flight.paused) return;
  const now = Date.now();
  flight.pausedMs += now - flight.pausedAt;
  flight.paused = false; flight.pausedAt = null; flight.lastT = now;
  if (pomo) { pomo.start = now; pomo.onBreak = false; }
  persistFlight();
  reportProgress(flight, 'flying', activeMs(now));
  reportLive(flight, 'flying');
  renderState();
  tick();
}

// ── Study time so far (kathiir's flights only) ───────────────
// kathiir's dash counts his study hours from his flights. So a long flight counts before it lands
// (paused for a day, or stopped), his app also keeps progress/{flightId} up to date: at
// takeoff, pause, resume, stop and landing, every 10 minutes of study, and when the app goes
// to the background. realMin = real study time, pauses left out (same as a landed flight's).
// 'landed' is written only AFTER the flight is saved: the dash reads "landed, but no flight" as
// "deleted" and hides the hours, so a save that failed must not say landed.
// Drish's flights never write this. Never awaited: the write settles in the background.
const PROGRESS_EVERY = 10 * 60000;
function reportProgress(f, state, realMs) {
  if (!f || f.pilot !== 'kathiir') return;
  f.reportedMs = realMs;
  const p = { id: f.id, from: f.from.n, to: f.to.n, module: f.module || null, startedAt: new Date(f.startT),
              realMin: Math.min(3000, Math.max(0, Math.round(realMs / 60000))), state };
  dbReady.then(DB => DB.saveProgress && DB.saveProgress(p)).catch(e => console.error(e));
}
// going to the background (iOS may suspend the page for hours): send the time so far
function reportOnHide() {
  if (!document.hidden || !flight || flight.landed || flight.paused || flight.pilot !== 'kathiir') return;
  const ms = activeMs(Date.now());
  if (ms - (flight.reportedMs ?? -Infinity) >= 60000) reportProgress(flight, 'flying', ms);
}
document.addEventListener('visibilitychange', reportOnHide);

speedBtns.forEach(b => b.addEventListener('click', () => {
  chosenSpeed = Number(b.dataset.speed); showSpeed(chosenSpeed);
  if (nearOpen && !flight) renderNear();   // the suggestion groups follow the speed
  if (!flight || flight.landed) return;   // before takeoff it just sets the speed to fly at
  tick();                        // land first if it was already due at the old speed
  if (flight.landed) return;
  const now = Date.now();
  flight.virtMs = flightVirt(now); flight.lastT = now;
  flight.speed = chosenSpeed;
  if (flight.speed > 1) flight.sped = true;
  persistFlight();
  reportLive(flight, flight.paused ? 'paused' : 'flying');
  $('fl-real').hidden = flight.speed === 1;
  tick();
}));

// Background tabs slow normal timers right down (Chrome: to once a minute), which made
// chimes, pomodoro switches and the landing save late. A tiny Web Worker's timer is not
// slowed as much, so it drives tick(). Fallback: plain setInterval.
(function startTicker() {
  try {
    const src = 'setInterval(function(){postMessage(0)},500)';
    const w = new Worker(URL.createObjectURL(new Blob([src], { type:'text/javascript' })));
    w.onmessage = tick;
  } catch(e) {
    setInterval(tick, 500);
  }
})();
// Coming back to the tab or device: catch up straight away and wake the audio.
function onReturn() {
  if (document.hidden) return;
  if (audioCtx && audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  checkSize();
  setTimeout(checkSize, 300);   // iOS can settle its sizes a moment after showing the page
  tick();
  announceOther();
  checkForUpdate();
}
document.addEventListener('visibilitychange', onReturn);
window.addEventListener('pageshow', onReturn);
window.addEventListener('focus', onReturn);

// ── The other pilot ───────────────────────────────────────
// Each pilot's globe shows the other's plane: flying its route, or parked where they last
// landed. live/{pilot} holds their flight in the air (route, speed and clock; never the module),
// written by reportLive on every change and only then: this app works out where the plane is now
// from the clock, exactly as for its own flight. Never on the map tab.
const OTHER = pilot() === 'kathiir' ? 'drish' : 'kathiir';
const OVERDUE_MS = 24 * 3600000;      // how long to trust a landing that was never reported
const OTHER_SEEN_KEY = 'otherSeen';   // the last of their flights announced here (once each)
const other = { live: null, prof: null, last: null, pending: null,   // last = the city they last landed in
                shown: null, shownAt: 0, ghost: null,
                flights: null, known: null, told: new Set(), onWay: null, newest: null, missedTimer: 0 };   // see tellMissed

function reportLive(f, state) {
  if (!f || f.model !== 2) return;
  const l = { flightId: f.id, from: f.from.n, to: f.to.n, startedAt: new Date(f.startT),
              virtMs: state === 'landed' ? f.totalMs : Math.max(0, f.virtMs), lastT: new Date(state === 'landed' ? f.landT : f.lastT), speed: f.speed, state };
  dbReady.then(DB => DB.saveLive && DB.saveLive(f.pilot, l)).catch(e => console.error(e));
}

// Where they are now: { from, to, frac, paused } in the air, { city } parked, or null.
function otherPlace(now) {
  const l = other.live;
  if (l && (l.state === 'flying' || l.state === 'paused')) {
    const paused = l.state === 'paused';
    // their clock may be a little ahead of this one: never before the last change
    const virt = l.virtMs + (paused ? 0 : Math.max(0, now - l.lastT) * l.speed);
    if (virt < other.prof.totalMs) return { from: l.from, to: l.to, frac: profileAt(other.prof, virt).frac, paused };
    // it must have landed, but their app is closed (it saves the landing when it's next opened)
    const landT = l.lastT.getTime() + (other.prof.totalMs - l.virtMs) / l.speed;
    if (now - landT < OVERDUE_MS) return { city: l.to };
  }
  return other.last ? { city: other.last } : null;
}
// Parked: their plane stands on the city, nose to the north, and the city's name gets a line under
// it (drawCities). When a flight ends its route fades away; after a stop the plane also fades from
// where it was and back in where they're parked, rather than jumping.
const FADE_MS = 900;
let otherBoxes = [];      // where the plane and its tag were drawn this frame: city names keep clear (drawCities)
let otherParked = null;   // the city they're parked in, while that's shown
function drawOther(t) {
  otherBoxes = []; otherParked = null;
  const at = activeView === 'map' ? null : otherPlace(Date.now());
  const now = performance.now(), was = other.shown;
  if (was && was.from && now - other.shownAt < 500 && !(at && at.from === was.from && at.to === was.to) && !reduceMotion.matches) {
    other.ghost = { at: was, t0: now, moved: !!at && at.city !== was.to };
  }
  other.shown = at; other.shownAt = now;
  let k = 1;
  if (other.ghost) {
    k = (now - other.ghost.t0) / FADE_MS;
    if (k >= 1 || !at) { other.ghost = null; k = 1; }
    else {
      ctx.save(); ctx.globalAlpha = 1 - k; drawOtherFlight(other.ghost.at, t, other.ghost.moved); ctx.restore();
      if (!other.ghost.moved) k = 1;   // it landed: the plane is already there
    }
  }
  if (!at) return;
  ctx.save(); ctx.globalAlpha = k;
  if (at.city) {
    const { lat, lng } = at.city, P = ll2xyz(lat, lng), p = project(...P);
    otherParked = at.city;
    if (p.vis) drawPlane(p.sx, p.sy, planePose(P, ll2xyz(lat > 89 ? lat - 1 : lat + 1, lng), 0), null, PLANE_COLOURS[OTHER]);
  } else drawOtherFlight(at, t, true);
  ctx.restore();
}
function drawOtherFlight(at, t, withPlane) {   // the same route as her own, but thinner and fainter
  const a = ll2xyz(at.from.lat, at.from.lng), b = ll2xyz(at.to.lat, at.to.lng), P = slerp(a, b, at.frac), p = project(...P);
  const steps = 120, cut = Math.floor(steps * at.frac);
  const pts = Array.from({ length: steps + 1 }, (_, i) => slerp(a, b, i / steps));
  ctx.lineCap = 'round';
  ctx.setLineDash([2, 6]); strokePath([P, ...pts.slice(cut + 1)]);
  ctx.strokeStyle = 'rgba(235,242,255,0.26)'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.setLineDash([]);
  strokePath([...pts.slice(0, cut + 1), P]); ctx.strokeStyle = 'rgba(255,189,90,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (!withPlane || !p.vis) return;
  drawRoutePlane(a, b, at.frac, at.paused, t, OTHER);
  const tag = `${pilotName(OTHER)} ${at.paused ? '· paused' : '→ ' + at.to.n}`, x = p.sx, y = p.sy;
  ctx.textAlign = 'center';
  drawLabel(tag, x, y - 15, HERE_CAPTION[OTHER], FONT_HERE);
  const half = ctx.measureText(tag).width / 2;
  ctx.textAlign = 'start';
  otherBoxes = [{ x0: x - 9, x1: x + 9, y0: y - 9, y1: y + 9 }, { x0: x - half, x1: x + half, y0: y - 25, y1: y - 12 }];
}

// ── Planes out of sight ──
// A plane round the back (or, zoomed in, outside the circle) gets a small button on the globe's
// rim, on the side it's nearest to; tapping it turns the globe there. One for this pilot
// (flying or "you're here"), one for the other. If both are the same way, the other's moves along a little.
const RIM_GAP = 32;   // px between the two
function placeOf(at) {   // → the point on the Earth
  return at.city ? ll2xyz(at.city.lat, at.city.lng)
    : slerp(ll2xyz(at.from.lat, at.from.lng), ll2xyz(at.to.lat, at.to.lng), at.frac);
}
// This pilot: their flight, where it just landed, or the "you're here" city while that's marked.
function ownPlace(now) {
  if (flight && !flight.landed) return { from: flight.from, to: flight.to, frac: flightState(now).frac, paused: flight.paused };
  const city = flight ? flight.to : youHereNow();
  return city ? { city } : null;
}
function drawRims() {
  const now = Date.now(), map = activeView === 'map';
  const mine = placeRim($('btn-mine'), map ? null : ownPlace(now), flight ? pilotOf(flight) : pilot(), null);
  placeRim($('btn-other'), map ? null : otherPlace(now), OTHER, mine);
}
function placeRim(btn, at, who, avoid) {   // → its angle on the rim, or null when hidden
  const p = at && project(...placeOf(at));
  btn.hidden = !p || p.vis;
  if (btn.hidden) return null;
  const dx = p.sx - CX, dy = p.sy - CY, r = baseR + 4;
  let ang = Math.hypot(dx, dy) < 1 ? -Math.PI / 2 : Math.atan2(dy, dx);   // exactly behind: the top will do
  if (avoid !== null) {
    const gap = RIM_GAP / r, d = wrapAngle(ang - avoid);
    if (Math.abs(d) < gap) ang = avoid + (d < 0 ? -gap : gap);
  }
  btn.style.transform = `translate(${(CX + Math.cos(ang) * r).toFixed(1)}px, ${(CY + Math.sin(ang) * r).toFixed(1)}px)`;
  btn.style.setProperty('--plane', at.paused ? '#a8b7cf' : HERE_COLOURS[who]);
  return ang;
}
function turnTo(at) {
  if (!at) return;
  interacted();                 // (in flight, the globe drifts back to the route as usual)
  cam.vx = cam.vy = 0; cam.anchor = null;
  cam.auto = viewCentredOn(placeOf(at), Math.min(cam.tZoom, 2));
}
$('btn-other').setAttribute('aria-label', `turn the globe to ${pilotName(OTHER)}`);
$('btn-other').title = `turn to ${pilotName(OTHER)}`;
$('btn-other').addEventListener('click', () => turnTo(otherPlace(Date.now())));
$('btn-mine').addEventListener('click', () => turnTo(ownPlace(Date.now())));

// Where they last landed, kept up to date as flights are saved or deleted on any device. Read
// apart from loadMine, which keeps their flights out of every view.
function onFlights(list, fresh) {
  const theirs = list.filter(x => !isMine(x) && findCity(x.to)).sort((a, b) => a.seq - b.seq);
  other.last = theirs.length ? findCity(theirs[theirs.length - 1].to) : null;
  if (fresh) { other.flights = theirs; announceOther(); }
  if (activeView === 'stats' && statsWho !== 'you') setStats(list);   // a landing shows while they're looking
}

function onOtherLive(l, fresh) {
  const was = other.live;
  const from = l && findCity(l.from), to = l && findCity(l.to);
  other.live = null;
  if (from && to && from !== to) {
    other.live = { ...l, from, to };
    other.prof = buildProfile(routeKm(from, to));
    if (l.state === 'landed' && was && was.flightId === l.flightId && was.state !== 'landed') other.last = to;   // in case the flight list is a moment behind
  }
  if (fresh && other.live && (l.state === 'flying' || l.state === 'paused')) other.sawInAir = l.flightId;
  if (fresh) { other.pending = other.live; announceOther(); }   // only the server's answer is news, not this device's old copy
}
// Tell the viewer about a takeoff and a landing, once each, as they happen (with a chime, unless
// they're mid-flight themselves). What they weren't here for is left to tellMissed. A stop says
// nothing. otherSeen = the flight's id once its takeoff is told, id + ':landed' once its landing is.
const NEWS_FRESH_MS = 90000;
const tellOther = text => showNote(`${pilotName(OTHER)} ${text}`);
function announceOther() {
  if (document.hidden) return;   // in the background: kept for when they come back
  clearTimeout(other.missedTimer);
  other.missedTimer = setTimeout(tellMissed, MISSED_WAIT_MS);
  const l = other.pending;
  if (!l) return;
  other.pending = null;
  let seen = other.seen;
  if (!seen) try { seen = localStorage.getItem(OTHER_SEEN_KEY); } catch(e) {}
  const landed = l.state === 'landed', done = l.flightId + ':landed';
  if (seen === done || (seen === l.flightId && !landed)) return;
  const chime = () => { if (uiState() !== 'flying') playChime('other'); };
  other.seen = landed ? done : l.flightId;
  try { localStorage.setItem(OTHER_SEEN_KEY, other.seen); } catch(e) {}
  if (l.state === 'stopped') return;
  const now = Date.now();
  if (now - (landed ? l.lastT : l.startedAt) < NEWS_FRESH_MS) {   // lastT = the moment it landed
    if (landed) other.told.add(l.flightId);
    tellOther(landed ? `landed in ${l.to.n} 🎉` : `took off for ${l.to.n} ✈`);
    chime();
  } else if (landed) { if (seen !== l.flightId) other.newest = l.flightId; }
  else if (now - l.startedAt < 24 * 3600000) other.onWay = l.flightId;
}

// What they did since this device last looked, in one message and never with a chime. Every one of
// their flights this device knows about is kept by id (otherKnown), so nothing is counted twice,
// and one uploaded late or saved after a deleted one still counts. It waits a moment, because their
// flights and their live flight arrive separately.
const OTHER_KNOWN_KEY = 'otherKnown:' + OTHER,   // (by name: a device can switch pilot)
      MISSED_WAIT_MS = 1500;
function missedText(missed, flyingTo) {   // missed: their flights, oldest first; flyingTo: a city's name, or null
  const n = missed.length, to = missed.map(f => findCity(f.to).n);
  if (!n) return flyingTo ? `is on the way to ${flyingTo} ✈` : null;
  const what = n === 1 ? `flew to ${to[0]}`
    : n > 2 ? `flew ${n} times`
    : flyingTo ? 'flew twice'
    : to[0] === to[1] ? `flew to ${to[0]} twice` : `flew to ${to[0]} and ${to[1]}`;
  return `${what} while you were away` + (flyingTo ? `, now on the way to ${flyingTo} ✈` : n > 2 ? `, now in ${to[n - 1]}` : '');
}
function tellMissed() {
  if (document.hidden || !other.flights) return;
  const now = Date.now(), l = other.live, ids = other.flights.map(f => f.id);
  let known = other.known;
  if (!known) try { known = JSON.parse(localStorage.getItem(OTHER_KNOWN_KEY)); } catch(e) {}
  // the first time there's nothing to compare with: only their latest landing can be news
  if (!Array.isArray(known)) known = ids.filter(id => !(l && id === other.newest && now - l.lastT < 24 * 3600000));
  const had = new Set(known), missed = other.flights.filter(f => !had.has(f.id));
  // a landing this second: the flight is here but the news of it isn't yet, so let that come first
  if (l && l.state !== 'landed' && missed.some(f => f.id === l.flightId && now - asDate(f.endedAt) < NEWS_FRESH_MS)) {
    other.missedTimer = setTimeout(tellMissed, MISSED_WAIT_MS);
    return;
  }
  other.known = ids;
  try { localStorage.setItem(OTHER_KNOWN_KEY, JSON.stringify(ids)); } catch(e) {}
  const inAir = l && (l.state === 'flying' || l.state === 'paused') && !ids.includes(l.flightId) && !(otherPlace(now) || {}).city;
  const onWay = inAir && other.onWay === l.flightId;
  other.onWay = null;
  if (missed.every(f => other.told.has(f.id)) && !onWay) return;   // nothing, or all told as it happened
  if (missed.length === 1 && !inAir && other.sawInAir === missed[0].id) { tellOther(`has landed in ${findCity(missed[0].to).n}`); return; }
  tellOther(missedText(missed, inAir ? l.to.n : null));
}
function watchOther() {
  dbReady.then(DB => {
    if (DB.watchFlights) DB.watchFlights(onFlights);
    if (DB.watchLive) DB.watchLive(OTHER, onOtherLive);
  }).catch(e => console.error(e));
}

// ── Updates ───────────────────────────────────────────────
// GitHub Pages lets devices cache files for 10 minutes, and a home-screen app often just
// resumes the old page rather than reloading. So index.html tags its files ?v=<version>, and
// whenever the app opens or comes back to the front it fetches index.html fresh (no cache)
// and reloads if the version there is different. Safe mid-flight: the flight resumes after a
// reload. A landing save in progress is waited for first.
// RULE: every release changes the version in index.html (all three ?v= tags; tests check).
const APP_VERSION = ((document.querySelector('script[src*="app.js"]') || {}).src || '').match(/[?&]v=([\w.-]+)/)?.[1] || '';
$('app-version').textContent = 'version ' + (APP_VERSION || 'unknown');   // stats tab: which version is this device running?
// kathiir's devices also say who they fly as (hers stay exactly as they were); 5 taps = switch pilot
if (pilot() === 'kathiir') $('app-version').textContent += ' · ' + pilotName('kathiir');
$('app-version').addEventListener('click', versionTapped);
let updateCheckedAt = 0;
function checkForUpdate() {
  if (!APP_VERSION || location.protocol === 'file:') return;
  const now = Date.now();
  if (now - updateCheckedAt < 20000) return;   // focus + pageshow + visibilitychange together = one check
  updateCheckedAt = now;
  const stop = new AbortController();
  setTimeout(() => stop.abort(), 6000);        // never hang on a bad connection
  fetch(location.pathname + '?check=' + now, { cache: 'no-store', signal: stop.signal })
    .then(r => r.ok ? r.text() : '')
    .then(html => {
      const live = html.match(/app\.js\?v=([\w.-]+)/)?.[1];
      if (!live || live === APP_VERSION) return;
      // if a reload for this version already came back old (a stubborn cache), don't loop
      if (sessionStorage.getItem('reloadedFor') === live) return;
      sessionStorage.setItem('reloadedFor', live);
      reloadWhenIdle(live, 0);
    })
    .catch(() => {});
}
function reloadWhenIdle(live, tries) {
  if (savesRunning > 0 && tries < 20) { setTimeout(() => reloadWhenIdle(live, tries + 1), 500); return; }
  // (the in-progress flight is already kept on the device on every change, so nothing to do)
  // a new address (?v=...) so the device can't hand back its cached copy of the page
  location.replace(location.pathname + '?v=' + encodeURIComponent(live));
}
setTimeout(checkForUpdate, 1500);   // also once on opening (the page itself may be a cached copy)

// ── Interface ─────────────────────────────────────────────
// Three states on the fly tab: plan (choose a route), flying, landed.
const sel = { from: null, to: null, module: null };   // the flight being planned (module stays chosen between flights)
const inpFrom = $('inp-from'), inpTo = $('inp-to');
const cardPlan = $('card-plan'), cardFlight = $('card-flight'), cardLanded = $('card-landed'), cardNear = $('card-near');
let here = null;                 // the city she last landed in (see "Suggestions")
let landedIn = new Set();        // names of every city she's landed in, for the "new" tags
let nearOpen = false, nearHover = null;
let nearFrom = null;             // the city the suggestions list is from (usually `here`)
let recentLegs = [];             // her last two flights as [from, to] cities, oldest first (the gold glow)
let hereShown = false;           // the globe has turned to `here` once (on opening)
const pomoFocusInp = $('pomo-focus'), pomoBreakInp = $('pomo-break');
let activeView = 'fly';

function uiState() { return !flight ? 'plan' : flight.landed ? 'landed' : 'flying'; }
function currentEnds() { return flight ? { from: flight.from, to: flight.to } : sel; }

// hours → "23 min", "10 h 37 min"
function durWords(ms) {
  const totalMin = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}
// ms → "9h 32m" / "12:05" style countdown
function clock(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(s).padStart(2, '0')}`;
}
function formatDur(hours) {   // history display string (kept identical to older flights)
  const totalSec = Math.round(hours * 3600);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return h + 'h ' + String(m).padStart(2,'0') + 'm';
  if (m > 0) return m + 'm ' + String(s).padStart(2,'0') + 's';
  return s + 's';
}
const textCache = new Map();
function setText(el, text) { if (textCache.get(el) !== text) { textCache.set(el, text); el.textContent = text; } }
function setRoute(el, from, to) {   // "london ✈ paris" built safely
  el.replaceChildren(document.createTextNode(from), Object.assign(document.createElement('span'), { className: 'plane', textContent: '✈' }), document.createTextNode(to));
}

function renderState() {
  const st = uiState();
  if (st !== 'plan') { nearOpen = false; nearHover = null; }
  cardPlan.hidden = st !== 'plan' || nearOpen;
  cardNear.hidden = st !== 'plan' || !nearOpen;
  cardFlight.hidden = st !== 'flying';
  cardLanded.hidden = st !== 'landed';
  $('speed-row').hidden = st === 'landed';
  $('btn-fly').hidden = st !== 'plan' || nearOpen;
  showNearButton();
  if (st === 'plan' && nearOpen) renderNear();
  document.body.classList.toggle('in-flight', st === 'flying');
  document.body.classList.toggle('paused', st === 'flying' && flight.paused);
  chkPomo.disabled = st === 'flying';
  textCache.clear();
  if (st === 'plan') {
    inpFrom.value = sel.from ? sel.from.n : inpFrom.value;
    inpTo.value = sel.to ? sel.to.n : inpTo.value;
    updatePlan();
  } else if (st === 'flying') {
    setRoute($('fl-route'), flight.from.n, flight.to.n);
    $('fl-module').textContent = flight.module || '';
    $('pomo-ring').hidden = !pomo;
    $('fl-real').hidden = flight.speed === 1;
    resetStopButton();
    const btnPause = $('btn-pause');
    btnPause.textContent = flight.paused ? 'resume' : 'pause';
    btnPause.classList.toggle('resume', flight.paused);
    btnPause.setAttribute('aria-pressed', String(flight.paused));
    updateHud(Date.now());
    updateBanner(Date.now());
  } else {
    const f = flight;
    $('ld-title').textContent = `landed in ${f.to.n}`;
    $('ld-sub').textContent = `${fmtNum(f.km)} km and ${durWords(f.totalMs)} of ${f.module || 'study'}. lovely work.`;
    $('btn-onward').textContent = `fly onward from ${f.to.n}`;
    $('ld-fact').hidden = !f.to.fact;
    $('ld-fact').replaceChildren(el('b', null, 'did you know? '), document.createTextNode(f.to.fact));
    // badges this landing earned: each one opens it in the stats tab
    const nb = f.newBadges || [];
    $('ld-badge').hidden = !nb.length;
    $('ld-badge').replaceChildren(...(nb.length ? [el('span', 'landed-badge-lead', `new badge${nb.length > 1 ? 's' : ''} 🎉`),
      ...nb.map(b => { const x = el('button', 'badge-link', `${b.icon} ${b.name}`); x.type = 'button'; x.title = 'see it in your stats';
                       x.addEventListener('click', () => openBadge(b.id)); return x; })] : []));
    setPill(LANDED_MSG);
  }
}

function updatePlan() {
  const msg = $('plan-msg');
  const ok = sel.from && sel.to && sel.from !== sel.to;
  const preview = $('route-preview');
  if (ok) {
    const km = routeKm(sel.from, sel.to);
    preview.replaceChildren(
      Object.assign(document.createElement('b'), { textContent: `${fmtNum(km)} km` }),
      document.createTextNode(`, about ${durWords(routeMs(km))} of study`));
  }
  preview.hidden = !ok;
  showNearLink();
  if (ok) msg.textContent = '';
  if (activeView === 'fly' && uiState() === 'plan' && nearOpen) setPill('pick somewhere to fly to ✈');
  else if (activeView === 'fly' && uiState() === 'plan') {
    setPill(!sel.from ? 'tap a city to set off from'
          : !sel.to ? 'now pick where you’re flying to'
          : sel.from === sel.to ? 'pick two different cities'
          : 'ready when you are ✈');
  }
}

// HUD numbers, refreshed every frame while in the air (cheap: text only changes when needed)
function updateHud(now) {
  if (uiState() !== 'flying') return;
  updateLivePass(now);
  const virt = Math.min(flight.totalMs, flightVirt(now));
  const st = flightState(now);                       // where the plane is: distance share, speed, phase
  setText($('fl-left'), clock(flight.totalMs - virt));
  setText($('fl-left-label'), flight.paused ? 'paused, take your time' : 'left in the air');
  if (flight.speed !== 1) setText($('fl-real'), `${clock((flight.totalMs - virt) / flight.speed)} real time at ${flight.speed}x`);
  const v = Math.round(st.v / 10) * 10;
  setText($('fl-phase'), flight.paused ? 'holding position'
    : st.phase === 'runway' ? 'on the runway'
    : st.phase === 'climb' ? `climbing, ${v} km/h`
    : st.phase === 'cruise' ? `cruising at ${v} km/h`
    : st.phase === 'descent' ? `descending, ${v} km/h`
    : 'touching down');
  $('fl-bar').style.width = (st.frac * 100).toFixed(2) + '%';
  setText($('fl-flown'), `${fmtNum(st.frac * flight.km)} km flown`);
  setText($('fl-togo'), `${fmtNum(flight.km - st.frac * flight.km)} km to go`);
  if (pomo && flight.paused) {                       // frozen; resuming starts a fresh focus period
    $('pomo-ring').classList.remove('break');
    $('pomo-arc').style.strokeDashoffset = '0';
    setText($('pomo-time'), `${Math.round(pomo.focus / 60000)}m`);
    setText($('pomo-phase'), 'paused');
  } else if (pomo) {
    const ph = pomoPhase(now);
    $('pomo-ring').classList.toggle('break', ph.onBreak);
    $('pomo-arc').style.strokeDashoffset = (169.65 * (1 - ph.left / ph.limit)).toFixed(2);
    setText($('pomo-time'), ph.left >= 60000 ? `${Math.ceil(ph.left / 60000)}m` : `${Math.ceil(ph.left / 1000)}s`);
    setText($('pomo-phase'), ph.onBreak ? 'break' : 'focus');
  }
}

// Choosing cities: by tapping the globe (first tap = from, second = to) or by typing.
function onCityTap(c) {
  if (nearOpen && uiState() === 'plan') { if (c !== nearFrom) pickNear(c); return; }   // the suggestions list is open: a tapped city is the destination
  if (uiState() === 'landed') { stopFlight(); }
  if (uiState() !== 'plan') return;
  if (sel.from === c && !sel.to) sel.from = null;
  else if (sel.to === c) sel.to = null;
  else if (sel.from === c) { sel.from = sel.to; sel.to = null; }
  else if (!sel.from) sel.from = c;
  else if (!sel.to) sel.to = c;
  else { sel.from = c; sel.to = null; }
  inpFrom.value = sel.from ? sel.from.n : '';
  inpTo.value = sel.to ? sel.to.n : '';
  $('plan-msg').textContent = '';
  updatePlan();
  if (sel.from && sel.to) frameRoute(sel.from, sel.to);   // a tapped city is already in view; a full route gets framed
}
// After choosing a city by typing: show the whole route, or turn to the city.
function faceChoice(c) {
  if (sel.from && sel.to && sel.from !== sel.to) frameRoute(sel.from, sel.to);
  else if (c) faceCity(c);
}

// ── Suggestions: "fly from where you are" ──
// `here` is where her newest flight landed. The plan card's top button opens #card-near:
// every other city from `here`, grouped by study time at the chosen speed, shortest
// first. Picking one fills the plan card (from = here) and the normal fly button takes over.
const NEAR_GROUPS = [
  { max: 45, label: 'under 45 min' },
  { max: 90, label: '45 min – 1.5 h' },
  { max: 135, label: '1.5 – 2.25 h' },
  { max: 180, label: '2.25 – 3 h' },
  { max: Infinity, label: '3 h +' },
];
const NEAR_ROWS = 6;   // rows an open group shows before "show all"
// Pure: from a city, at a speed, with the set of names she's landed in → the groups.
function suggestFrom(from, speed, visited) {
  const groups = NEAR_GROUPS.map(g => ({ label: g.label, max: g.max, items: [] }));
  for (const c of CITIES) {
    if (c === from) continue;
    const km = routeKm(from, c), ms = routeMs(km) / speed;
    groups.find(g => ms / 60000 <= g.max).items.push({ c, km, ms, isNew: !visited.has(c.n) });
  }
  for (const g of groups) g.items.sort((a, b) => a.ms - b.ms);
  return groups;
}
// From the flight list (newest first): where she is, and everywhere she's been.
function setHereFrom(list) {
  landedIn = new Set(list.map(f => String(f.to || '').toLowerCase()));
  const last = list.find(f => findCity(f.to));
  here = last ? findCity(last.to) : null;
  recentLegs = list.map(f => [findCity(f.from), findCity(f.to)]).filter(([a, b]) => a && b && a !== b).slice(0, 2).reverse();
  // on opening the app: turn to where she is, unless she's already touched the globe or picked a city
  if (here && !hereShown && uiState() === 'plan' && !sel.from && !cam.lastInteract && !cam.auto) faceCity(here);
  if (here) hereShown = true;
  if (activeView === 'fly') renderState();
}
function showNearButton() {
  const show = !!here && uiState() === 'plan';
  $('btn-near').hidden = !show;
  if (show) $('near-btn-city').textContent = `you’re in ${here.n}`;
}
let nearOpenGroups = new Set(), nearAll = new Set();
function openNear(from) {
  nearFrom = from || here;
  if (!nearFrom) return;
  closeAC(); closeModuleMenu();
  nearOpen = true; nearHover = null;
  nearOpenGroups = new Set(); nearAll = new Set();
  // the shortest group starts open; if it has only one or two places, the next one too
  const groups = suggestFrom(nearFrom, chosenSpeed, landedIn), first = groups.findIndex(g => g.items.length);
  nearOpenGroups.add(first);
  if (groups[first].items.length < 3) { const next = groups.findIndex((g, i) => i > first && g.items.length); if (next > 0) nearOpenGroups.add(next); }
  sel.from = nearFrom; sel.to = null; inpTo.value = '';
  renderState();
  document.querySelector('.panel-body').scrollTop = 0;
  cam.auto = viewCentredOn(ll2xyz(nearFrom.lat, nearFrom.lng), 2.2);   // close enough to see the short hops
  setOffFrame(false);
}
function closeNear() {
  nearOpen = false; nearHover = null; hoverCity = null;
  renderState();
}
function pickNear(c) {
  const from = nearFrom;
  sel.from = from; sel.to = c;
  nearOpen = false; nearHover = null; hoverCity = null;
  renderState();
  frameRoute(from, c);
}
function renderNear() {
  $('near-title').textContent = nearFrom.n;
  const looking = here && nearFrom !== here;   // browsing from somewhere she isn't
  $('near-note').hidden = !looking;
  if (looking) $('near-note').textContent = `just looking: you’re in ${here.n}`;
  const groups = suggestFrom(nearFrom, chosenSpeed, landedIn);
  const out = [];
  groups.forEach((g, i) => {
    if (!g.items.length) return;
    const open = nearOpenGroups.has(i);
    const box = el('section', 'near-group');
    const head = el('button', 'near-group-head');
    head.type = 'button'; head.setAttribute('aria-expanded', String(open));
    const chev = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    chev.append(svgEl('path', { d: 'm9 6 6 6-6 6' }));
    head.append(el('span', 'near-group-label', g.label),
                el('span', 'near-group-count', `${g.items.length} place${g.items.length === 1 ? '' : 's'}`), chev);
    head.addEventListener('click', () => { open ? nearOpenGroups.delete(i) : nearOpenGroups.add(i); renderNear(); });
    box.append(head);
    if (open) {
      const list = el('div', 'near-list');
      const rows = nearAll.has(i) ? g.items : g.items.slice(0, NEAR_ROWS);
      for (const it of rows) {
        const row = el('button', 'near-row'); row.type = 'button';
        const name = el('span', 'near-city');
        name.append(el('b', null, it.c.n), el('span', 'near-country', it.c.c));
        if (it.isNew) name.append(el('span', 'near-new', 'new'));
        const meta = el('span', 'near-meta');
        meta.append(el('b', null, durWords(it.ms)), el('span', null, `${fmtNum(it.km)} km`));
        row.append(name, meta);
        row.addEventListener('click', () => pickNear(it.c));
        const on = () => { nearHover = it.c; hoverCity = it.c; };
        const off = () => { if (nearHover === it.c) { nearHover = null; hoverCity = null; } };
        row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); });
        row.addEventListener('pointerleave', off);
        row.addEventListener('focus', on); row.addEventListener('blur', off);
        list.append(row);
      }
      if (rows.length < g.items.length) {
        const more = el('button', 'near-more', `show all ${g.items.length}`); more.type = 'button';
        more.addEventListener('click', () => { nearAll.add(i); renderNear(); });
        list.append(more);
      }
      box.append(list);
    }
    out.push(box);
  });
  $('near-groups').replaceChildren(...out);
}
$('btn-near').addEventListener('click', () => openNear(here));
// "what's near sydney?": she's picked a start that isn't where she is, and no destination yet
function showNearLink() {
  const c = sel.from, show = uiState() === 'plan' && !!c && c !== here && !sel.to;
  $('btn-near-any').hidden = !show;
  if (show) $('btn-near-any').textContent = `what’s near ${c.n}? ›`;
}
$('btn-near-any').addEventListener('click', () => openNear(sel.from));
// The gold glow of her last two flights, only while "see flights from here" is open from
// where she is: which way she's been heading. The newest is the brighter one.
function youHereNow() {
  return here && activeView === 'fly' && uiState() === 'plan' && (!sel.from || sel.from === here) ? here : null;
}
function legsShown() { return !!here && nearOpen && nearFrom === here && activeView === 'fly' && uiState() === 'plan'; }
function drawRecentLegs() {
  if (!legsShown()) return;
  ctx.lineCap = 'round';
  recentLegs.forEach(([a, b], i) => {
    const k = i === recentLegs.length - 1 ? 1 : 0.55;
    const A = ll2xyz(a.lat, a.lng), B = ll2xyz(b.lat, b.lng);
    const pts = Array.from({ length: 97 }, (_, j) => slerp(A, B, j / 96));
    strokePath(pts); ctx.strokeStyle = `rgba(255,189,90,${(0.16 * k).toFixed(3)})`; ctx.lineWidth = 14; ctx.stroke();
    strokePath(pts); ctx.strokeStyle = `rgba(255,189,90,${(0.22 * k).toFixed(3)})`; ctx.lineWidth = 6; ctx.stroke();
    strokePath(pts); ctx.strokeStyle = `rgba(255,210,140,${(0.85 * k).toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke();
  });
}
$('btn-near-close').addEventListener('click', closeNear);

// ── Fun facts ──
// Every city has a fact (CITY_FACTS). With the "fun facts" toggle on (remembered per
// device), hovering a city (mouse) or tapping one (touch) shows its fact in a bubble that
// follows the city as the globe turns; a tap still picks the city as usual. A pass tapped in
// the passes tab shows its destination's fact the same way, toggle or not. The landed card,
// the map's city details and the stats tab show facts too.
const FACTS_KEY = 'factsOn';
let factsOn = false;
try { factsOn = localStorage.getItem(FACTS_KEY) === '1'; } catch(e) {}
let factTap = null;              // the city last tapped on a touch screen (no hover there)
let factShown = null, factW = 0, factH = 0;
const factEl = $('fact-bubble'), btnFacts = $('btn-facts');
function showFactsToggle() {
  btnFacts.setAttribute('aria-pressed', String(factsOn));
  btnFacts.hidden = activeView === 'map';   // the map tab shows facts in its own city details
}
btnFacts.addEventListener('click', () => {
  factsOn = !factsOn; factTap = null;
  try { localStorage.setItem(FACTS_KEY, factsOn ? '1' : '0'); } catch(e) {}
  showFactsToggle();
});
function factCity() {
  if (activeView === 'map') return null;
  if (factsOn && (hoverCity || factTap)) return hoverCity || factTap;
  if (activeView === 'passes' && viewRoute) return viewRoute.to;
  return null;
}
// Every frame: keep the bubble beside its city, clear of the panel and the screen edges.
function placeFact() {
  const c = factCity(), p = c && c.fact ? projectLL(c.lat, c.lng) : null;
  if (!p || !p.vis) { if (factShown) { factEl.hidden = true; factShown = null; } return; }
  if (factShown !== c) {
    $('fact-city').textContent = c.n; $('fact-text').textContent = c.fact;
    factEl.hidden = false; factShown = c;
    factW = factEl.offsetWidth; factH = factEl.offsetHeight;
  }
  const pr = $('panel').getBoundingClientRect(), docked = panelDocked();
  const minX = docked ? 8 : pr.right + 10, maxY = docked ? pr.top - 8 : H - 8;
  let x = p.sx + 14, y = p.sy - factH - 12;                  // above and to the right of the city
  if (x + factW > W - 8) x = p.sx - 14 - factW;              // no room on the right: flip left
  if (y < 64) y = p.sy + 14;                                 // no room above (the pill): go below
  x = clamp(x, minX, Math.max(minX, W - 8 - factW));
  y = clamp(y, 8, Math.max(8, maxY - factH));
  factEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

$('btn-swap').addEventListener('click', () => {
  [sel.from, sel.to] = [sel.to, sel.from];
  [inpFrom.value, inpTo.value] = [inpTo.value, inpFrom.value];
  updatePlan();
});

// autocomplete
const acEl = $('ac');
let acFor = null, acItems = [], acIndex = -1;
function openAC(inp) {
  const v = inp.value.trim().toLowerCase();
  acItems = v ? CITIES.filter(c => c.n.includes(v) || c.c.includes(v))
                      .sort((a, b) => (b.n.startsWith(v) - a.n.startsWith(v)) || a.n.localeCompare(b.n))
                      .slice(0, 7) : [];
  if (!acItems.length || (acItems.length === 1 && acItems[0].n === v)) { closeAC(); return; }
  acFor = inp; acIndex = -1;
  acEl.replaceChildren(...acItems.map((c, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'option'); li.id = 'ac-' + i;
    li.append(Object.assign(document.createElement('span'), { textContent: c.n }),
              Object.assign(document.createElement('span'), { className: 'country', textContent: c.c }));
    li.addEventListener('pointerdown', e => { e.preventDefault(); pickCity(c); });
    return li;
  }));
  acEl.hidden = false;
  placeAC(inp);
  inp.setAttribute('aria-expanded', 'true');
}
// under the field in the sidebar; above it when the panel is docked at the bottom
function placeAC(inp) {
  const r = inp.getBoundingClientRect();
  acEl.style.left = r.left + 'px';
  acEl.style.width = r.width + 'px';
  if (panelDocked()) { acEl.style.top = 'auto'; acEl.style.bottom = (H - r.top + 8) + 'px'; }
  else { acEl.style.bottom = 'auto'; acEl.style.top = (r.bottom + 6) + 'px'; }
}
function closeAC() {
  acEl.hidden = true; acItems = []; acIndex = -1;
  inpFrom.setAttribute('aria-expanded', 'false'); inpTo.setAttribute('aria-expanded', 'false');
}
function highlightAC(i) {
  acIndex = (i + acItems.length) % acItems.length;
  [...acEl.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === acIndex)));
  acFor.setAttribute('aria-activedescendant', 'ac-' + acIndex);
}
function pickCity(c) {
  const inp = acFor;
  inp.value = c.n;
  sel[inp === inpFrom ? 'from' : 'to'] = c;
  closeAC();
  updatePlan();
  faceChoice(c);
  if (inp === inpFrom && !sel.to) inpTo.focus();
}
[inpFrom, inpTo].forEach(inp => {
  const key = inp === inpFrom ? 'from' : 'to';
  inp.addEventListener('input', () => {
    const before = sel[key];
    sel[key] = findCity(inp.value) || null;
    $('plan-msg').textContent = ''; updatePlan(); openAC(inp);
    if (sel[key] && sel[key] !== before) faceChoice(sel[key]);
  });
  inp.addEventListener('focus', () => { if (inp.value) openAC(inp); });
  inp.addEventListener('blur', () => setTimeout(closeAC, 120));
  inp.addEventListener('keydown', e => {
    if (acEl.hidden || acFor !== inp) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); highlightAC(acIndex + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlightAC(acIndex - 1); }
    else if (e.key === 'Enter' && acIndex >= 0) { e.preventDefault(); pickCity(acItems[acIndex]); }
    else if (e.key === 'Escape') { closeAC(); }
  });
});

// pomodoro settings
const prefs = loadPrefs();
chkPomo.checked = prefs.on;
pomoFocusInp.value = prefs.focus; pomoBreakInp.value = prefs.brk;
$('pomo-lengths').hidden = !prefs.on;
chkPomo.addEventListener('change', () => {
  $('pomo-lengths').hidden = !chkPomo.checked;
  prefs.on = chkPomo.checked; savePrefs(prefs);
});
[[pomoFocusInp, 'focus'], [pomoBreakInp, 'brk']].forEach(([inp, key]) => {
  inp.addEventListener('change', () => {
    const v = validMinutes(inp.value, POMO_LIMITS[key]);
    if (v != null) { prefs[key] = v; savePrefs(prefs); $('plan-msg').textContent = ''; }
  });
});

// fly
cardPlan.addEventListener('submit', e => {
  e.preventDefault();
  closeAC();
  const msg = $('plan-msg');
  const from = sel.from || findCity(inpFrom.value), to = sel.to || findCity(inpTo.value);
  if (!from) { msg.textContent = inpFrom.value ? `we don’t fly from “${inpFrom.value.trim()}” yet. pick a city from the list.` : 'choose where you’re leaving from.'; return; }
  if (!to)   { msg.textContent = inpTo.value ? `we don’t fly to “${inpTo.value.trim()}” yet. pick a city from the list.` : 'choose where you’re flying to.'; return; }
  if (from === to) { msg.textContent = 'pick two different cities.'; return; }
  let mins = null;
  if (chkPomo.checked) {
    const focus = validMinutes(pomoFocusInp.value, POMO_LIMITS.focus);
    const brk = validMinutes(pomoBreakInp.value, POMO_LIMITS.brk);
    if (focus == null) { msg.textContent = 'focus time needs to be 1 to 180 minutes.'; pomoFocusInp.focus(); return; }
    if (brk == null) { msg.textContent = 'break time needs to be 1 to 60 minutes.'; pomoBreakInp.focus(); return; }
    mins = { focus, brk };
    Object.assign(prefs, mins); savePrefs(prefs);
  }
  sel.from = from; sel.to = to;
  if (!sel.module && !e.skipModuleCheck) { askNoModule(); return; }
  startFlight(from, to, mins);
});
function submitPlan(skipModuleCheck) {   // press fly from code (after the warning or the picker)
  const ev = new Event('submit', { cancelable: true });
  ev.skipModuleCheck = skipModuleCheck;
  cardPlan.dispatchEvent(ev);
}

// stop: two taps, so a stray click doesn't throw away a session
const btnStop = $('btn-stop');
let stopArmTimer = null;
function resetStopButton() { clearTimeout(stopArmTimer); btnStop.classList.remove('armed', 'long'); btnStop.textContent = 'stop'; }
btnStop.addEventListener('click', () => {
  if (btnStop.classList.contains('armed')) { resetStopButton(); stopFlight(); return; }
  btnStop.classList.add('armed'); 
  // a stopped flight isn't saved, but kathiir's minutes still reach kathiir's dash (see reportProgress)
  const kathiir = pilotOf(flight) === 'kathiir';
  btnStop.classList.toggle('long', kathiir);
  btnStop.textContent = kathiir ? 'stop? will still save minutes in dash' : 'stop? it won’t be saved';
  stopArmTimer = setTimeout(resetStopButton, 3500);
});

// ── Modules ───────────────────────────────────────────────
// Each pilot's module list lives here (grouped, like the cities); modules they add go to the
// database ("your modules", kept per pilot). A flight records the module's name; none =
// uncategorised. Edit a list freely: kathiir's dash matches names with its own lookup table.
const DRISH_MODULES = [
  { label: 'year 4, module a', items: ['acute medicine', 'cardiology', 'endocrinology', 'respiratory'] },
  { label: 'year 4, module b', items: ['gastroenterology & hepatology', 'gastrointestinal surgery', 'rheumatology',
                                       'trauma & orthopaedics', 'peri-operative care & anaesthetics', 'vascular surgery'] },
  { label: 'year 4, module c', items: ['ear, nose & throat', 'haematology', 'infectious diseases', 'nephrology', 'neurology'] },
  { label: 'year 5, module a', items: ['child health', 'core general practice', 'child & adolescent mental health'] },
  { label: 'year 5, module b', items: ['breast', 'dermatology', 'obstetrics & gynaecology', 'sexual health & hiv medicine', 'urology'] },
  { label: 'year 5, module c', items: ['cancer medicine', 'care of the older person', 'ophthalmology', 'palliative care', 'psychiatry'] },
  { label: 'year 6', items: ['gp assistantship', 'hospital assistantship'] },
  { label: 'cpp', items: ['uses of medicine', 'ethics and law'] },
  { label: 'exam prep', items: ['akt', 'osce'] },
];
// kathiir: cfa level 1 (2027 syllabus) and practice labels
const KATHIIR_MODULES = [
  { label: 'cfa level 1', items: ['quantitative methods', 'economics', 'corporate finance', 'financial statement analysis',
                                  'equities', 'fixed income', 'derivatives', 'alternatives', 'portfolio management', 'ethics'] },
  { label: 'practice', items: ['mixed questions', 'mock exam'] },
];
const MODULE_GROUPS = pilot() === 'kathiir' ? KATHIIR_MODULES : DRISH_MODULES;   // this device's pilot's
const BUILT_IN_MODULES = new Set(MODULE_GROUPS.flatMap(g => g.items));
let customModules = [];
const moduleMenu = $('module-menu'), moduleList = $('module-list'), moduleSearch = $('module-search');
const btnModule = $('btn-module');
let flyAfterPick = false;   // the picker was opened from the "no module" warning: picking takes off

async function loadCustomModules() {
  try {
    const DB = await dbReady;
    customModules = (await DB.loadModules())
      .map(m => typeof m === 'string' ? { name: m, pilot: null } : m)
      .filter(m => isMine(m) && !BUILT_IN_MODULES.has(m.name))
      .map(m => m.name);
    if (!moduleMenu.hidden) renderModuleList();
  } catch (e) { console.error(e); }
}
function showModule() {
  const v = $('module-value');
  v.textContent = sel.module || 'choose a module';
  v.classList.toggle('empty', !sel.module);
}
function renderModuleList() {
  const q = moduleSearch.value.trim().toLowerCase();
  const groups = [...MODULE_GROUPS, { label: 'your modules', items: customModules }]
    .map(g => ({ label: g.label, items: g.items.filter(n => !q || n.includes(q) || g.label.includes(q)) }))
    .filter(g => g.items.length);
  const item = (name, label, cls) => {
    const b = el('button', 'module-item' + (cls ? ' ' + cls : ''), label);
    b.type = 'button'; b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', String(sel.module === name));
    b.addEventListener('click', () => chooseModule(name));
    return b;
  };
  const out = [];
  if (!q) out.push(item(null, 'no module (uncategorised)', 'none'));
  for (const g of groups) { out.push(el('div', 'module-group', g.label)); g.items.forEach(n => out.push(item(n, n))); }
  if (!groups.length) out.push(el('p', 'module-empty', `no module matches “${q}”. add it below.`));
  moduleList.replaceChildren(...out);
}
// below the sidebar if there's room; beside it if not; above the panel when it's docked at the bottom
function placeModuleMenu() {
  const pr = panelEl.getBoundingClientRect(), m = moduleMenu.style;
  m.left = m.right = m.top = m.bottom = m.width = m.maxHeight = '';
  if (!panelDocked()) {
    const below = H - pr.bottom - 26;
    if (below >= 260) { m.left = pr.left + 'px'; m.top = (pr.bottom + 10) + 'px'; m.width = pr.width + 'px'; m.maxHeight = below + 'px'; }
    else { m.left = (pr.right + 10) + 'px'; m.top = pr.top + 'px'; m.width = pr.width + 'px'; m.maxHeight = (H - pr.top - 16) + 'px'; }
  } else {
    m.left = pr.left + 'px'; m.width = pr.width + 'px';
    m.bottom = (H - pr.top + 8) + 'px'; m.maxHeight = Math.max(200, pr.top - 70) + 'px';
  }
}
function openModuleMenu(thenFly) {
  flyAfterPick = !!thenFly;
  closeAC();
  moduleSearch.value = ''; $('module-new').value = ''; $('module-msg').textContent = '';
  renderModuleList();
  moduleMenu.hidden = false;
  btnModule.setAttribute('aria-expanded', 'true');
  placeModuleMenu();
  const chosen = moduleList.querySelector('[aria-selected="true"]');
  if (chosen) chosen.scrollIntoView({ block: 'center' });
  if (window.matchMedia('(hover: hover)').matches) moduleSearch.focus();   // no surprise keyboard on touch screens
  loadCustomModules();
}
function closeModuleMenu() {
  moduleMenu.hidden = true; flyAfterPick = false;
  btnModule.setAttribute('aria-expanded', 'false');
}
function chooseModule(name) {
  const fly = flyAfterPick;
  sel.module = name;
  showModule();
  closeModuleMenu();
  btnModule.classList.remove('nudge');
  if (fly && uiState() === 'plan') submitPlan(true);
}
btnModule.addEventListener('click', () => moduleMenu.hidden ? openModuleMenu(false) : closeModuleMenu());
moduleSearch.addEventListener('input', renderModuleList);
moduleSearch.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); const first = moduleList.querySelector('.module-item:not(.none)'); if (first) first.click(); }
});
$('module-add').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = $('module-msg');
  const name = $('module-new').value.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!name) { msg.textContent = 'type a module name first.'; return; }
  if (name.length > 40 || name.includes('/') || name === '.' || name === '..' || /^__.*__$/.test(name)) {
    msg.textContent = 'module names can be up to 40 characters, without a “/”.'; return;
  }
  if (BUILT_IN_MODULES.has(name) || customModules.includes(name)) { chooseModule(name); return; }
  try {
    const DB = await dbReady;
    const n = await DB.addModule(name, pilot() === 'kathiir' ? 'kathiir' : null);
    if (!customModules.includes(n)) customModules.push(n);
    customModules.sort((a, b) => a.localeCompare(b));
    chooseModule(n);
  } catch (err) {
    console.error(err);
    msg.textContent = 'couldn’t add that module. check your connection and try again.';
  }
});
// close when tapping elsewhere, or with escape
document.addEventListener('pointerdown', e => {
  if (!moduleMenu.hidden && !moduleMenu.contains(e.target) && !btnModule.contains(e.target)) closeModuleMenu();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('confirm').hidden) { e.preventDefault(); answerConfirm(false); }
  else if (!$('passport').hidden) { e.preventDefault(); closePassport(); }
  else if (!moduleMenu.hidden) { closeModuleMenu(); btnModule.focus(); }
});
window.addEventListener('resize', () => { if (!moduleMenu.hidden) placeModuleMenu(); });
if (window.ResizeObserver) new ResizeObserver(() => { if (!moduleMenu.hidden) placeModuleMenu(); }).observe(panelEl);

// flying with no module: ask first. yes = fly uncategorised; no = open the picker,
// and picking a module then takes off straight away.
function askNoModule() {
  closeModuleMenu();
  askConfirm('no module selected', 'are you sure you want to fly without one? this flight will count as uncategorised in your stats.',
             'no, pick a module', 'yes, fly anyway', yes => {
    if (yes) submitPlan(true);
    else { btnModule.classList.add('nudge'); openModuleMenu(true); }
  });
}
// The yes/no box, shared by the no-module warning and the long-replay warning.
// Tapping outside it or pressing escape counts as no.
let confirmAnswer = null;
function askConfirm(title, body, noText, yesText, answer) {
  $('confirm-title').textContent = title; $('confirm-body').textContent = body;
  $('confirm-no').textContent = noText; $('confirm-yes').textContent = yesText;
  confirmAnswer = answer;
  $('confirm').hidden = false;
  $('confirm-yes').focus();
}
function answerConfirm(yes) {
  $('confirm').hidden = true;
  const a = confirmAnswer; confirmAnswer = null;
  if (a) a(yes);
}
$('confirm-yes').addEventListener('click', () => answerConfirm(true));
$('confirm-no').addEventListener('click', () => answerConfirm(false));
$('confirm').addEventListener('pointerdown', e => { if (e.target === $('confirm')) answerConfirm(false); });
showModule();

// pause / resume
$('btn-pause').addEventListener('click', () => { flight && flight.paused ? resumeFlight() : pauseFlight(); });

// after landing
$('btn-onward').addEventListener('click', () => { const next = flight.to; stopFlight(); sel.from = next; sel.to = null; inpTo.value = ''; renderState(); faceCity(next); inpTo.focus(); });
$('btn-new').addEventListener('click', () => { stopFlight(); sel.from = sel.to = null; inpFrom.value = inpTo.value = ''; renderState(); });

// tabs
document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => showView(tab.dataset.view)));
function showView(name) {
  const prev = activeView;
  activeView = name;
  document.querySelectorAll('.tab').forEach(t => {
    if (t.dataset.view === name) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  });
  for (const v of ['fly', 'passes', 'map', 'stats']) $('view-' + v).hidden = v !== name;
  document.body.classList.toggle('on-fly', name === 'fly');
  if (name !== 'passes') { viewRoute = null; clearHistFilter(); }
  factTap = null; showFactsToggle();
  updateDock();
  closeAC();
  if (name === 'passes') renderHistory();
  if (name === 'fly') { textCache.clear(); renderState(); tick(); }
  if (name === 'map' && prev !== 'map') { mapState.sel = null; renderMap(true); }
  if (name === 'stats') { if (prev !== 'stats') setStatsWho('you'); renderStats(); }
  if (prev === 'map' && name !== 'map') {   // back from the map: return to the flight (or plan) being shown
    mapState.hover = null; stopReplay();
    const r = currentRoute();
    if (r) frameRoute(r.from, r.to, r.prog);
  }
  setOffFrame(offFrame);   // the recentre button only belongs where there's one route
}

// ── History (stored via db.js) ────────────────────────────
// db.js is a module that loads after this script; wait for it before any database call.
const dbReady = new Promise(res => {
  if (window.DB) res(window.DB);
  else window.addEventListener('db-ready', () => res(window.DB), { once: true });
});
// The device pilot's flights only (see "Pilots"). Every view uses this, never loadFlights.
async function loadMine() {
  const DB = await dbReady;
  return (await DB.loadFlights()).filter(isMine);
}
function ddmmyyyy(d) {
  return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
}

// f = the landed flight, landT = the real time it landed.
// The flight's own id is reused as the document id, so if two open tabs both land the
// same flight, the second save is refused by the rules (no edits) instead of duplicating.
let savesRunning = 0;   // an update reload waits for these (see "Updates")
async function saveToHistory(f, landT) {
  savesRunning++;
  try {
    const DB = await dbReady;
    const all = await DB.loadFlights();
    const h = all.filter(x => pilotOf(x) === f.pilot);   // the badges compare this pilot's flights only
    const rec = {
      id: f.id,
      seq: all.reduce((m,x) => Math.max(m, x.seq), 0) + 1,   // seq counts EVERYONE's flights
      from:f.from.n, to:f.to.n, km:Math.round(f.km),
      dur:formatDur(f.totalMs/3600000),
      realDur: f.sped ? formatDur(f.activeMs/3600000) : null,
      date:ddmmyyyy(new Date(landT)),
      // summable numbers for stats (see REVAMP.md phase 0); realMin leaves out pauses
      flightMin: Math.round(f.totalMs / 60000),
      realMin: Math.round(f.activeMs / 60000),
      startedAt: new Date(f.startT),
      endedAt: new Date(landT),
      module: f.module || null          // no module = uncategorised (the field is simply left out)
    };
    if (f.pilot === 'kathiir') rec.pilot = 'kathiir';   // drish's flights never carry a pilot field
    await DB.addFlight(rec);
    reportProgress(f, 'landed', f.activeMs);
    reportLive(f, 'landed');
    // any badges this landing earned show on the landed card
    try {
      const had = earnedIds(h), now = BADGES.filter(b => earnedIds([...h, rec]).has(b.id) && !had.has(b.id));
      if (now.length) { f.newBadges = now; if (flight === f) renderState(); }
    } catch(e) { console.error(e); }
    if (activeView === 'passes') renderHistory();
    if (activeView === 'map') renderMap(false);
    if (activeView === 'stats') renderStats();
  } catch(e) {
    console.error(e);
    setPill('couldn’t save this flight. check your connection.');
    // refused because another tab already saved this same flight? then it has landed after all
    if (f.pilot === 'kathiir') {
      try {
        const DB = await dbReady;
        if ((await DB.loadFlights()).some(x => x.id === f.id)) reportProgress(f, 'landed', f.activeMs);
      } catch(e2) { console.error(e2); }
    }
  } finally {
    savesRunning--;
  }
}

async function deleteHistory(id) {
  try {
    const DB = await dbReady;
    await DB.deleteFlight(id);
  } catch(e) {
    console.error(e);
    setPill('couldn’t delete that flight. check your connection.');
  }
  await renderHistory();
}

// Anyone with the link can add a flight, so nothing from the database is ever turned
// into HTML: every value goes in as plain text (textContent), and buttons are wired up
// directly instead of pasting ids into code.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
const svgEl = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function anim(node, frames, ms, easing) {
  const a = node.animate(frames, { duration: ms, easing: easing || 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  return a.finished.catch(() => {});
}

// ── Boarding passes ───────────────────────────────────────
// Every flight has a pass, built from its record (nothing extra is stored). Seat and gate
// look random but come from the flight's id, so a pass never changes between visits.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function seatGate(id) {
  const a = hashStr(id), b = hashStr(id + ':gate');
  return { seat: `${1 + a % 38}${'ABCDEF'[(a >>> 8) % 6]}`, gate: `${'ABCDEFG'[b % 7]}${1 + (b >>> 5) % 40}` };
}
function cityCode(name) { const c = findCity(name); return c ? c.a : '???'; }
function asDate(v) { if (!v) return null; const d = typeof v.toDate === 'function' ? v.toDate() : new Date(v); return isNaN(d) ? null : d; }
function parseDDMMYYYY(s) { const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(String(s || '')); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; }
function dateWords(d) { return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
function timeWords(d) { const h = d.getHours(); return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }

// km or miles, her choice (remembered on this device)
const UNIT_KEY = 'distUnit';
let distUnit = 'km';
try { if (localStorage.getItem(UNIT_KEY) === 'mi') distUnit = 'mi'; } catch(e) {}
const fmtDist = km => distUnit === 'mi' ? `${fmtNum(km * 0.621371)} mi` : `${fmtNum(km)} km`;

// What a pass shows, from a saved flight or from the flight in the air.
function passFromRecord(f) {
  const start = asDate(f.startedAt), day = start || parseDDMMYYYY(f.date);
  return { id: String(f.id), from: String(f.from), to: String(f.to), fromCode: cityCode(f.from), toCode: cityCode(f.to),
           date: day ? dateWords(day) : String(f.date), dur: String(f.dur), km: Number(f.km) || 0,
           module: f.module ? String(f.module) : null,
           departs: start, arrives: asDate(f.endedAt), status: 'landed', ...seatGate(f.id) };
}
function passFromFlight(fl) {
  return { id: fl.id, from: fl.from.n, to: fl.to.n, fromCode: fl.from.a, toCode: fl.to.a,
           date: dateWords(new Date(fl.startT)), dur: formatDur(fl.totalMs / 3600000), km: Math.round(fl.km),
           module: fl.module, departs: new Date(fl.startT), arrives: null,
           status: fl.paused ? 'holding' : 'boarding', ...seatGate(fl.id) };
}

function planeIcon() {
  const s = svgEl('svg', { viewBox: '0 0 24 24', class: 'pass-plane', 'aria-hidden': 'true' });
  s.append(svgEl('path', { d: 'M21 15.5v-1.8l-8-5V3.5a1.5 1.5 0 0 0-3 0v5.2l-8 5v1.8l8-2.5v5.4l-2 1.5V21l3.5-1 3.5 1v-1.6l-2-1.5V13z' }));
  return s;
}
function barcode(id) {   // decorative, but always the same for a given flight
  const s = svgEl('svg', { viewBox: '0 0 200 44', preserveAspectRatio: 'none', class: 'pass-barcode', 'aria-hidden': 'true' });
  let x = 0, h = hashStr(id);
  while (x < 200) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const w = 1 + (h % 3), gap = 1 + ((h >>> 4) % 3);
    s.append(svgEl('rect', { x, y: 0, width: w, height: 44 }));
    x += w + gap;
  }
  return s;
}
function setPassStatus(pass, status) {
  const chip = pass.querySelector('.pass-status');
  chip.textContent = status;
  chip.dataset.status = status;
}

// kind: 'live' (the flight in the air, with its stub) or 'list' (the passes tab)
function buildPass(p, kind) {
  const pass = el('article', 'pass ' + kind);
  pass.dataset.id = p.id;
  pass.setAttribute('aria-label', `boarding pass, ${p.from} to ${p.to}, ${p.date}`);
  const main = el('div', 'pass-main');
  const top = el('div', 'pass-top');
  top.append(el('span', 'pass-date pf', p.date), el('span', 'pass-status'));
  const end = (code, city, side) => {
    const e = el('div', 'pass-end ' + side);
    e.append(el('b', 'pass-code pf', code), el('span', 'pass-city pf', city));
    return e;
  };
  const mid = el('div', 'pass-mid');
  const track = el('div', 'pass-track');
  track.append(planeIcon());
  mid.append(track, el('span', 'pass-dur pf', p.dur));
  const route = el('div', 'pass-route');
  route.append(end(p.fromCode, p.from, 'from'), mid, end(p.toCode, p.to, 'to'));
  const fields = el('dl', 'pass-fields');
  const field = (label, value, cls) => {
    const d = el('div', 'pass-field pf' + (cls ? ' ' + cls : ''));
    d.append(el('dt', null, label), el('dd', null, value));
    return d;
  };
  fields.append(field('seat', p.seat, 'mono'), field('gate', p.gate, 'mono'), field('distance', fmtDist(p.km), 'dist'));
  if (p.departs) fields.append(field('departs', timeWords(p.departs)));
  if (p.arrives) fields.append(field('arrives', timeWords(p.arrives)));
  fields.append(field('module', p.module || 'uncategorised', 'wide' + (p.module ? '' : ' muted')));
  main.append(top, route, fields);
  pass.append(main);
  setPassStatus(pass, p.status);
  if (kind === 'live') {
    const perf = el('div', 'pass-perf');
    const stub = el('div', 'pass-stub');
    stub.append(barcode(p.id), el('span', 'pass-stub-code', `${p.fromCode} ${p.toCode} ${p.seat}`));
    pass.append(perf, stub);
  }
  return pass;
}

// ── The pass in the air ──
// Takeoff: the pass slides in below the sidebar, fills itself in, the tear line draws,
// the stub tears off and falls away, and the pass stays docked for the flight.
// Landing: a "landed" stamp, then it flies into the passes tab.
const dock = $('pass-dock');
let livePass = null, passRun = 0;
function placeDock() {
  if (!livePass) return;
  const pr = panelEl.getBoundingClientRect(), s = dock.style;
  s.width = pr.width + 'px'; s.left = pr.left + 'px';
  if (panelDocked()) { s.top = 'auto'; s.bottom = (H - pr.top + 10) + 'px'; }
  else { s.bottom = 'auto'; s.top = (pr.bottom + 12) + 'px'; }
}
function updateDock() {
  // on a phone the pass only shows while it's animating (the flight card has the details)
  dock.hidden = !livePass || activeView !== 'fly' || (panelDocked() && !livePass.classList.contains('animating'));
  placeDock();
}
if (window.ResizeObserver) new ResizeObserver(placeDock).observe(panelEl);
window.addEventListener('resize', updateDock);

function scramble(node) {   // airport codes flick through letters before settling, like a departures board
  const final = node.textContent, L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let n = 0;
  const t = setInterval(() => {
    n++;
    node.textContent = n >= 7 ? final : final.split('').map((c, i) => n > 3 + i ? c : L[(Math.random() * 26) | 0]).join('');
    if (n >= 7) clearInterval(t);
  }, 45);
}
function showStatic(pass) {   // finished state, no animation (refresh mid-flight, reduced motion)
  pass.querySelector('.pass-perf')?.remove();
  pass.querySelector('.pass-stub')?.remove();
  pass.classList.add('torn');
}
async function showLivePass(animate) {
  const run = ++passRun;
  livePass = buildPass(passFromFlight(flight), 'live');
  const pass = livePass;
  dock.replaceChildren(pass);
  const alive = () => run === passRun && livePass === pass;
  if (!animate || reduceMotion.matches) { showStatic(pass); setPassStatus(pass, flight.paused ? 'holding' : 'in flight'); updateDock(); return; }
  pass.classList.add('animating', 'printing');
  updateDock();
  await anim(pass, [{ opacity: 0, transform: 'translateY(16px) scale(.97)' }, { opacity: 1, transform: 'none' }], 420);
  for (const f of pass.querySelectorAll('.pf')) {          // fill in, field by field (.pf = a pass field)
    if (!alive()) return;
    f.classList.add('in');
    if (f.classList.contains('pass-code')) scramble(f);
    await sleep(f.classList.contains('pass-code') ? 260 : 110);
  }
  if (!alive()) return;
  const bars = pass.querySelector('.pass-barcode'), perf = pass.querySelector('.pass-perf'), stub = pass.querySelector('.pass-stub');
  await anim(bars, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 450, 'cubic-bezier(.4,0,.2,1)');
  if (!alive()) return;
  await anim(perf, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 420, 'cubic-bezier(.4,0,.2,1)');
  await sleep(380);
  if (!alive()) return;
  pass.classList.add('torn');                                 // the zigzag edges appear
  perf.remove();
  await anim(stub, [{ transform: 'none', opacity: 1 },
                    { transform: 'translate(10px, 6px) rotate(3deg)', opacity: 1, offset: .25 },
                    { transform: 'translate(46px, 70px) rotate(12deg)', opacity: 0 }], 900, 'cubic-bezier(.4,0,.7,.2)');
  if (!alive()) return;
  stub.remove();
  pass.classList.remove('printing');
  setPassStatus(pass, flight && flight.paused ? 'holding' : 'in flight');
  if (panelDocked()) { await sleep(1200); if (alive()) await anim(pass, [{ opacity: 1 }, { opacity: 0 }], 350); }
  if (alive()) { pass.classList.remove('animating'); pass.getAnimations().forEach(a => a.cancel()); updateDock(); }
}
function updateLivePass(now) {   // the little plane on the pass follows the real one
  if (!livePass || !flight) return;
  livePass.style.setProperty('--p', flightState(now).frac.toFixed(4));
  if (!livePass.classList.contains('printing')) {
    const st = flight.landed ? 'landed' : flight.paused ? 'holding' : 'in flight';
    if (livePass.querySelector('.pass-status').dataset.status !== st) setPassStatus(livePass, st);
  }
}
async function landLivePass() {
  const pass = livePass;
  if (!pass) return;
  const run = ++passRun;
  const alive = () => run === passRun && livePass === pass;
  showStatic(pass); pass.classList.remove('printing');
  pass.getAnimations().forEach(a => a.cancel());
  setPassStatus(pass, 'landed');
  if (activeView !== 'fly' || reduceMotion.matches) { clearLivePass(); return; }
  pass.classList.add('animating'); updateDock();
  const stamp = el('div', 'pass-stamp', 'landed');
  pass.querySelector('.pass-main').append(stamp);
  await anim(stamp, [{ opacity: 0, transform: 'rotate(-12deg) scale(2.6)' }, { opacity: 1, transform: 'rotate(-12deg) scale(1)' }], 300, 'cubic-bezier(.3,1.5,.6,1)');
  anim(pass, [{ transform: 'none' }, { transform: 'translateY(3px)' }, { transform: 'none' }], 220, 'ease-out');
  await sleep(1300);
  if (!alive()) return;
  const tab = document.querySelector('.tab[data-view="passes"]');
  const a = pass.getBoundingClientRect(), b = tab.getBoundingClientRect();
  const dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
  await anim(pass, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: .25 }], 800, 'cubic-bezier(.55,0,.75,.2)');
  if (!alive()) return;
  anim(tab, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 380, 'ease-out');
  clearLivePass();
}
async function dropLivePass() {   // a stopped flight leaves no pass: it just fades away
  const pass = livePass;
  if (!pass) return;
  passRun++;
  await anim(pass, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px)' }], 300);
  if (livePass === pass) clearLivePass();
}
function clearLivePass() {
  passRun++;
  livePass = null;
  dock.replaceChildren();
  updateDock();
}

// A faint dotted world map for the passes, drawn once from the country shapes.
function makePassMap(features) {
  try {
    const W0 = 180, H0 = 90, src = document.createElement('canvas');
    src.width = W0; src.height = H0;
    const g = src.getContext('2d');
    g.fillStyle = '#000';
    for (const f of features) {
      const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      for (const poly of polys) {
        const ring = poly[0];
        if (ring.some(([, lat]) => lat < -60)) continue;                               // leave out antarctica
        if (ring.some(([lng], i) => i && Math.abs(lng - ring[i - 1][0]) > 180)) continue; // and shapes split by the date line
        g.beginPath();
        ring.forEach(([lng, lat], i) => { const x = (lng + 180) / 360 * W0, y = (90 - lat) / 180 * H0; i ? g.lineTo(x, y) : g.moveTo(x, y); });
        g.fill();
      }
    }
    const px = g.getImageData(0, 0, W0, H0).data, step = 2, out = document.createElement('canvas');
    out.width = W0 * 4; out.height = (H0 - 30) * 4;            // crop the far south
    const o = out.getContext('2d');
    o.fillStyle = '#15233f';
    for (let y = 0; y < H0 - 30; y += step) for (let x = 0; x < W0; x += step) {
      if (px[(y * W0 + x) * 4 + 3] > 80) { o.beginPath(); o.arc(x * 4 + 2, y * 4 + 2, 1.6, 0, Math.PI * 2); o.fill(); }
    }
    document.documentElement.style.setProperty('--pass-map', `url("${out.toDataURL('image/png')}")`);
  } catch(e) { console.error('pass map', e); }
}

// ── Passes tab ──
// Every landed flight as a boarding pass, newest first, with the total distance (km or
// miles). Tapping a pass shows its route on the globe; deleting needs two taps.
let viewRoute = null;   // { from, to, id } the route of the pass she tapped
let lastHistory = [];
// Filters: year (of the date printed on the pass) and module. The count
// and the total follow them. Leaving the tab clears them, so it always opens on every pass.
const histFilter = { year: 'all', module: 'all' };
const histSelects = { year: $('hist-year'), module: $('hist-module') };
const histFiltered = () => Object.values(histFilter).some(v => v !== 'all');
function clearHistFilter() { for (const k in histFilter) histFilter[k] = 'all'; }
function histKeys(f) {   // what each filter compares, for one flight
  const d = asDate(f.startedAt) || parseDDMMYYYY(f.date);
  return { year: d ? String(d.getFullYear()) : null, module: f.module ? String(f.module) : UNCAT };
}
function histShown() {
  return lastHistory.filter(f => { const k = histKeys(f); return Object.keys(histFilter).every(x => histFilter[x] === 'all' || histFilter[x] === k[x]); });
}
// fills a dropdown and returns the choice, back to 'all' if it's no longer there
function fillSelect(select, opts, value) {
  if (!opts.some(o => o[0] === value)) value = 'all';
  select.replaceChildren(...opts.map(([v, t]) => { const o = el('option', null, t); o.value = v; return o; }));
  select.value = value;
  return value;
}
function moduleOptions(list) {
  const names = [...new Set(list.filter(f => f.module).map(f => String(f.module)))].sort((a, b) => a.localeCompare(b));
  return [['all', 'all modules'], ...names.map(n => [n, n]), ...(list.some(f => !f.module) ? [[UNCAT, 'uncategorised']] : [])];
}
function renderHistFilters() {
  const years = [...new Set(lastHistory.map(f => histKeys(f).year).filter(Boolean))].sort().reverse();
  const opts = { year: [['all', 'all time'], ...years.map(y => [y, y])], module: moduleOptions(lastHistory) };
  for (const k in histSelects) {
    histFilter[k] = fillSelect(histSelects[k], opts[k], histFilter[k]);
    histSelects[k].classList.toggle('on', histFilter[k] !== 'all');
  }
  $('hist-filters').hidden = !lastHistory.length;
}
async function renderHistory() {
  let h;
  try {
    h = await loadMine();
  } catch(e) {
    console.error(e);
    $('hist-list').replaceChildren(el('p', 'hist-empty', 'couldn’t load your flights. check your connection and open this tab again.'));
    return;
  }
  lastHistory = h;
  setHereFrom(h);   // a deleted newest flight moves where she is
  renderPasses();
}
function renderHistTotal(shown) { $('hist-total').textContent = fmtDist(shown.reduce((s, f) => s + (Number(f.km) || 0), 0)); }
// draws the passes from what's already loaded
function renderPasses() {
  renderHistFilters();
  showPassportButton();
  const list = $('hist-list'), all = lastHistory.length, h = histShown(), filtered = histFiltered();
  if (viewRoute && !h.some(f => String(f.id) === viewRoute.id)) viewRoute = null;   // its pass is filtered out
  $('hist-count').textContent = all ? `${filtered ? `${h.length} of ` : ''}${all} flight${all === 1 ? '' : 's'}` : '';
  $('hist-clear').hidden = !filtered;
  renderHistTotal(h);
  $('hist-totals').hidden = !h.length;
  document.querySelectorAll('[data-unit]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.unit === distUnit)));
  if (!h.length) {
    list.replaceChildren(el('p', 'hist-empty', all ? 'no passes match these filters.' : 'no flights yet. your first landing will appear here.'));
    return;
  }
  list.replaceChildren(...h.map(f => {
    const pass = buildPass(passFromRecord(f), 'list');
    pass.tabIndex = 0; pass.setAttribute('role', 'button');
    pass.classList.toggle('selected', !!viewRoute && viewRoute.id === String(f.id));
    const show = () => showPassRoute(f, pass);
    pass.addEventListener('click', show);
    pass.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
    const del = el('button', 'hist-del', '✕');
    del.type = 'button'; del.setAttribute('aria-label', `delete ${f.from} to ${f.to}`);
    let armT = null;
    del.addEventListener('click', e => {
      e.stopPropagation();
      if (del.classList.contains('armed')) {
        clearTimeout(armT); del.disabled = true;
        if (viewRoute && viewRoute.id === String(f.id)) viewRoute = null;
        deleteHistory(f.id); return;
      }
      del.classList.add('armed'); del.textContent = 'delete?';
      armT = setTimeout(() => { del.classList.remove('armed'); del.textContent = '✕'; }, 3500);
    });
    pass.querySelector('.pass-top').append(del);
    return pass;
  }));
}
function showPassRoute(f, pass) {
  const from = findCity(f.from), to = findCity(f.to);
  if (!from || !to || from === to) return;
  if (viewRoute && viewRoute.id === String(f.id)) { viewRoute = null; pass.classList.remove('selected'); return; }
  viewRoute = { from, to, id: String(f.id) };
  document.querySelectorAll('#hist-list .pass.selected').forEach(p => p.classList.remove('selected'));
  pass.classList.add('selected');
  frameRoute(from, to, 0.5);
}
document.querySelectorAll('[data-unit]').forEach(b => b.addEventListener('click', () => {
  distUnit = b.dataset.unit;
  try { localStorage.setItem(UNIT_KEY, distUnit); } catch(e) {}
  if (lastHistory.length) {   // re-render from what's already loaded
    renderHistTotal(histShown());
    document.querySelectorAll('#hist-list .pass').forEach(p => {
      const f = lastHistory.find(x => String(x.id) === p.dataset.id);
      if (f) p.querySelector('.pass-field.dist dd').textContent = fmtDist(Number(f.km) || 0);
    });
  }
  document.querySelectorAll('[data-unit]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.unit === distUnit)));
}));

for (const k in histSelects) histSelects[k].addEventListener('change', () => { histFilter[k] = histSelects[k].value; renderPasses(); });
$('hist-clear').addEventListener('click', () => { clearHistFilter(); renderPasses(); histSelects.year.focus({ preventScroll: true }); });

// ── Passport ──────────────────────────────────────────────
// A booklet that opens from the passes tab: cover, pilot page, a stamp for every city landed
// in, then every boarding pass by month, oldest first. Built from the saved flights each time
// it opens, so nothing extra is stored and new landings simply add to it.
// The page turn is the page-flip library (vendor/), fetched the first time it's needed.
// Sizes are in em (1em = 1/40 of a page's width), so a page looks the same at any size.
const PASSPORTS = {   // each pilot's own details; the cover colours are in styles.css
  drish: { home: ['mumbai, india', 'BOM'], height: '4 ft 8', opening: 'this passport belongs to a pilot who gets there one study session at a time.', closing: 'see you at the next gate.' },
  kathiir: {},
};
const passportEl = $('passport'), passportStage = $('passport-stage');
let passportBook = null;   // { flip, box, pages, single, page } while it's open
let flipLib = null;
function loadFlipLib() {
  return flipLib || (flipLib = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/page-flip-2.0.7.js';
    s.onload = () => res(window.St.PageFlip);
    s.onerror = () => { flipLib = null; s.remove(); rej(new Error('page-flip didn’t load')); };   // so the next tap tries again
    document.head.append(s);
  }));
}
// the first landing in each city, oldest first
function passportStamps(flights) {
  const seen = new Map();
  for (const f of flights) { const c = findCity(f.to); if (c && !seen.has(c.n)) seen.set(c.n, { c, date: parseDDMMYYYY(f.date) }); }
  return [...seen.values()];
}
const passportFlights = () => [...lastHistory].sort((a, b) => (Number(a.seq) || 0) - (Number(b.seq) || 0));
function showPassportButton() {
  const n = passportStamps(lastHistory).length;
  $('btn-passport').hidden = false;
  $('btn-passport').dataset.pilot = pilot();
  $('passport-sub').textContent = n ? `${n} stamp${n === 1 ? '' : 's'}` : 'no stamps yet';
  loadFlipLib().catch(() => {});   // ready before it's tapped
}

const STAMP_SPOTS = [[3, 5], [21, 8], [4, 22], [21, 24], [12, 38]];   // where the stamps on a page go, in em
const STAMP_SHAPES = ['circle', 'box', 'oval', 'leaf'];
function buildStamp({ c, date }, i) {
  const h = hashStr(c.n), [x, y] = STAMP_SPOTS[i % STAMP_SPOTS.length];   // shape, ink and tilt never change for a city
  const s = el('div', `pp-stamp ${STAMP_SHAPES[h % 4]} ink${(h >>> 4) % 5}`);
  s.style.left = x + (h >>> 8) % 3 - 1 + 'em'; s.style.top = y + (h >>> 11) % 3 - 1 + 'em';
  s.style.transform = `rotate(${(h >>> 14) % 25 - 12}deg)`;
  const city = el('span', 'pp-stamp-city', c.n);
  if (c.n.length > 10) city.classList.add('long');
  s.append(city, el('b', null, c.a), el('span', null, date ? `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}` : ''));
  return s;
}
function buildPassportPass(f) {   // a small boarding pass, like the ones in the passes tab
  const p = passFromRecord(f), row = (cls, ...kids) => { const r = el('div', cls); r.append(...kids); return r; };
  const field = (label, value) => row('pp-field', el('span', null, label), el('b', null, value));
  const line = el('i'); line.append(planeIcon());
  return row('pp-pass',
    row('pp-pass-top', el('span', null, p.date), el('em', null, 'landed')),
    row('pp-pass-route', el('b', null, p.fromCode), line, el('b', null, p.toCode)),
    row('pp-pass-cities', el('span', null, p.from), el('span', null, p.dur), el('span', null, p.to)),
    row('pp-pass-fields', field('seat', p.seat), field('gate', p.gate), field('module', p.module || 'uncategorised')));
}
function buildPassportPages(single) {
  const flights = passportFlights(), stamps = passportStamps(flights), who = pilot(), me = PASSPORTS[who], pages = [];
  const page = (cls, ...kids) => {
    const n = pages.length, e = el('div', `pp-page ${n % 2 ? 'left' : 'right'}${single ? ' single' : ''} ${cls || ''}`);
    e.append(...kids);
    if (!cls) e.append(el('span', 'pp-no', n - 1));
    pages.push(e);
  };
  const heading = (title, sub) => { const h = el('div', 'pp-head'); h.append(el('h3', null, title), el('p', null, sub)); return h; };
  // the cover
  const crest = svgEl('svg', { viewBox: '0 0 100 100', class: 'pp-crest', 'aria-hidden': 'true' });
  crest.append(svgEl('circle', { cx: 50, cy: 50, r: 38 }), svgEl('ellipse', { cx: 50, cy: 50, rx: 17, ry: 38 }), svgEl('path', { d: 'M12 50h76M18 30h64M18 70h64' }),
    svgEl('circle', { cx: 50, cy: 50, r: 46, 'stroke-dasharray': '1.5 3' }),
    svgEl('path', { class: 'solid', transform: 'translate(50 50) rotate(45) scale(2.3) translate(-11.5 -12)', d: 'M21 15.5v-1.8l-8-5V3.5a1.5 1.5 0 0 0-3 0v5.2l-8 5v1.8l8-2.5v5.4l-2 1.5V21l3.5-1 3.5 1v-1.6l-2-1.5V13z' }));
  page('hard', el('b', 'pp-title', 'study flight'), crest, el('span', 'pp-word', 'passport'));
  page('end', el('p', null, me.opening || ''));
  // the pilot page
  const first = flights.map(f => parseDDMMYYYY(f.date)).find(Boolean);
  const facts = [['name', who === 'kathiir' ? 'kathiir' : 'drish'], me.home && ['home airport', me.home.join(', ')], me.height && ['height', me.height],
                 ['flying since', first ? `${MONTHS[first.getMonth()]} ${first.getFullYear()}` : 'not yet']].filter(Boolean);
  const dl = list => { const d = el('dl'); for (const [k, v] of list) { const r = el('div'); r.append(el('dt', null, k), el('dd', null, v)); d.append(r); } return d; };
  const photo = el('div', 'pp-photo'); photo.append(planeIcon()); photo.style.setProperty('--plane', PLANE_COLOURS[who]);
  const id = el('div', 'pp-id'); id.append(photo, dl(facts));
  const totals = dl([['landings', fmtNum(flights.length)], ['cities', fmtNum(stamps.length)]]); totals.className = 'pp-totals';
  const code = s => el('div', null, s.toUpperCase().padEnd(30, '<'));
  const mrz = el('div', 'pp-mrz'); mrz.setAttribute('aria-hidden', 'true');
  mrz.append(code(`p<sky<${who === 'kathiir' ? 'kathiir' : 'drish'}`), code(`${me.home ? me.home[1] : ''}${first ? first.getFullYear() : ''}<<study<<flight`));
  page('', heading('pilot', 'study flight passport'), id, totals, mrz);
  // stamps, five to a page
  for (let i = 0; i < stamps.length; i += STAMP_SPOTS.length) page('', ...stamps.slice(i, i + STAMP_SPOTS.length).map(buildStamp));
  // boarding passes by month, two to a page
  const months = new Map();
  for (const f of flights) {
    const d = asDate(f.startedAt) || parseDDMMYYYY(f.date), k = d ? `${MONTHS[d.getMonth()]} ${d.getFullYear()}` : 'undated';
    months.set(k, [...(months.get(k) || []), f]);
  }
  for (const [name, list] of months) {
    for (let i = 0; i < list.length; i += 2)
      page('', heading(name, i ? 'continued' : `${list.length} flight${list.length === 1 ? '' : 's'}`), ...list.slice(i, i + 2).map(buildPassportPass));
  }
  if (pages.length % 2) page('', heading('next flights', 'room for wherever’s next'));   // the last page must face the back cover
  page('end', el('p', null, me.closing || ''));
  page('hard');
  return pages;
}
// the wavy security-print paper, painted once as a picture (live css gradients made turning slow)
function paintPassportPaper() {
  if (passportEl.style.getPropertyValue('--pattern')) return;
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 840; c.height = 1194;
  const rgb = getComputedStyle(passportEl).getPropertyValue('--line');
  for (const [x, y, gap, a] of [[100, 1313, 13, 0.17], [798, -96, 17.2, 0.15]]) {
    g.strokeStyle = `rgba(${rgb},${a})`; g.lineWidth = 1.4;
    for (let r = gap; r < 1700; r += gap) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  }
  passportEl.style.setProperty('--pattern', `url(${c.toDataURL()})`);
}
function layPassport(PageFlip, at) {   // builds the book at the size that fits, open at page `at`
  if (passportBook) { passportBook.flip.destroy(); passportBook = null; }
  passportStage.replaceChildren();
  const w = passportStage.clientWidth, h = passportStage.clientHeight, single = w < 700;   // a phone shows one page at a time
  const pageH = Math.floor(Math.min(h, 660, (single ? w - 40 : (w - 60) / 2) / 0.704)), pageW = Math.floor(pageH * 0.704);
  const box = el('div', 'pp-book'), inner = el('div'), pages = buildPassportPages(single), bookW = single ? pageW : 2 * pageW;
  box.style.cssText = `width:${bookW}px;height:${pageH}px;font-size:${pageW / 40}px`;
  for (const p of pages) if (p.classList.contains('hard')) p.dataset.density = 'hard';
  inner.append(...pages); box.append(inner); passportStage.append(box);
  const flip = new PageFlip(inner, { width: pageW, height: pageH, size: 'fixed', showCover: true, usePortrait: true, startPage: Math.min(at, pages.length - 1),
    maxShadowOpacity: 0.45, flippingTime: reduceMotion.matches ? 1 : 800, useMouseEvents: false });
  const place = i => {   // closed, the book sits in the middle rather than on one half
    passportBook.page = i;
    if (!single) box.style.transform = `translateX(${i === 0 ? -pageW / 2 : i >= pages.length - 1 ? pageW / 2 : 0}px)`;
    $('passport-prev').disabled = i === 0; $('passport-next').disabled = i >= pages.length - 1;
  };
  passportBook = { flip, box, pages, single, page: at, W: pageW, H: pageH };
  flip.loadFromHTML(pages);
  passportTouch(passportBook);   // after loading: that's when the library makes its flipController
  flip.on('flip', e => place(e.data));
  place(flip.getCurrentPageIndex());
}
// Fingers, Apple Pencil and mouse. The library's own handling ignores quick taps by finger and
// waits a quarter of a second before a page follows one, so this drives it instead: a press picks
// the page up at once, wherever it's grabbed; a flick or a drag past halfway turns it; a tap turns too.
function passportTouch(book) {
  const { flip, box, single, W, H } = book, ctl = flip.flipController;
  const L = single ? -W : 0, R = single ? W : 2 * W;      // where a page's free edge starts and ends
  const at = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  let d = null;
  box.addEventListener('pointerdown', e => {
    if (d || !e.isPrimary || (e.pointerType === 'mouse' && e.button) || besideBook(e)) return;
    const p = at(e);
    d = { id: e.pointerId, x0: p.x, y0: p.y, t0: e.timeStamp, x: p.x, t: e.timeStamp, vx: 0, dir: 0 };
    try { box.setPointerCapture(e.pointerId); } catch(err) {}
  });
  box.addEventListener('pointermove', e => {
    const p = at(e);
    if (!d) { if (e.pointerType === 'mouse') flip.userMove(p, false); return; }   // hovering lifts a corner
    if (e.pointerId !== d.id) return;
    if (e.timeStamp > d.t) { d.vx = d.vx * 0.4 + (p.x - d.x) / (e.timeStamp - d.t) * 0.6; d.x = p.x; d.t = e.timeStamp; }
    if (!d.dir) {
      const dx = p.x - d.x0;
      if (Math.abs(dx) < 6) return;
      const dir = dx < 0 ? 1 : -1;                         // 1 = onwards, -1 = back
      if (dir === 1 ? book.page >= book.pages.length - 1 : book.page === 0) return;
      if (!single && (dir === 1 ? d.x0 < W : d.x0 > W)) return;   // pulling a page away from the spine
      if (flip.getState() !== 'read') { flip.getRender().finishAnimation(); if (dir === 1 ? book.page >= book.pages.length - 1 : book.page === 0) return; }
      d.dir = dir;
    }
    // the corner starts where it lies and catches the finger up, so a page grabbed in the middle doesn't jump
    const gone = Math.max(0, (d.x0 - p.x) * d.dir), k = single ? 1.8 : 2 * W / Math.max(W, d.dir === 1 ? d.x0 : 2 * W - d.x0);
    const corner = d.y0 >= H / 2 ? H - 1 : 1, y = corner + (p.y - corner) * Math.min(1, gone / (W * 0.6));
    ctl.fold({ x: d.dir === 1 ? Math.max(L + 1, R - 1 - gone * k) : Math.min(R - 1, L + 1 + gone * k), y: clamp(y, 1, H - 1) });
  });
  const up = e => {
    if (!d || e.pointerId !== d.id) return;
    const g = d, stopped = e.type === 'pointercancel'; d = null;
    if (!g.dir) {   // a tap
      if (stopped || e.timeStamp - g.t0 > 600 || Math.abs(at(e).x - g.x0) > 6) return;
      const corner = g.y0 >= H / 2 ? 'bottom' : 'top';
      if (g.x0 > (single ? W * 0.35 : W)) flip.flipNext(corner); else flip.flipPrev(corner);
      return;
    }
    if (!ctl.calc) return;
    const pos = ctl.calc.getPosition(), flick = stopped || e.timeStamp - g.t > 90 ? 0 : -g.vx * g.dir;   // px per ms, + = the way it's turning
    const turn = !stopped && (Math.abs(flick) > 0.35 ? flick > 0 : pos.x <= 0);
    ctl.animateFlippingTo(pos, { x: turn ? -W : W, y: ctl.calc.getCorner() === 'bottom' ? H : 0 }, turn);
  };
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);
  box.addEventListener('pointerleave', e => { if (!d && e.pointerType === 'mouse') flip.userMove({ x: -9999, y: -9999 }, false); });
}
async function openPassport() {
  let PageFlip;
  try { PageFlip = await loadFlipLib(); }
  catch(e) { console.error(e); setPill('couldn’t open the passport. check your connection.'); return; }
  if (!passportEl.hidden || activeView !== 'passes') return;
  passportEl.dataset.pilot = pilot();
  passportEl.hidden = false; panelEl.inert = true;
  paintPassportPaper();
  layPassport(PageFlip, 0);
  $('passport-close').focus({ preventScroll: true });
}
function closePassport() {
  if (passportEl.hidden) return;
  passportBook.flip.destroy(); passportBook = null;
  passportStage.replaceChildren();
  passportEl.hidden = true; panelEl.inert = false;
  $('btn-passport').focus({ preventScroll: true });
}
$('btn-passport').addEventListener('click', openPassport);
$('passport-close').addEventListener('click', closePassport);
$('passport-prev').addEventListener('click', () => passportBook.flip.flipPrev());
$('passport-next').addEventListener('click', () => passportBook.flip.flipNext());
// Tapping beside the book closes it. Goes by the book's outline, not by what was hit: the library lays
// shadows over the pages, and closed, half of its box is empty. Judged by where the press began, so
// dragging a page past the edge never closes it.
function besideBook(e) {
  if (!passportBook || e.target.closest('button, .passport-nav')) return false;
  const { box, single, page, pages } = passportBook, r = box.getBoundingClientRect(), mid = (r.left + r.right) / 2;
  const left = !single && page === 0 ? mid : r.left, right = !single && page >= pages.length - 1 ? mid : r.right;
  return e.clientX < left - 8 || e.clientX > right + 8 || e.clientY < r.top - 8 || e.clientY > r.bottom + 8;
}
let pressedBeside = false;
passportEl.addEventListener('pointerdown', e => { pressedBeside = besideBook(e); });
passportEl.addEventListener('click', e => { if (pressedBeside && besideBook(e)) closePassport(); });
document.addEventListener('keydown', e => {
  if (passportEl.hidden || !passportBook) return;
  if (e.key === 'ArrowRight') passportBook.flip.flipNext();
  if (e.key === 'ArrowLeft') passportBook.flip.flipPrev();
});
let passportSizeT = null;
window.addEventListener('resize', () => {
  clearTimeout(passportSizeT);
  passportSizeT = setTimeout(() => { if (passportBook) layPassport(window.St.PageFlip, passportBook.page); }, 200);
});

// ── Flight map tab ────────────────────────────────────────
// Every landed flight as an arc, coloured by the continent it landed in. Flights on the
// same route (same from → to) share one arc that gets thicker and brighter the more it's
// been flown. Cities she's landed in get a dot that grows with each landing; places she
// has only flown from get a small ring. "Been to" always means landed in.
// Filters: destination continent, module, and dates (every flight has a date, even the
// oldest ones). Tapping a route or a city shows its details in the sidebar.
const DAY_MS = 86400000;
const dayNum = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
const dayDate = n => { const d = new Date(n * DAY_MS); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
function shortDate(d) {
  const y = d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : '';
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${y}`;
}
// minutes she actually studied on a flight (real time, pauses left out)
function studiedMin(f) { return Math.max(0, Number(f.realMin) || 0); }
function minWords(min) { return min < 1 ? '0 min' : durWords(min * 60000); }
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
}

const UNCAT = '\u0000uncategorised';   // the module filter's "uncategorised" value (can't clash with a name)
const mapState = {
  all: [],              // every flight that can be drawn: { from, to, day, mins, module }
  cont: 'all', module: 'all',
  min: 0, max: 0, d0: 0, d1: 0, loaded: false,
  routes: [], cities: new Map(),
  sel: null,            // { kind: 'route' | 'city', key } what she tapped
  hover: null,
};
const mapEls = {
  summary: $('map-summary'), conts: $('map-conts'), module: $('map-module'),
  d0: $('map-d0'), d1: $('map-d1'), fill: $('map-range-fill'), dates: $('map-dates'),
  custom: $('map-custom'), from: $('map-from'), to: $('map-to'),
  presets: [...document.querySelectorAll('[data-preset]')], detail: $('map-detail'), hint: $('map-hint'),
};

async function renderMap(face) {
  let h;
  try {
    h = await loadMine();
  } catch(e) {
    console.error(e);
    mapEls.summary.textContent = 'couldn’t load your flights. check your connection and open this tab again.';
    return;
  }
  const today = dayNum(new Date());
  mapState.all = [];
  for (const f of h) {
    const from = findCity(f.from), to = findCity(f.to), d = parseDDMMYYYY(f.date);
    if (!from || !to || from === to || !d) continue;    // only real routes can be drawn
    mapState.all.push({ seq: Number(f.seq) || 0, from, to, day: dayNum(d), mins: studiedMin(f), km: Number(f.km) || routeKm(from, to),
                        module: typeof f.module === 'string' ? f.module : null });
  }
  // the date range runs from her first flight to today; keep her choice if she'd set one
  const first = mapState.all.reduce((m, f) => Math.min(m, f.day), today);
  const wasAll = !mapState.loaded || (mapState.d0 === mapState.min && mapState.d1 === mapState.max);
  const wasToToday = mapState.d1 === mapState.max;
  mapState.min = Math.min(first, today - 1); mapState.max = today;
  if (wasAll) { mapState.d0 = mapState.min; mapState.d1 = mapState.max; }
  else {
    mapState.d0 = clamp(mapState.d0, mapState.min, mapState.max);
    mapState.d1 = wasToToday ? mapState.max : clamp(mapState.d1, mapState.d0, mapState.max);
  }
  mapState.loaded = true;
  buildModuleOptions();
  applyMapFilters();
  if (face) faceMap();
}

function buildModuleOptions() {
  mapState.module = fillSelect(mapEls.module, moduleOptions(mapState.all), mapState.module);
}

// which flights pass the module and date filters (and the continent one, unless told not to)
function mapMatches(f, withCont) {
  if (f.day < mapState.d0 || f.day > mapState.d1) return false;
  if (mapState.module === UNCAT) { if (f.module) return false; }
  else if (mapState.module !== 'all' && f.module !== mapState.module) return false;
  return !withCont || mapState.cont === 'all' || f.to.ct.id === mapState.cont;
}

function summaryText(list) {
  const km = list.reduce((s, f) => s + f.km, 0), countries = new Set(list.map(f => f.to.c)).size;
  return `${list.length} flight${list.length === 1 ? '' : 's'} · ${fmtDist(km)} · ${countries} countr${countries === 1 ? 'y' : 'ies'}`;
}
// one arc per route, one entry per city: added to one flight at a time (the replay does it as each lands)
function addToMap(routes, cities, f) {
  const key = f.from.n + '>' + f.to.n;
  let r = routes.get(key);
  if (!r) {
    const a = ll2xyz(f.from.lat, f.from.lng), b = ll2xyz(f.to.lat, f.to.lng);
    r = { key, from: f.from, to: f.to, n: 0, mins: 0, last: 0, pts: Array.from({ length: 49 }, (_, i) => slerp(a, b, i / 48)) };
    routes.set(key, r);
  }
  r.n++; r.mins += f.mins; r.last = Math.max(r.last, f.day);
  const city = c => cities.get(c.n) || cities.set(c.n, { c, landed: 0, departed: 0, mins: 0, last: null }).get(c.n);
  const t = city(f.to); t.landed++; t.mins += f.mins; t.last = Math.max(t.last || 0, f.day);
  city(f.from).departed++;
}

function applyMapFilters() {
  endReplay();
  const shown = mapState.all.filter(f => mapMatches(f, true));
  const routes = new Map(), cities = new Map();
  for (const f of shown) addToMap(routes, cities, f);
  mapState.routes = [...routes.values()].sort((a, b) => a.n - b.n);   // busiest drawn last, on top
  mapState.cities = cities;

  mapState.shown = shown;
  mapEls.summary.textContent = !mapState.all.length ? 'no flights yet. every flight you land will be drawn here.'
    : !shown.length ? 'no flights match these filters.' : summaryText(shown);
  btnReplay.disabled = !shown.length;

  renderContinentChips();
  renderDateRange();
  showMapDetail();
}

function renderContinentChips() {
  const counts = {};
  for (const f of mapState.all) if (mapMatches(f, false)) counts[f.to.ct.id] = (counts[f.to.ct.id] || 0) + 1;
  const chip = (id, label, color) => {
    const b = el('button', 'chip'); b.type = 'button';
    if (color) { const dot = el('span', 'chip-dot'); dot.style.background = color; b.append(dot); }
    b.append(document.createTextNode(label));
    b.setAttribute('aria-pressed', String(mapState.cont === id));
    b.disabled = id !== 'all' && !counts[id] && mapState.cont !== id;
    b.addEventListener('click', () => { mapState.cont = id; applyMapFilters(); });
    return b;
  };
  mapEls.conts.replaceChildren(chip('all', 'all'), ...CONTINENTS.map(k => chip(k.id, k.label, k.color)));
}

function renderDateRange() {
  const { min, max, d0, d1 } = mapState;
  for (const inp of [mapEls.d0, mapEls.d1]) { inp.min = min; inp.max = max; }
  mapEls.d0.value = d0; mapEls.d1.value = d1;
  const pct = v => (max > min ? (v - min) / (max - min) * 100 : 0);
  mapEls.fill.style.left = pct(d0) + '%'; mapEls.fill.style.right = (100 - pct(d1)) + '%';
  mapEls.d0.style.zIndex = pct(d0) > 50 ? 3 : 1;     // when both handles meet, the one that can still move is on top
  // the exact-date pickers (left alone while she's typing in one)
  for (const [inp, v] of [[mapEls.from, d0], [mapEls.to, d1]]) {
    inp.min = isoDay(min); inp.max = isoDay(max);
    if (document.activeElement !== inp) inp.value = isoDay(v);
  }
  mapEls.dates.textContent = d0 === d1 ? shortDate(dayDate(d0)) : `${shortDate(dayDate(d0))} – ${shortDate(dayDate(d1))}`;
  // light up the widest preset that matches (with only a few weeks of flights, "month" is the same as "all")
  const on = d1 === max ? ['all', '30', '7'].find(pr => d0 === presetStart(pr)) : null;
  mapEls.presets.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === on)));
}
// day number ↔ the "2026-11-15" text a date input uses
function isoDay(n) { const d = dayDate(n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function dayFromIso(s) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? dayNum(new Date(+m[1], +m[2] - 1, +m[3])) : null; }
function presetStart(p) { return p === 'all' ? mapState.min : Math.max(mapState.min, mapState.max - (Number(p) - 1)); }

mapEls.module.addEventListener('change', () => { mapState.module = mapEls.module.value; applyMapFilters(); });
mapEls.d0.addEventListener('input', () => { mapState.d0 = Math.min(Number(mapEls.d0.value), mapState.d1); applyMapFilters(); });
mapEls.d1.addEventListener('input', () => { mapState.d1 = Math.max(Number(mapEls.d1.value), mapState.d0); applyMapFilters(); });
// tapping the dates above the slider opens exact from/to pickers
mapEls.dates.addEventListener('click', () => {
  const open = mapEls.custom.hidden;
  mapEls.custom.hidden = !open; mapEls.dates.setAttribute('aria-expanded', String(open));
});
mapEls.from.addEventListener('change', () => {
  const n = dayFromIso(mapEls.from.value);
  if (n != null) { mapState.d0 = clamp(n, mapState.min, mapState.d1); }
  mapEls.from.blur(); applyMapFilters();
});
mapEls.to.addEventListener('change', () => {
  const n = dayFromIso(mapEls.to.value);
  if (n != null) { mapState.d1 = clamp(n, mapState.d0, mapState.max); }
  mapEls.to.blur(); applyMapFilters();
});
mapEls.presets.forEach(b => b.addEventListener('click', () => {
  mapState.d0 = presetStart(b.dataset.preset); mapState.d1 = mapState.max; applyMapFilters();
}));

// Turn the globe to face the middle of everything shown, whole globe in view.
function faceMap() {
  let x = 0, y = 0, z = 0;
  for (const r of mapState.routes) for (const c of [r.from, r.to]) { const p = ll2xyz(c.lat, c.lng); x += p[0]; y += p[1]; z += p[2]; }
  const len = Math.hypot(x, y, z);
  if (len < 1e-6) { cam.auto = { rotX, rotY, zoom: 1 }; return; }
  cam.auto = viewCentredOn([x / len, y / len, z / len], 1);
}

// ── Drawing ──
function mapSelected() {
  if (replay) return null;
  const s = mapState.sel;
  if (!s) return null;
  if (s.kind === 'route') { const r = mapState.routes.find(x => x.key === s.key); return r ? { kind: 'route', r } : null; }
  const e = mapState.cities.get(s.key);
  return e ? { kind: 'city', e } : null;
}
function routeLit(r, s) { return !s || (s.kind === 'route' ? s.r === r : r.from === s.e.c || r.to === s.e.c); }
function cityDotR(e) { return e.landed ? Math.min(11, 2.6 + 1.7 * Math.sqrt(e.landed)) : 2.6; }

function drawMap() {
  const s = mapSelected(), hv = replay ? null : mapState.hover;
  const routes = replay ? replay.routes : mapState.routes, cities = replay ? replay.cities : mapState.cities;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const r of routes.values()) {
    const lit = routeLit(r, s), k = Math.log2(r.n), col = r.to.ct.color;
    const isHover = hv && hv.kind === 'route' && hv.r === r;
    const w = 1.4 + 0.9 * k + (isHover ? 0.8 : 0);
    const a = lit ? Math.min(1, 0.55 + 0.15 * k + (isHover ? 0.2 : 0)) : 0.1;
    strokePath(r.pts);
    if (lit && (r.n > 1 || (s && s.kind === 'route'))) { ctx.strokeStyle = hexA(col, a * 0.22); ctx.lineWidth = w + 6; ctx.stroke(); }
    ctx.strokeStyle = hexA(col, a); ctx.lineWidth = w; ctx.stroke();
  }
  const labelAll = zoom >= 1.7;
  for (const e of cities.values()) {
    const p = projectLL(e.c.lat, e.c.lng);
    if (!p.vis) continue;
    const related = !s || (s.kind === 'city' ? s.e === e : s.r.from === e.c || s.r.to === e.c);
    const isHover = hv && hv.kind === 'city' && hv.e === e;
    const r = cityDotR(e) * (isHover ? 1.25 : 1), dim = related ? 1 : 0.25;
    if (e.landed) {
      ctx.fillStyle = hexA(e.c.ct.color, 0.95 * dim);
      ctx.shadowColor = hexA(e.c.ct.color, 0.7 * dim); ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = `rgba(235,242,255,${(0.75 * dim).toFixed(3)})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.stroke();
    }
    if (related && (labelAll || isHover || s)) drawLabel(e.c.n, p.sx + r + 5, p.sy + 4, `rgba(235,242,255,${(0.92 * dim).toFixed(3)})`);
  }
  if (replay) drawReplayFlight();
}

// ── Tapping ──
function segDist(px, py, a, b) {
  const dx = b.sx - a.sx, dy = b.sy - a.sy, L = dx * dx + dy * dy;
  const t = L ? clamp(((px - a.sx) * dx + (py - a.sy) * dy) / L, 0, 1) : 0;
  return Math.hypot(px - (a.sx + t * dx), py - (a.sy + t * dy));
}
// what's under a spot on screen: a city first (they're small targets), else the nearest route
function mapHit(x, y, touch) {
  let best = null, bd = touch ? 22 : 12;
  for (const e of mapState.cities.values()) {
    const p = projectLL(e.c.lat, e.c.lng);
    if (!p.vis) continue;
    const d = Math.max(0, Math.hypot(p.sx - x, p.sy - y) - cityDotR(e));
    if (d < bd) { bd = d; best = e; }
  }
  if (best) return { kind: 'city', e: best };
  let rb = null, rd = touch ? 16 : 8;
  for (const r of mapState.routes) {
    let prev = null;
    for (const pt of r.pts) {
      const p = project(...pt);
      if (!p.vis) { prev = null; continue; }
      if (prev) { const d = segDist(x, y, prev, p); if (d <= rd) { rd = d; rb = r; } }
      prev = p;
    }
  }
  return rb ? { kind: 'route', r: rb } : null;
}
function mapTap(x, y, touch) {
  const h = mapHit(x, y, touch);
  const key = h && (h.kind === 'route' ? h.r.key : h.e.c.n);
  const same = h && mapState.sel && mapState.sel.kind === h.kind && mapState.sel.key === key;
  mapState.sel = h && !same ? { kind: h.kind, key } : null;
  showMapDetail();
}

// ── Replay ──
// Plays the flights matching the filters, oldest first: a plane whizzes from A to B in
// 1.25 s (at 1x), its arc stays behind, then the next. The globe glides along, the
// summary counts up and a caption names each flight. Anything she does (touching the
// globe, changing a filter, leaving the tab) stops it and the full map comes back.
const REPLAY_WHIZZ_MS = 1250, REPLAY_WARN_S = 60;
const btnReplay = $('btn-replay'), replayCap = $('replay-cap');
const rspeedBtns = [...document.querySelectorAll('[data-rspeed]')];
let replay = null;     // { list, i, t0, routes, cities }
let replaySpeed = 1;

function replaySecs(n, speed) { return n * REPLAY_WHIZZ_MS / 1000 / speed; }
function secsWords(s) { s = Math.round(s); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`; }

function askReplay() {
  const list = mapState.shown || [];
  if (!list.length) return;
  const secs = replaySecs(list.length, replaySpeed);
  if (secs <= REPLAY_WARN_S) { startReplay(); return; }
  // too long: say how long, and what would make it shorter
  const faster = [2, 5].filter(v => v > replaySpeed).map(v => `${v}x takes ${secsWords(replaySecs(list.length, v))}`);
  const tips = [faster.length ? `a faster speed (${faster.join(', ')})` : null,
                mapState.cont === 'all' ? 'one continent' : null,
                mapState.module === 'all' ? 'one module' : null,
                'a shorter date range'].filter(Boolean);
  const last = tips.pop();
  askConfirm('this replay is a long one',
    `${list.length} flights will take ${secsWords(secs)} at ${replaySpeed}x. to shorten it, try ${tips.length ? tips.join(', ') + ' or ' : ''}${last}.`,
    'change it', 'replay anyway', yes => { if (yes) startReplay(); });
}

function startReplay() {
  const list = [...mapState.shown].sort((a, b) => a.day - b.day || a.seq - b.seq);
  mapState.sel = null; showMapDetail();
  replay = { list, i: 0, t0: performance.now(), routes: new Map(), cities: new Map() };
  btnReplay.classList.add('playing'); $('replay-label').textContent = 'stop';
  document.body.classList.add('replaying');
  replayCap.hidden = false;
  mapEls.summary.textContent = summaryText([]);
  replayFace();
  replayCaption();
}
function endReplay() {   // tidy up without redrawing (the caller rebuilds the map)
  if (!replay) return;
  replay = null;
  btnReplay.classList.remove('playing'); $('replay-label').textContent = 'replay';
  document.body.classList.remove('replaying');
  replayCap.hidden = true; replayCap.textContent = '';
}
function stopReplay() { if (replay) applyMapFilters(); }

function replayDur() { return REPLAY_WHIZZ_MS / replaySpeed; }
function replayFace() {   // turn towards the next route; quicker at higher speeds
  const f = replay.list[replay.i];
  const a = ll2xyz(f.from.lat, f.from.lng), b = ll2xyz(f.to.lat, f.to.lng);
  const th = Math.acos(clamp(a[0]*b[0] + a[1]*b[1] + a[2]*b[2], -1, 1));
  const v = viewCentredOn(slerp(a, b, 0.5), clamp(0.72 / Math.sin(th / 2 + 1e-6), 1, 1.6));
  v.tau = 0.35 / Math.sqrt(replaySpeed);
  cam.auto = v;
}
function replayCaption() {
  const f = replay.list[replay.i];
  replayCap.textContent = `${shortDate(dayDate(f.day))} · ${f.from.n} → ${f.to.n}${f.module ? ' · ' + f.module : ''} · ${replay.i + 1} of ${replay.list.length}`;
}
const easeInOut = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

// called every frame from drawMap while it plays
function drawReplayFlight() {
  const now = performance.now();
  let k = (now - replay.t0) / replayDur();
  while (replay && k >= 1) {   // landed: keep its arc, move on (more than one if a frame ran late)
    const f = replay.list[replay.i];
    addToMap(replay.routes, replay.cities, f);
    mapEls.summary.textContent = summaryText(replay.list.slice(0, replay.i + 1));
    replay.i++;
    if (replay.i >= replay.list.length) { stopReplay(); return; }
    replay.t0 += replayDur(); k = (now - replay.t0) / replayDur();
    replayFace(); replayCaption();
  }
  const f = replay.list[replay.i];
  const a = ll2xyz(f.from.lat, f.from.lng), b = ll2xyz(f.to.lat, f.to.lng);
  const e = easeInOut(clamp(k, 0, 1)), col = f.to.ct.color;
  const steps = 48, pts = [];
  for (let i = 0; i <= steps * e; i++) pts.push(slerp(a, b, i / steps));
  pts.push(slerp(a, b, e));
  ctx.lineCap = 'round';
  strokePath(pts); ctx.strokeStyle = hexA(col, 0.25); ctx.lineWidth = 7; ctx.stroke();
  strokePath(pts); ctx.strokeStyle = hexA(col, 0.95); ctx.lineWidth = 2.2; ctx.stroke();
  const p = project(...slerp(a, b, e));
  if (!p.vis) return;
  drawPlane(p.sx, p.sy, planePose(a, b, e), hexA(col, 0.9), PLANE_COLOURS[pilot()]);
}

btnReplay.addEventListener('click', () => { replay ? stopReplay() : askReplay(); });
rspeedBtns.forEach(b => b.addEventListener('click', () => {
  const v = Number(b.dataset.rspeed);
  if (replay) {   // change speed mid-replay without the plane jumping
    const now = performance.now(), k = (now - replay.t0) / replayDur();
    replaySpeed = v; replay.t0 = now - k * replayDur();
    if (cam.auto) cam.auto.tau = 0.35 / Math.sqrt(v);
  } else replaySpeed = v;
  rspeedBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
}));

// ── The details card ──
function showMapDetail() {
  const s = mapSelected();
  if (!s) mapState.sel = null;
  mapEls.detail.hidden = !s; mapEls.hint.hidden = !!s || !mapState.routes.length;
  if (!s) return;
  const title = el('h3', 'map-detail-title'), sub = el('p', 'map-detail-sub');
  const cells = [];
  const cell = (label, value) => { const d = el('div'); d.append(el('dt', null, label), el('dd', null, value)); cells.push(d); };
  if (s.kind === 'route') {
    const r = s.r;
    setRoute(title, r.from.n, r.to.n);
    sub.textContent = `${r.from.a} → ${r.to.a} · ${fmtDist(routeKm(r.from, r.to))}`;
    cell(r.n === 1 ? 'flight' : 'flights', r.n);
    cell('studied', minWords(r.mins));
    cell('last flown', shortDate(dayDate(r.last)));
  } else {
    const e = s.e;
    title.textContent = e.c.n;
    sub.textContent = `${e.c.c} · ${e.c.ct.label}`;
    if (e.landed) {
      cell('landed', `${e.landed} time${e.landed === 1 ? '' : 's'}`);
      cell('studied', minWords(e.mins));
      cell('last landed', shortDate(dayDate(e.last)));
    } else {
      sub.textContent += ' · not landed here yet';
      cell('departures', e.departed);
    }
  }
  const close = el('button', 'map-detail-close', '✕');
  close.type = 'button'; close.setAttribute('aria-label', 'close details');
  close.addEventListener('click', () => { mapState.sel = null; showMapDetail(); });
  const head = el('div', 'map-detail-head');
  const words = el('div'); words.append(title, sub);
  head.append(words, close);
  const dl = el('dl', 'map-stats'); dl.append(...cells);
  const fc = s.kind === 'route' ? s.r.to : s.e.c;   // a route shows its destination's fact
  const fact = el('p', 'map-detail-fact');
  fact.append(el('b', null, s.kind === 'route' ? `${fc.n}: ` : 'did you know? '), document.createTextNode(fc.fact));
  mapEls.detail.replaceChildren(head, dl, ...(fc.fact ? [fact] : []));
}

// ── Stats tab ─────────────────────────────────────────────
// Her study in numbers. "Study time" is the real time she spent (realMin: pauses left
// out, not the sped-up flight time). Every landed flight counts; one with no module is
// uncategorised.
// The week / month / all time choice changes the numbers, modules, records and places;
// streaks, the calendar and the badges always count everything.
// "you / drish (or kathiir) / both": always opens on the device's own pilot. The other's page is the
// same one with their flights, without their modules (private) or anything that opens the map.
const KM_WORLD = 40075;

function statRec(f) {
  const d = parseDDMMYYYY(f.date);
  if (!d) return null;
  let from = findCity(f.from), to = findCity(f.to);
  if (!from || !to || from === to) from = to = null;
  return {
    day: dayNum(d), km: Number(f.km) || 0, mins: studiedMin(f), flightMins: Math.max(0, Number(f.flightMin) || 0),
    module: typeof f.module === 'string' ? f.module : null,
    from, to, st: asDate(f.startedAt), en: asDate(f.endedAt),
  };
}
function dayTotals(recs) { const m = new Map(); for (const r of recs) m.set(r.day, (m.get(r.day) || 0) + r.mins); return m; }
function streaks(recs) {   // days in a row with at least one landing
  const days = new Set(recs.map(r => r.day)), sorted = [...days].sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const d of sorted) { run = prev === d - 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  const today = dayNum(new Date());
  let cur = 0, d = days.has(today) ? today : days.has(today - 1) ? today - 1 : null;   // still alive if she landed yesterday
  while (d != null && days.has(d)) { cur++; d--; }
  return { cur, best };
}
function statTotals(recs) {
  const landed = recs.filter(r => r.to), days = dayTotals(recs);
  return {
    flights: recs.length,
    mins: recs.reduce((s, r) => s + r.mins, 0),
    km: recs.reduce((s, r) => s + r.km, 0),
    countries: new Set(landed.map(r => r.to.c)).size,
    continents: new Set(landed.map(r => r.to.ct.id)).size,
    best: streaks(recs).best,
    longest: recs.reduce((m, r) => Math.max(m, r.flightMins), 0),
    bigDay: Math.max(0, ...days.values()),
    early: recs.some(r => r.st && r.st.getHours() < 8) ? 1 : 0,
    owl: recs.some(r => r.en && (r.en.getHours() >= 23 || r.en.getHours() < 4)) ? 1 : 0,
  };
}

// ── Badges ──
// kind decides how progress reads: n (a count), h (hours), km (distance), yes (one-off)
const BADGES = [
  { id: 'first', icon: '🛫', name: 'first flight', desc: 'land your very first flight', kind: 'n', of: 'flights', goal: 1 },
  { id: 'f10', icon: '✈️', name: 'frequent flyer', desc: 'land 10 flights', kind: 'n', of: 'flights', goal: 10 },
  { id: 'f25', icon: '🎫', name: 'gold card', desc: 'land 25 flights', kind: 'n', of: 'flights', goal: 25 },
  { id: 'f50', icon: '💎', name: 'platinum', desc: 'land 50 flights', kind: 'n', of: 'flights', goal: 50 },
  { id: 'f100', icon: '👑', name: 'centurion', desc: 'land 100 flights', kind: 'n', of: 'flights', goal: 100 },

  { id: 'h10', icon: '📖', name: 'ten hours', desc: 'study for 10 hours in total', kind: 'h', of: 'mins', goal: 10 },
  { id: 'h25', icon: '📚', name: 'bookworm', desc: 'study for 25 hours in total', kind: 'h', of: 'mins', goal: 25 },
  { id: 'h50', icon: '🧠', name: 'big brain', desc: 'study for 50 hours in total', kind: 'h', of: 'mins', goal: 50 },
  { id: 'h100', icon: '🎓', name: 'hundred hours', desc: 'study for 100 hours in total', kind: 'h', of: 'mins', goal: 100 },
  { id: 'h250', icon: '🏛️', name: 'scholar', desc: 'study for 250 hours in total', kind: 'h', of: 'mins', goal: 250 },
  { id: 'h500', icon: '🌟', name: 'five hundred', desc: 'study for 500 hours in total', kind: 'h', of: 'mins', goal: 500 },

  { id: 'amazon', icon: '🌿', name: 'the amazon', desc: 'fly as far as the amazon river is long', kind: 'km', of: 'km', goal: 6400 },
  { id: 'through', icon: '🌎', name: 'straight through', desc: 'fly the width of the earth, pole to pole through the middle', kind: 'km', of: 'km', goal: 12742 },
  { id: 'wall', icon: '🧱', name: 'the great wall', desc: 'fly the full length of the great wall of china', kind: 'km', of: 'km', goal: 21196 },
  { id: 'mars', icon: '🔴', name: 'around mars', desc: 'fly once around the red planet', kind: 'km', of: 'km', goal: 21344 },
  { id: 'kangaroo', icon: '🦘', name: 'the kangaroo route', desc: 'fly london to sydney and back again', kind: 'km', of: 'km', goal: 33980 },
  { id: 'geo', icon: '🛰️', name: 'satellite height', desc: 'fly as high as the tv satellites orbit', kind: 'km', of: 'km', goal: 35786 },
  { id: 'world', icon: '🌍', name: 'around the world', desc: 'fly the whole way round the equator', kind: 'km', of: 'km', goal: KM_WORLD },
  { id: 'k50', icon: '🧭', name: 'fifty thousand', desc: 'fly 50,000 km', kind: 'km', of: 'km', goal: 50000 },
  { id: 'twice', icon: '🌏', name: 'twice around', desc: 'fly around the world two times', kind: 'km', of: 'km', goal: KM_WORLD * 2 },
  { id: 'k100', icon: '🚀', name: 'six figures', desc: 'fly 100,000 km', kind: 'km', of: 'km', goal: 100000 },
  { id: 'moon', icon: '🌕', name: 'to the moon', desc: 'fly as far as the moon', kind: 'km', of: 'km', goal: 384400 },

  { id: 'c5', icon: '🗺️', name: 'explorer', desc: 'land in 5 countries', kind: 'n', of: 'countries', goal: 5 },
  { id: 'c10', icon: '🧳', name: 'globetrotter', desc: 'land in 10 countries', kind: 'n', of: 'countries', goal: 10 },
  { id: 'c15', icon: '🛂', name: 'full passport', desc: 'land in 15 countries', kind: 'n', of: 'countries', goal: 15 },
  { id: 'c25', icon: '🌐', name: 'citizen of the world', desc: 'land in 25 countries', kind: 'n', of: 'countries', goal: 25 },
  { id: 'cont', icon: '🏆', name: 'every continent', desc: 'land on all six continents', kind: 'n', of: 'continents', goal: 6 },

  { id: 's3', icon: '🔥', name: 'on a roll', desc: 'land a flight 3 days in a row', kind: 'n', of: 'best', goal: 3 },
  { id: 's7', icon: '⚡', name: 'full week', desc: 'land a flight 7 days in a row', kind: 'n', of: 'best', goal: 7 },
  { id: 's14', icon: '💪', name: 'fortnight', desc: 'land a flight 14 days in a row', kind: 'n', of: 'best', goal: 14 },
  { id: 's30', icon: '🏅', name: 'unstoppable', desc: 'land a flight 30 days in a row', kind: 'n', of: 'best', goal: 30 },

  { id: 'long', icon: '🛬', name: 'long haul', desc: 'land a single flight of 8 hours or more', kind: 'h', of: 'longest', goal: 8 },
  { id: 'bigday', icon: '☀️', name: 'marathon day', desc: 'study 6 hours in one day', kind: 'h', of: 'bigDay', goal: 6 },
  { id: 'early', icon: '🌅', name: 'early bird', desc: 'take off before 8 am', kind: 'yes', of: 'early', goal: 1 },
  { id: 'owl', icon: '🦉', name: 'night owl', desc: 'still studying past 11 pm', kind: 'yes', of: 'owl', goal: 1 },
];
function badgeVal(b, t) { const v = t[b.of]; return b.kind === 'h' ? v / 60 : v; }
function earnedIds(flights) {
  const t = statTotals(flights.map(statRec).filter(Boolean));
  return new Set(BADGES.filter(b => badgeVal(b, t) >= b.goal).map(b => b.id));
}
function badgeProgress(b, v) {
  if (b.kind === 'yes') return 'not yet';
  if (b.kind === 'km') return `${fmtDist(v)} of ${fmtDist(b.goal)}`;
  if (b.kind === 'h') return `${Math.floor(v)} of ${b.goal} h`;
  return `${fmtNum(v)} of ${fmtNum(b.goal)}`;
}

// ── Rendering ──
let statsRange = 'all', statsRecs = [], statsFactI = null;   // statsFactI: which travel fact the places card shows
let statsWho = 'you', statsOf = { drish: [], kathiir: [] };     // statsOf: both pilots' flights, for "both"
const statsBody = $('stats-body');
async function renderStats() {
  try {
    const DB = await dbReady;
    setStats(await DB.loadFlights());
  } catch(e) {
    console.error(e);
    statsBody.replaceChildren(el('p', 'hist-empty', 'couldn’t load your flights. check your connection and open this tab again.'));
  }
}
function setStats(flights) {
  const sorted = [...flights].sort((a, b) => b.seq - a.seq);
  for (const who of ['drish', 'kathiir']) statsOf[who] = sorted.filter(f => pilotOf(f) === who).map(statRec).filter(Boolean);
  drawStats();
}
function setStatsWho(who) {
  statsWho = who; statsFactI = null;
  document.querySelectorAll('[data-swho]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.swho === who)));
  $('stats-title').textContent = who === 'you' ? 'your stats' : who === 'both' ? 'both of you' : `${pilotName(OTHER)}’s stats`;
  $('stats-range').hidden = who === 'both';   // each part of "both" has its own fixed time
}
document.querySelector('[data-swho="other"]').textContent = pilotName(OTHER);
document.querySelectorAll('[data-swho]').forEach(b => b.addEventListener('click', () => { setStatsWho(b.dataset.swho); drawStats(); }));
document.querySelectorAll('[data-srange]').forEach(b => b.addEventListener('click', () => {
  statsRange = b.dataset.srange;
  document.querySelectorAll('[data-srange]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  drawStats();
}));

const section = (title, ...kids) => { const s = el('section', 'stat-sec'); s.append(el('h3', 'stat-h', title), ...kids); return s; };
function drawStats() {
  if (statsWho === 'both') { drawBothStats(); return; }
  const theirs = statsWho === 'other', name = pilotName(OTHER);
  const all = statsRecs = statsOf[theirs ? OTHER : pilot()];
  if (!all.length && theirs) { statsBody.replaceChildren(el('p', 'hist-empty', `${name} hasn’t landed a flight yet.`)); return; }
  if (!all.length) { statsBody.replaceChildren(el('p', 'hist-empty', 'no flights yet. land your first one and your stats start here.')); return; }
  const today = dayNum(new Date());
  const recs = statsRange === 'all' ? all : all.filter(r => r.day > today - Number(statsRange));
  const t = statTotals(recs);
  const word = statsRange === '7' ? 'this week' : statsRange === '30' ? 'in the last month' : '';
  const out = [];

  // headline numbers
  const grid = el('div', 'stat-grid');
  const tile = (value, label) => { const d = el('div', 'stat-tile'); d.append(el('strong', null, value), el('span', null, label)); grid.append(d); };
  tile(minWords(t.mins), 'studied');
  tile(fmtNum(t.flights), t.flights === 1 ? 'flight' : 'flights');
  tile(fmtDist(t.km), 'flown');
  tile(fmtNum(t.countries), t.countries === 1 ? 'country' : 'countries');
  out.push(grid);
  if (!recs.length) out.push(el('p', 'stat-note', `no flights ${word} yet.`));

  // time per module (tap one to see it on the map); the other pilot's stay private
  if (recs.length && !theirs) {
    const by = new Map();
    for (const r of recs) { const k = r.module || UNCAT; by.set(k, (by.get(k) || 0) + r.mins); }
    const rows = [...by.entries()].sort((a, b) => (a[0] === UNCAT) - (b[0] === UNCAT) || b[1] - a[1]);   // uncategorised last
    const max = Math.max(1, ...rows.map(r => r[1])), total = Math.max(1, t.mins);
    const list = el('div', 'mod-bars');
    for (const [k, mins] of rows) {
      const name = k === UNCAT ? 'uncategorised' : k;
      const row = el('button', 'mod-bar' + (k === UNCAT ? ' uncat' : ''));
      const top = el('div', 'mod-bar-top');
      top.append(el('span', 'mod-name', name), el('span', 'mod-time', `${minWords(mins)} · ${Math.round(mins / total * 100)}%`));
      const track = el('div', 'mod-track'), fill = el('div', 'mod-fill');
      fill.style.width = (mins / max * 100).toFixed(1) + '%'; track.append(fill);
      row.append(top, track);
      row.type = 'button'; row.title = 'show on the map';
      row.addEventListener('click', () => { mapState.module = k; mapState.cont = 'all'; showView('map'); });
      list.append(row);
    }
    out.push(section('time per module', list));
  }

  // records
  const landed = recs.filter(r => r.to);
  if (landed.length) {
    const recList = el('div', 'records');
    const record = (label, main, sub) => { const d = el('div', 'record'); d.append(el('span', 'record-label', label), el('strong', null, main), el('span', 'record-sub', sub)); recList.append(d); };
    const far = landed.reduce((a, b) => (b.km > a.km ? b : a));
    record('longest flight', `${far.from.n} → ${far.to.n}`, `${fmtDist(far.km)} · ${minWords(far.flightMins)} · ${shortDate(dayDate(far.day))}`);
    const days = [...dayTotals(recs).entries()].sort((a, b) => b[1] - a[1]);
    if (days.length && days[0][1] > 0) record('longest study day', shortDate(dayDate(days[0][0])), minWords(days[0][1]));
    const count = (keyOf) => { const m = new Map(); landed.forEach(r => m.set(keyOf(r), (m.get(keyOf(r)) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]; };
    const route = count(r => `${r.from.n} → ${r.to.n}`);
    record('most flown route', route[0], route[1] > 1 ? `${route[1]} times` : 'no repeats yet');
    const fav = count(r => r.to.n);
    record('favourite destination', fav[0], `landed ${fav[1]} time${fav[1] === 1 ? '' : 's'}`);
    out.push(section('records', recList));

    // places: the six continents, lit once she's landed on them
    const seen = new Set(landed.map(r => r.to.ct.id));
    const conts = el('div', 'chips');
    for (const k of CONTINENTS) {
      const c = el('span', 'chip static' + (seen.has(k.id) ? ' lit' : ''));
      const dot = el('span', 'chip-dot'); dot.style.background = k.color; c.append(dot, document.createTextNode(k.label));
      conts.append(c);
    }
    const cities = new Set(landed.map(r => r.to.n)).size;
    // a fun fact from somewhere she's landed: a new one each day; tap it for another
    const been = [...new Set(landed.map(r => r.to))].filter(c => c.fact).sort((a, b) => a.n.localeCompare(b.n));
    const extra = [];
    if (been.length) {
      if (statsFactI == null) statsFactI = today % been.length;
      const c = been[statsFactI % been.length];
      const card = el('button', 'stat-fact');
      card.type = 'button'; card.title = 'another one';
      card.append(el('span', 'stat-fact-label', `from ${theirs ? name + '’s' : 'your'} travels: ${c.n}`), el('span', 'stat-fact-text', c.fact));
      card.addEventListener('click', () => { statsFactI = (statsFactI + 1) % been.length; drawStats(); });
      extra.push(card);
    }
    out.push(section('places', el('p', 'stat-line', `${t.countries} countr${t.countries === 1 ? 'y' : 'ies'} and ${cities} cit${cities === 1 ? 'y' : 'ies'} on ${seen.size} of 6 continents`), conts, ...extra));
  }

  // streaks and the study calendar (all time)
  const st = streaks(all);
  const line = el('p', 'stat-line', st.cur ? `${st.cur} day${st.cur === 1 ? '' : 's'} in a row right now 🔥 · best ${st.best}` : `best streak: ${st.best} day${st.best === 1 ? '' : 's'}.${theirs ? '' : ' land one today to start a new one.'}`);
  out.push(section('streak', line, studyCalendar(all)));

  // badges (all time): earned first, then the closest to earning
  const tAll = statTotals(all);
  const scored = BADGES.map(b => { const v = badgeVal(b, tAll); return { b, v, p: Math.min(1, v / b.goal), done: v >= b.goal }; });
  const done = scored.filter(x => x.done), todo = scored.filter(x => !x.done).sort((a, b) => b.p - a.p);
  const bgrid = el('div', 'badges');
  [...done, ...todo].forEach((x, i) => {
    const card = el('div', 'badge' + (x.done ? ' earned' : '') + (!x.done && i === done.length ? ' next' : ''));
    card.dataset.badge = x.b.id;
    card.append(el('span', 'badge-icon', x.b.icon), el('strong', 'badge-name', x.b.name), el('span', 'badge-desc', x.b.desc));
    if (!x.done) {
      if (x.b.kind !== 'yes') { const tr = el('div', 'badge-track'), f = el('div', 'badge-fill'); f.style.width = (x.p * 100).toFixed(1) + '%'; tr.append(f); card.append(tr); }
      card.append(el('span', 'badge-prog', (i === done.length ? 'next up · ' : '') + badgeProgress(x.b, x.v)));
    }
    bgrid.append(card);
  });
  out.push(section(`badges · ${done.length} of ${BADGES.length}`, bgrid));
  out.push(el('p', 'stat-note', `streaks and badges count every flight ${theirs ? name + ' has' : 'you’ve'} landed.`));
  statsBody.replaceChildren(...out);
  if (statsFocus) focusBadge(statsFocus);
}

// ── Both pilots together ──
// This week's race to the same goal, last week's winner (a crown until monday), one shared trip
// around the world on study time, and all-time numbers side by side. Study time only, so the speed
// setting can't win anything. Weeks run monday to sunday, by the day a flight landed.
const WEEK_GOAL_MIN = 12 * 60;                    // the same for both (kathiir wants to revisit it mid-march 2027)
const TRIP_KMH = 850;                             // cruising speed: a lap is about 47 h of study
const TRIP_FROM = dayNum(new Date(2027, 0, 4));   // monday 4 january 2027: nothing before it counts
const minsBetween = (recs, from, to) => Math.round(recs.reduce((s, r) => s + (r.day >= from && r.day < to ? r.mins : 0), 0));
function bothStats(today) {   // the numbers, apart from the drawing so they can be tested for any day
  const monday = today - (dayDate(today).getDay() + 6) % 7, pilots = ['drish', 'kathiir'];
  const week = pilots.map(p => minsBetween(statsOf[p], monday, monday + 7));
  const last = pilots.map(p => minsBetween(statsOf[p], monday - 7, monday));
  const top = Math.max(...last);
  const together = pilots.reduce((s, p) => s + minsBetween(statsOf[p], TRIP_FROM, Infinity), 0);
  const laps = together / 60 * TRIP_KMH / KM_WORLD;
  return { pilots, week, last, crown: last.map(m => top > 0 && m === top), together, lap: Math.floor(laps) + 1, pct: Math.floor(laps % 1 * 100) };
}
function drawBothStats() {
  const today = dayNum(new Date()), b = bothStats(today), out = [];

  const race = b.pilots.map((p, i) => {
    const row = el('div', 'duel-row' + (b.week[i] >= WEEK_GOAL_MIN ? ' reached' : ''));
    row.dataset.pilot = p; row.style.setProperty('--pilot', HERE_COLOURS[p]);
    const top = el('div', 'duel-top'), name = el('span', 'duel-name', pilotName(p));
    if (b.crown[i]) { const c = el('span', null, ' 👑'); c.title = 'studied the most last week'; name.append(c); }
    top.append(name, el('span', 'duel-time', `${minWords(b.week[i])} of ${WEEK_GOAL_MIN / 60} h`));
    const track = el('div', 'duel-track'), fill = el('div', 'duel-fill');
    fill.style.width = (Math.min(1, b.week[i] / WEEK_GOAL_MIN) * 100).toFixed(1) + '%';
    track.append(fill); row.append(top, track);
    if (b.week[i] >= WEEK_GOAL_MIN) row.append(el('p', 'duel-goal', 'goal reached 🎉'));
    return row;
  });
  const lastWeek = b.last.some(m => m > 0) ? [el('p', 'stat-note', `last week: ${b.pilots.map((p, i) => `${pilotName(p)} ${minWords(b.last[i])}`).join(', ')}`)] : [];
  out.push(section('this week, until sunday', ...race, ...lastWeek));

  const trip = el('div', 'trip'), done = el('div', 'trip-done'), plane = planeIcon();
  done.style.width = plane.style.left = b.pct + '%';
  trip.append(done, plane);
  out.push(section('around the world together', trip,
    el('p', 'stat-line', today < TRIP_FROM ? 'sets off monday 4 january' : `lap ${b.lap} · ${b.pct}% · ${minWords(b.together)} together`)));

  const totals = b.pilots.map(p => statTotals(statsOf[p])), table = el('table', 'versus');
  const head = el('tr'), body = el('tbody'), thead = el('thead');
  head.append(el('td'), ...b.pilots.map(p => { const h = el('th', null, pilotName(p)); h.scope = 'col'; h.style.setProperty('--pilot', HERE_COLOURS[p]); return h; }));
  thead.append(head);
  for (const [label, of] of [['studied', t => minWords(t.mins)], ['flights', t => fmtNum(t.flights)], ['countries', t => fmtNum(t.countries)],
                             ['badges', t => BADGES.filter(x => badgeVal(x, t) >= x.goal).length]]) {
    const tr = el('tr'), h = el('th', null, label); h.scope = 'row';
    tr.append(h, ...totals.map(t => el('td', null, of(t)))); body.append(tr);
  }
  table.append(thead, body);
  out.push(section('all time', table));
  statsBody.replaceChildren(...out);
}
// from the landed card: open the stats tab at that badge and make it glow
let statsFocus = null;
function openBadge(id) { statsFocus = id; setStatsWho('you'); showView('stats'); }
function focusBadge(id) {
  statsFocus = null;
  const card = statsBody.querySelector(`.badge[data-badge="${id}"]`);
  if (!card) return;
  card.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
}

// the last 12 weeks, one square a day (monday at the top), shaded by time studied
function studyCalendar(recs) {
  const mins = dayTotals(recs), today = dayNum(new Date());
  const dow = (dayDate(today).getDay() + 6) % 7;            // 0 = monday
  const start = today - dow - 7 * 11;
  const cal = el('div', 'cal'); cal.setAttribute('role', 'img');
  let studied = 0;
  for (let d = start; d < start + 84; d++) {
    const m = mins.get(d) || 0;
    const lvl = d > today ? 'future' : !m && !mins.has(d) ? '0' : m < 30 ? '1' : m < 90 ? '2' : m < 180 ? '3' : '4';
    const c = el('span', 'cal-day l' + lvl);
    if (d <= today) c.title = `${shortDate(dayDate(d))}: ${mins.has(d) ? minWords(m) : 'no flights'}`;
    if (mins.has(d)) studied++;
    cal.append(c);
  }
  cal.setAttribute('aria-label', `study calendar: flights on ${studied} of the last 12 weeks' days`);
  const wrap = el('div', 'cal-wrap'), legend = el('div', 'cal-legend');
  legend.append(el('span', null, '12 weeks ago'), el('span', null, 'today'));
  wrap.append(cal, legend);
  return wrap;
}

// ── Start-up ──────────────────────────────────────────────
let lastFrame = 0, frameDt = 1 / 60;
function loop(t) {
  t = t || performance.now();
  frameDt = lastFrame ? Math.min(0.1, (t - lastFrame) / 1000) : 1 / 60;   // seconds since last frame
  lastFrame = t;
  checkSize();
  easeLayout(frameDt);
  updateCamera(frameDt);
  ctx.clearRect(0, 0, W, H);
  drawSky(t || 0);
  drawGlobe();
  const now = Date.now();
  drawOther(t);   // under her own route and the cities
  if (activeView === 'map') drawMap();
  else {
    if (viewRoute && activeView === 'passes') drawRoute(viewRoute.from, viewRoute.to, 1, false);
    else if (flight) drawRoute(flight.from, flight.to, flightState(now).frac, !flight.landed, flight.paused, t);
    else if (nearOpen && nearHover && nearFrom) drawRoute(nearFrom, nearHover, 0, false);   // hovering a suggestion
    else if (sel.from && sel.to && sel.from !== sel.to) drawRoute(sel.from, sel.to, 0, false);
    drawRecentLegs();
    drawCities();
  }
  drawRims();
  placeFact();
  updateHud(now);
  requestAnimationFrame(loop);
}
window.addEventListener('resize', resize);
document.body.classList.add('on-fly');
resize();
showFactsToggle();
renderState();
restoreFlight();   // pick up a flight that was in the air before a refresh
loadMine().then(setHereFrom).catch(e => console.error(e));   // where she last landed
watchOther();
requestAnimationFrame(loop);

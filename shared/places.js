/**
 * Hasanify — Places (shared)
 * ---------------------------------------------------------------------------
 * Just enough geography to answer "Do you live in or near X?", to recognise the
 * same country or state under different names ("TX" / "Texas" / "US-TX"), and to
 * pick the right entry of a phone-code list. Pure data and functions: no DOM,
 * no extension APIs.
 *
 * Exposes globalThis.HasanifyPlaces.
 */
(() => {
  'use strict';

  /** "Amerikanisch", "Américaine", "Estadounidense": the people of a country in German, French, Spanish, Dutch, Italian and Portuguese lists, by the start of the word. */
  const DEMONYM_TABLE = `
    US~us amerikan|amerikan|amerikaan|american|americain|estadounidens|estadunidens|norteamerican|norte american|statunitens;GB~brit;IE~irisch|ire$|irin$|irland|iers;CA~kanad|canad;AU~austral;NZ~neuseeland|neo ?zeland|neo ?zelandais|nieuw ?zeelan;
    DE~deutsch|allemand|alema|duits|tedesc;AT~osterreich|autrichien|austriac|oostenrijk;CH~schweiz|suisse|suiz|suic|svizzer|zwitser;FR~franzos|francais|frances|frans;BE~belgi|belge|belga;NL~niederland|hollandisch|holland|neerland|nederland|holandes|olandes;LU~luxemb|lussemburgh;
    IT~italie|italia;ES~spani|spaans|espagnol|espanol|espanhol|spagnol;PT~portug|portoghes;PL~poln|pole$|polin$|polonais|polones|pola[ck]|polacc|pools;CZ~tschech|tcheque|tchec|tsjech|chec|cec[ao]$;SK~slowak|slowaak|slovaque|slovacc|eslovac;SI~slowen|sloven|sloveen|esloven;
    HU~ungar|hungar|ungher|hongrois|hongaar;RO~ruman|roumain|rumen|roemeen|romen;BG~bulgar|bulgaar;GR~griech|griek|grieg|grec|greg;HR~kroat|croat;RS~serb|serv;UA~ukrain|ucran|ucrain|oekraien;RU~russ|rus[ao]$;TR~turkisch|turke$|turkin$|turks|turc|turque;
    DK~danisch|dane$|danin$|danois|danes|deens|dinamarq;SE~schwed|suedois|suec[ao]$|svedes|zweed;NO~norweg|norveg|norueg|noors;FI~finn|finland|fins;IN~indisch|inder$|inderin$|indien|indiaas|indias|indi[ao]$|indian[ao]$;PK~pakista|pachistan|paquistan;BD~banglad|bengal;LK~sri ?lank;NP~nepal;
    CN~chines|chinois|chinees|chinez|chin[ao]$|cines;JP~japan|japon|giappon;KR~sudkorean|sud coreen|sudcorean|surcorean|sul corean|zuid koreaan;VN~vietnam;PH~philippin|filipin|filippin|filipij;ID~indones;TH~thai;IR~iran|iraan;IQ~irak|iraq|iraak|irachen;SY~syr|siri[ao]|sirian;LB~liban;IL~israel;
    EG~agypt|egypt|egipci|egizian;MA~marokk|maroc|marroqu;TN~tunes|tunis|tunec;DZ~alger|argelin;NG~nigeria;GH~ghan|ganes;KE~kenia|kenya|quenian;ET~athiop|ethiop|etiop;ZA~sudafri|sud afric|sul afric|zuid afrik;
    BR~brasil|bresil|brazil;MX~mexik|mexic|messic;AR~argent;CO~kolumb|colomb;CL~chile|chili|cilen;PE~perua|peruv;VE~venez;CU~kuban|cuban|cubain|cubaan;
  `;

  /** ISO2~ISO3~dial code~nationality|…~name|other names… */
  const COUNTRY_TABLE = `
    AD~AND~376~Andorran~Andorra;AE~ARE~971~Emirati~United Arab Emirates|UAE|Emirates;AF~AFG~93~Afghan~Afghanistan;AG~ATG~1~~Antigua and Barbuda;
    AI~AIA~1~~Anguilla;AL~ALB~355~Albanian~Albania;AM~ARM~374~Armenian~Armenia;AO~AGO~244~Angolan~Angola;AR~ARG~54~Argentine|Argentinian~Argentina;
    AS~ASM~1~~American Samoa;AT~AUT~43~Austrian~Austria|Österreich|Autriche;AU~AUS~61~Australian~Australia;AW~ABW~297~~Aruba;
    AX~ALA~358~~Åland Islands|Aland Islands;AZ~AZE~994~Azerbaijani~Azerbaijan;BA~BIH~387~Bosnian~Bosnia and Herzegovina;BB~BRB~1~Barbadian~Barbados;
    BD~BGD~880~Bangladeshi~Bangladesh;BE~BEL~32~Belgian~Belgium|België|Belgique|Belgien;BF~BFA~226~Burkinabe~Burkina Faso|Burkina;BG~BGR~359~Bulgarian~Bulgaria;
    BH~BHR~973~Bahraini~Bahrain;BI~BDI~257~Burundian~Burundi;BJ~BEN~229~Beninese~Benin;BL~BLM~590~~Saint Barthélemy;BM~BMU~1~~Bermuda;
    BN~BRN~673~Bruneian~Brunei|Brunei Darussalam;BO~BOL~591~Bolivian~Bolivia;BQ~BES~599~~Bonaire, Sint Eustatius and Saba;
    BR~BRA~55~Brazilian~Brazil|Brasil|Brasilien;BS~BHS~1~Bahamian~Bahamas;BT~BTN~975~Bhutanese~Bhutan;BW~BWA~267~Motswana|Botswanan~Botswana;
    BY~BLR~375~Belarusian~Belarus;BZ~BLZ~501~Belizean~Belize;CA~CAN~1~Canadian~Canada;CC~CCK~61~~Cocos (Keeling) Islands;
    CD~COD~243~Congolese~Democratic Republic of the Congo|Congo|DR Congo|DRC|Congo, Democratic Republic of the|Congo {Democratic Rep}|Congo (Kinshasa);
    CF~CAF~236~Central African~Central African Republic|Central African Rep;CG~COG~242~Congolese~Republic of the Congo|Congo|Congo (Brazzaville);
    CH~CHE~41~Swiss~Switzerland|Schweiz|Suisse|Svizzera;CI~CIV~225~Ivorian~Cote d'Ivoire|Côte d'Ivoire|Ivory Coast;CK~COK~682~~Cook Islands;
    CL~CHL~56~Chilean~Chile;CM~CMR~237~Cameroonian~Cameroon;CN~CHN~86~Chinese~China|People's Republic of China|Mainland China|PRC;
    CO~COL~57~Colombian~Colombia;CR~CRI~506~Costa Rican~Costa Rica;CU~CUB~53~Cuban~Cuba;CV~CPV~238~Cape Verdean~Cape Verde|Cabo Verde;CW~CUW~599~~Curaçao;
    CX~CXR~61~~Christmas Island;CY~CYP~357~Cypriot~Cyprus;CZ~CZE~420~Czech~Czech Republic|Czechia;
    DE~DEU~49~German~Germany|Deutschland|Allemagne|Alemania|Duitsland;DJ~DJI~253~Djiboutian~Djibouti;DK~DNK~45~Danish~Denmark|Danmark|Dänemark;
    DM~DMA~1~~Dominica;DO~DOM~1~Dominican~Dominican Republic;DZ~DZA~213~Algerian~Algeria;EC~ECU~593~Ecuadorian~Ecuador;EE~EST~372~Estonian~Estonia;
    EG~EGY~20~Egyptian~Egypt;EH~ESH~212~~Western Sahara;ER~ERI~291~Eritrean~Eritrea;ES~ESP~34~Spanish~Spain|España|Spanien|Espagne|Spanje;
    ET~ETH~251~Ethiopian~Ethiopia;FI~FIN~358~Finnish~Finland|Suomi|Finnland;FJ~FJI~679~Fijian~Fiji;FK~FLK~500~~Falkland Islands (Malvinas);
    FM~FSM~691~~Micronesia, Federated States of|Micronesia|Federated States of Micronesia;FO~FRO~298~~Faroe Islands;FR~FRA~33~French~France|Frankreich|Francia|Frankrijk;GA~GAB~241~Gabonese~Gabon;
    GB~GBR~44~British~United Kingdom|UK|Great Britain|Britain|England|Scotland|Wales|Northern Ireland|Vereinigtes Königreich|Royaume-Uni|Reino Unido|Verenigd Koninkrijk;
    GD~GRD~1~Grenadian~Grenada;GE~GEO~995~Georgian~Georgia;GF~GUF~594~~French Guiana;GG~GGY~44~~Guernsey;GH~GHA~233~Ghanaian~Ghana;GI~GIB~350~~Gibraltar;
    GL~GRL~299~~Greenland;GM~GMB~220~Gambian~Republic of The Gambia|The Gambia|Gambia;GN~GIN~224~Guinean~Guinea;GP~GLP~590~~Guadeloupe;
    GQ~GNQ~240~Equatorial Guinean~Equatorial Guinea;GR~GRC~30~Greek~Greece|Griechenland;GT~GTM~502~Guatemalan~Guatemala;GU~GUM~1~~Guam;
    GW~GNB~245~~Guinea-Bissau;GY~GUY~592~Guyanese~Guyana;HK~HKG~852~~Hong Kong|Hong Kong SAR|Hong Kong SAR China;HN~HND~504~Honduran~Honduras;
    HR~HRV~385~Croatian~Croatia;HT~HTI~509~Haitian~Haiti;HU~HUN~36~Hungarian~Hungary;ID~IDN~62~Indonesian~Indonesia;
    IE~IRL~353~Irish~Ireland|Irland|Republic of Ireland;IL~ISR~972~Israeli~Israel;IM~IMN~44~~Isle of Man;IN~IND~91~Indian~India|Indien|Bharat;
    IQ~IRQ~964~Iraqi~Iraq;IR~IRN~98~Iranian~Iran|Islamic Republic of Iran;IS~ISL~354~Icelandic~Iceland;IT~ITA~39~Italian~Italy|Italia|Italien|Italie;
    JE~JEY~44~~Jersey;JM~JAM~1~Jamaican~Jamaica;JO~JOR~962~Jordanian~Jordan;JP~JPN~81~Japanese~Japan;KE~KEN~254~Kenyan~Kenya;KG~KGZ~996~Kyrgyz~Kyrgyzstan;
    KH~KHM~855~Cambodian~Cambodia;KI~KIR~686~~Kiribati;KM~COM~269~Comorian~Comoros;KN~KNA~1~~Saint Kitts and Nevis;
    KP~PRK~850~North Korean~North Korea|Korea, North|Korea, Democratic People's Republic of|DPRK;
    KR~KOR~82~South Korean|Korean~South Korea|Korea, Republic of|Republic of Korea|Korea|Korea, South;KW~KWT~965~Kuwaiti~Kuwait;KY~CYM~1~~Cayman Islands;
    KZ~KAZ~7~Kazakh|Kazakhstani~Kazakhstan;LA~LAO~856~Lao|Laotian~Laos|Lao People's Democratic Republic;LB~LBN~961~Lebanese~Lebanon;LC~LCA~1~~Saint Lucia;
    LI~LIE~423~Liechtensteiner~Liechtenstein;LK~LKA~94~Sri Lankan~Sri Lanka;LR~LBR~231~Liberian~Liberia;LS~LSO~266~Basotho~Lesotho;
    LT~LTU~370~Lithuanian~Lithuania;LU~LUX~352~Luxembourgish|Luxembourger~Luxembourg;LV~LVA~371~Latvian~Latvia;LY~LBY~218~Libyan~Libya;
    MA~MAR~212~Moroccan~Morocco;MC~MCO~377~Monegasque~Monaco;MD~MDA~373~Moldovan~Moldova|Moldova, Republic of;ME~MNE~382~Montenegrin~Montenegro;
    MF~MAF~590~~Saint Martin (French part);MG~MDG~261~Malagasy~Madagascar;MH~MHL~692~~Marshall Islands;
    MK~MKD~389~Macedonian~The Republic of North Macedonia|North Macedonia|Macedonia;ML~MLI~223~Malian~Mali;MM~MMR~95~Burmese~Myanmar|Burma;
    MN~MNG~976~Mongolian~Mongolia;MO~MAC~853~~Macao|Macau|Macao SAR China;MP~MNP~1~~Northern Mariana Islands;MQ~MTQ~596~~Martinique;
    MR~MRT~222~Mauritanian~Mauritania;MS~MSR~1~~Montserrat;MT~MLT~356~Maltese~Malta;MU~MUS~230~Mauritian~Mauritius;MV~MDV~960~Maldivian~Maldives;
    MW~MWI~265~Malawian~Malawi;MX~MEX~52~Mexican~Mexico|México|Mexiko;MY~MYS~60~Malaysian~Malaysia;MZ~MOZ~258~Mozambican~Mozambique;
    NA~NAM~264~Namibian~Namibia;NC~NCL~687~~New Caledonia;NE~NER~227~Nigerien~Niger;NF~NFK~672~~Norfolk Island;NG~NGA~234~Nigerian~Nigeria;
    NI~NIC~505~Nicaraguan~Nicaragua;
    NL~NLD~31~Dutch~Netherlands|The Netherlands|Netherlands (Kingdom of the)|Holland|Nederland|Niederlande|Pays-Bas|Países Bajos;
    NO~NOR~47~Norwegian~Norway|Norge|Norwegen;NP~NPL~977~Nepali|Nepalese~Nepal;NR~NRU~674~~Nauru;NU~NIU~683~~Niue;NZ~NZL~64~New Zealander~New Zealand;
    OM~OMN~968~Omani~Oman;PA~PAN~507~Panamanian~Panama;PE~PER~51~Peruvian~Peru;PF~PYF~689~~French Polynesia;PG~PNG~675~Papua New Guinean~Papua New Guinea;
    PH~PHL~63~Filipino~Philippines;PK~PAK~92~Pakistani~Pakistan;PL~POL~48~Polish~Poland|Polska|Polen;PM~SPM~508~~Saint Pierre and Miquelon;
    PN~PCN~~~Pitcairn|Pitcairn Islands;PR~PRI~1~Puerto Rican~Puerto Rico;PS~PSE~970~Palestinian~Palestine|State of Palestine|Palestine State|Palestinian Territories;
    PT~PRT~351~Portuguese~Portugal;PW~PLW~680~~Palau;PY~PRY~595~Paraguayan~Paraguay;QA~QAT~974~Qatari~Qatar;RE~REU~262~~Reunion;RO~ROU~40~Romanian~Romania;
    RS~SRB~381~Serbian~Serbia;RU~RUS~7~Russian~Russia|Russian Federation;RW~RWA~250~Rwandan~Rwanda;SA~SAU~966~Saudi|Saudi Arabian~Saudi Arabia;
    SB~SLB~677~~Solomon Islands;SC~SYC~248~Seychellois~Seychelles;SD~SDN~249~Sudanese~Sudan;SE~SWE~46~Swedish~Sweden|Sverige|Schweden;
    SG~SGP~65~Singaporean~Singapore;SH~SHN~290~~Saint Helena|Saint Helena, Ascension and Tristan da Cunha;SI~SVN~386~Slovenian|Slovene~Slovenia;SJ~SJM~47~~Svalbard and Jan Mayen;
    SK~SVK~421~Slovak|Slovakian~Slovakia;SL~SLE~232~Sierra Leonean~Sierra Leone;SM~SMR~378~~San Marino;SN~SEN~221~Senegalese~Senegal;
    SO~SOM~252~Somali~Somalia;SR~SUR~597~Surinamese~Suriname;SS~SSD~211~South Sudanese~South Sudan;ST~STP~239~~Sao Tome and Principe;
    SV~SLV~503~Salvadoran~El Salvador;SX~SXM~1~~Sint Maarten (Dutch part);SY~SYR~963~Syrian~Syria|Syrian Arab Republic;SZ~SWZ~268~Swazi~Eswatini|Swaziland;
    TC~TCA~1~~Turks and Caicos Islands;TD~TCD~235~Chadian~Chad;TG~TGO~228~Togolese~Togo;TH~THA~66~Thai~Thailand;TJ~TJK~992~Tajik~Tajikistan;
    TK~TKL~690~~Tokelau;TL~TLS~670~~Timor-Leste|East Timor;TM~TKM~993~Turkmen~Turkmenistan;TN~TUN~216~Tunisian~Tunisia;TO~TON~676~~Tonga;
    TR~TUR~90~Turkish~Turkey|Türkiye;TT~TTO~1~Trinidadian~Trinidad and Tobago;TV~TUV~688~~Tuvalu;TW~TWN~886~Taiwanese~Taiwan|Taiwan, Province of China;
    TZ~TZA~255~Tanzanian~Tanzania|United Republic of Tanzania;UA~UKR~380~Ukrainian~Ukraine;UG~UGA~256~Ugandan~Uganda;
    US~USA~1~American~United States|United States of America|America|The United States|Estados Unidos|Etats-Unis|Vereinigte Staaten;
    UY~URY~598~Uruguayan~Uruguay;UZ~UZB~998~Uzbek~Uzbekistan;VA~VAT~39~~Holy See (Vatican City State)|Vatican City|Holy See|Vatican City (Holy See)|Vatican City State;VC~VCT~1~~Saint Vincent and the Grenadines;
    VE~VEN~58~Venezuelan~Venezuela;VG~VGB~1~~Virgin Islands, British|British Virgin Islands;VI~VIR~1~~Virgin Islands, U.S.|US Virgin Islands|United States Virgin Islands|Virgin Islands;
    UM~UMI~~~United States Minor Outlying Islands|US Minor Outlying Islands;VN~VNM~84~Vietnamese~Vietnam;VU~VUT~678~~Vanuatu;
    WF~WLF~681~~Wallis and Futuna;WS~WSM~685~~Samoa;XK~XKK~383~~Kosovo;YE~YEM~967~Yemeni~Yemen;YT~MYT~262~~Mayotte;ZA~ZAF~27~South African~South Africa;
    ZM~ZMB~260~Zambian~Zambia;ZW~ZWE~263~Zimbabwean~Zimbabwe;
    GS~SGS~500~~South Georgia and the South Sandwich Islands;IO~IOT~246~~British Indian Ocean Territory;AQ~ATA~672~~Antarctica;BV~BVT~47~~Bouvet Island;
    TF~ATF~262~~French Southern Territories;HM~HMD~672~~Heard Island and McDonald Islands`;

  /** code~name~UTC offset group, per country. */
  const STATE_TABLE = {
    US: 'AL~Alabama~C;AK~Alaska~AK;AZ~Arizona~M;AR~Arkansas~C;CA~California~P;CO~Colorado~M;CT~Connecticut~E;DE~Delaware~E;DC~District of Columbia~E;FL~Florida~E;GA~Georgia~E;HI~Hawaii~HI;ID~Idaho~M;IL~Illinois~C;IN~Indiana~E;IA~Iowa~C;KS~Kansas~C;KY~Kentucky~E;LA~Louisiana~C;ME~Maine~E;MD~Maryland~E;MA~Massachusetts~E;MI~Michigan~E;MN~Minnesota~C;MS~Mississippi~C;MO~Missouri~C;MT~Montana~M;NE~Nebraska~C;NV~Nevada~P;NH~New Hampshire~E;NJ~New Jersey~E;NM~New Mexico~M;NY~New York~E;NC~North Carolina~E;ND~North Dakota~C;OH~Ohio~E;OK~Oklahoma~C;OR~Oregon~P;PA~Pennsylvania~E;RI~Rhode Island~E;SC~South Carolina~E;SD~South Dakota~C;TN~Tennessee~C;TX~Texas~C;UT~Utah~M;VT~Vermont~E;VA~Virginia~E;WA~Washington~P;WV~West Virginia~E;WI~Wisconsin~C;WY~Wyoming~M;PR~Puerto Rico~AT',
    CA: 'AB~Alberta~M;BC~British Columbia~P;MB~Manitoba~C;NB~New Brunswick~AT;NL~Newfoundland and Labrador~N;NS~Nova Scotia~AT;NT~Northwest Territories~M;NU~Nunavut~E;ON~Ontario~E;PE~Prince Edward Island~AT;QC~Quebec~E;SK~Saskatchewan~C;YT~Yukon~M',
    AU: 'NSW~New South Wales~;VIC~Victoria~;QLD~Queensland~;WA~Western Australia~;SA~South Australia~;TAS~Tasmania~;ACT~Australian Capital Territory~;NT~Northern Territory~',
  };

  /** country/state~city|other names. Cities employers name in "are you based in…" questions. */
  const CITY_TABLE = `
    US/CA~San Francisco|SF|Bay Area|San Francisco Bay Area|Silicon Valley|South San Francisco|Oakland|Berkeley|San Jose|Palo Alto|Mountain View|Menlo Park|San Mateo|Redwood City|Sunnyvale|Santa Clara|Cupertino|Fremont|Burlingame|Foster City;
    US/CA~Los Angeles|Santa Monica|Culver City|Pasadena|Long Beach|Burbank|Hawthorne|El Segundo;US/CA~San Diego|Carlsbad;US/CA~Irvine|Orange County;US/CA~Sacramento;
    US/WA~Seattle|Bellevue|Redmond|Kirkland;US/OR~Portland;US/NY~New York City|NYC|New York|Manhattan|Brooklyn|Queens;US/NJ~Jersey City|Newark|Hoboken;US/MA~Boston|Cambridge|Somerville|Waltham;
    US/IL~Chicago;US/TX~Austin;US/TX~Dallas|Fort Worth|Plano|Irving|Frisco;US/TX~Houston;US/TX~San Antonio;US/CO~Denver|Boulder;US/AZ~Phoenix|Scottsdale|Tempe;US/GA~Atlanta|Alpharetta;US/FL~Miami|Fort Lauderdale;US/FL~Tampa;US/FL~Orlando;US/FL~Jacksonville;
    US/NC~Charlotte;US/NC~Raleigh|Durham;US/TN~Nashville;US/TN~Memphis;US/PA~Philadelphia;US/PA~Pittsburgh;US/DC~Washington DC|Washington D.C.|Washington, D.C.|Washington, DC;US/VA~Arlington|Reston|McLean|Alexandria|Richmond;US/MD~Baltimore|Bethesda;
    US/MI~Detroit|Ann Arbor;US/OH~Columbus;US/OH~Cincinnati;US/OH~Cleveland;US/IN~Indianapolis;US/MN~Minneapolis|Saint Paul|St. Paul;US/MO~St. Louis|Saint Louis;US/MO~Kansas City;US/UT~Salt Lake City|Lehi|Provo;US/NV~Las Vegas;US/NV~Reno;US/WI~Milwaukee|Madison;US/LA~New Orleans;US/NE~Omaha;US/KY~Louisville;US/OK~Oklahoma City;US/NM~Albuquerque;US/HI~Honolulu;
    CA/ON~Toronto|Greater Toronto Area|GTA|Waterloo|Kitchener|Mississauga;CA/ON~Ottawa;CA/BC~Vancouver;CA/QC~Montreal|Montréal;CA/AB~Calgary;CA/AB~Edmonton;
    GB~London;GB~Manchester;GB~Edinburgh;GB~Glasgow;GB~Birmingham;GB~Bristol;GB~Leeds;GB~Belfast;IE~Dublin;IE~Cork;
    DE~Berlin;DE~Munich|München;DE~Hamburg;DE~Frankfurt|Frankfurt am Main;DE~Cologne|Köln|Düsseldorf|Dusseldorf;DE~Stuttgart;DE~Leipzig;FR~Paris;FR~Lyon;NL~Amsterdam;NL~Rotterdam;NL~Utrecht;NL~Eindhoven;NL~The Hague|Den Haag;BE~Brussels|Bruxelles;BE~Antwerp;
    ES~Madrid;ES~Barcelona;ES~Valencia;PT~Lisbon|Lisboa;PT~Porto;IT~Milan|Milano;IT~Rome|Roma;CH~Zurich|Zürich;CH~Geneva;AT~Vienna|Wien;CZ~Prague|Praha;PL~Warsaw|Warszawa;PL~Krakow|Kraków;PL~Wroclaw|Wrocław;HU~Budapest;RO~Bucharest;GR~Athens;BG~Sofia;RS~Belgrade;HR~Zagreb;
    SE~Stockholm;SE~Gothenburg;DK~Copenhagen;NO~Oslo;FI~Helsinki;EE~Tallinn;LV~Riga;LT~Vilnius;UA~Kyiv|Kiev;TR~Istanbul;IL~Tel Aviv;AE~Dubai;AE~Abu Dhabi;SA~Riyadh;QA~Doha;EG~Cairo;NG~Lagos;KE~Nairobi;ZA~Cape Town;ZA~Johannesburg;
    PK~Karachi;PK~Lahore;PK~Islamabad|Rawalpindi;IN~Bangalore|Bengaluru;IN~Hyderabad;IN~Mumbai;IN~Delhi|New Delhi|Gurgaon|Gurugram|Noida;IN~Pune;IN~Chennai;IN~Kolkata;BD~Dhaka;LK~Colombo;SG~Singapore;MY~Kuala Lumpur;TH~Bangkok;ID~Jakarta;PH~Manila|Metro Manila|Makati|Taguig;VN~Ho Chi Minh City;VN~Hanoi;HK~Hong Kong;
    CN~Shanghai;CN~Beijing;CN~Shenzhen;TW~Taipei;KR~Seoul;JP~Tokyo;JP~Osaka;AU~Sydney;AU~Melbourne;AU~Brisbane;AU~Perth;NZ~Auckland;NZ~Wellington;BR~São Paulo|Sao Paulo;BR~Rio de Janeiro;MX~Mexico City|CDMX;MX~Guadalajara;MX~Monterrey;CO~Bogotá|Bogota;CO~Medellín|Medellin;AR~Buenos Aires;CL~Santiago;PE~Lima`;

  /** Groups of countries employers hire in. */
  const EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE';
  const EUROPE = `${EU} GB CH NO IS LI AL AD BA BY FO GI GG IM JE MC MD ME MK RS SM UA VA XK`;
  const MIDDLE_EAST = 'AE BH IL IQ IR JO KW LB OM PS QA SA SY TR YE';
  const AFRICA = 'DZ AO BJ BW BF BI CM CV CF TD KM CD CG CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW';
  const SOUTH_AMERICA = 'AR BO BR CL CO EC GF GY PE PY SR UY VE';
  const CENTRAL_AMERICA = 'BZ CR SV GT HN NI PA CU DO HT JM PR TT BB BS';
  const ASIA = 'AF BD BT BN KH CN HK IN ID JP KZ KG LA MO MY MV MN MM NP KP PK PH SG KR LK TW TJ TH TL TM UZ VN';
  const REGION_TABLE = [
    ['EU|European Union|EEA|European Economic Area|Schengen', EU], ['Europe', EUROPE], ['EMEA|Europe, Middle East and Africa', `${EUROPE} ${MIDDLE_EAST} ${AFRICA}`],
    ['Middle East', `${MIDDLE_EAST} EG`], ['MENA', `${MIDDLE_EAST} EG DZ LY MA TN`], ['GCC', 'AE BH KW OM QA SA'], ['Africa', AFRICA],
    ['Asia', `${ASIA} ${MIDDLE_EAST}`], ['APAC|Asia Pacific|Asia Pac', `${ASIA} AU NZ FJ PG`], ['Oceania', 'AU NZ FJ PG'], ['ANZ', 'AU NZ'],
    ['North America', 'US CA MX'], ['LATAM|Latin America', `MX ${CENTRAL_AMERICA} ${SOUTH_AMERICA}`], ['South America', SOUTH_AMERICA], ['Central America', CENTRAL_AMERICA],
    ['Americas|The Americas|AMER|NAMER', `US CA MX ${CENTRAL_AMERICA} ${SOUTH_AMERICA}`], ['DACH', 'DE AT CH'], ['Benelux', 'BE NL LU'], ['Nordics|Scandinavia', 'SE NO DK FI IS'], ['UKI|UK&I', 'GB IE'],
  ];

  /** Metro areas that spill over a state line: living in one of these states neither proves nor rules out living nearby. */
  const SPILLOVER = {
    'New York City': 'NJ CT PA', 'Jersey City': 'NY', 'Washington DC': 'VA MD', Arlington: 'DC MD', Baltimore: 'DC VA', Philadelphia: 'NJ DE', Boston: 'NH RI', Chicago: 'IN WI',
    'St. Louis': 'IL', 'Kansas City': 'KS', Cincinnati: 'KY IN', Portland: 'WA', Memphis: 'MS AR', Charlotte: 'SC', Minneapolis: 'WI',
  };

  /** Lower-case, accents removed, single spaces; "U.S." → "us". */
  const fold = (s) => String(s ?? '').replace(/\b(?:[A-Za-z]\.){2,}/g, (m) => m.replace(/\./g, '')).normalize('NFKD').replace(/\p{M}+/gu, '')
    .replace(/ß/g, 'ss').replace(/ø/gi, 'o').replace(/ł/gi, 'l').replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').toLowerCase().trim();

  const countries = COUNTRY_TABLE.trim().split(/;\s*/).filter(Boolean).map((r) => {
    const [iso2, iso3, dial, nationality, names] = r.trim().split('~');
    return { iso2, iso3, dial, nationalities: nationality ? nationality.split('|') : [], names: names.split('|') };
  });
  const byIso = new Map(countries.map((c) => [c.iso2, c]));
  /** A name and the short ways to write it: "Trinidad & Tobago", "St. Lucia", "Tanzania, United Republic of". */
  const spellings = (name) => {
    const t = fold(name), turned = /^([^,(]+), (.+ of(?: the)?)$/.exec(name), of = /^((?:the )?(?:[a-z]+ )*(?:republic|state|states|kingdom) of(?: the)?) (.+)$/.exec(t);
    const all = [t, turned && fold(`${turned[2]} ${turned[1]}`), of && `${of[2]} ${of[1]}`].filter(Boolean);
    return [...new Set(all.flatMap((x) => [x, x.replace(/ and /g, ' ')]).flatMap((x) => [x, x.replace(/^saint /, 'st ')]))];
  };
  const byName = new Map();
  for (const c of countries) for (const n of [...c.names.flatMap(spellings), c.iso2, c.iso3].map(fold)) if (n && !byName.has(n)) byName.set(n, c);

  const states = Object.entries(STATE_TABLE).flatMap(([country, list]) => list.split(';').map((r) => { const [code, name, zone] = r.split('~'); return { country, code, name, zone }; }));
  const cities = CITY_TABLE.trim().split(/;\s*/).filter(Boolean).map((r) => {
    const [where, names] = r.trim().split('~');
    const [country, state = ''] = where.split('/');
    return { country, state, names: names.split('|') };
  });

  /** "Pakistan" / "PK" / "Islamic…" → country record, or null. */
  const country = (text) => byName.get(fold(text).replace(/^the /, '')) ?? byName.get(fold(text)) ?? null;

  /** "American" / "Pakistani" → country record, or null. */
  const byNationality = new Map(countries.flatMap((c) => c.nationalities.map((n) => [fold(n), c])));
  const nationality = (text) => byNationality.get(fold(text).replace(/ (citizen|national)$/, '')) ?? null;

  const demonyms = new Map(DEMONYM_TABLE.trim().split(/;\s*/).filter(Boolean).map((r) => { const [iso2, starts] = r.split('~'); return [iso2, new RegExp(`^(?:${starts})[a-z]*(?: (?:in|r))?$`)]; }));
  /** Is somebody "American", "Amerikanisch" or "Américaine" from this country? */
  const isNational = (text, iso2) => nationality(text)?.iso2 === iso2 || !!byIso.get(iso2)?.nationalities.some((n) => fold(n) === fold(text)) || !!demonyms.get(iso2)?.test(fold(text).replace(/\W+/g, ' ').trim());

  /** "TX" / "Texas" / "US-TX" → state record (looked up within `iso2` when given). */
  function state(text, iso2) {
    const t = fold(text).replace(/^(us|usa|ca|canada|united states) (?=\w)/, '');
    if (!t) return null;
    const pool = iso2 ? states.filter((s) => s.country === iso2) : states;
    return pool.find((s) => fold(s.name) === t) ?? pool.find((s) => s.code.toLowerCase() === t) ?? null;
  }

  /** A name anywhere in the text, as whole words. */
  const mentions = (folded, name) => ` ${folded} `.includes(` ${name} `);
  const NAMES = [
    ...countries.flatMap((c) => [...new Set(c.names.flatMap(spellings))].map((key) => ({ kind: 'country', key, country: c.iso2 }))),
    ...states.map((s) => ({ kind: 'state', key: fold(s.name), country: s.country, state: s.code })),
    ...cities.flatMap((c) => c.names.map((n) => ({ kind: 'city', key: fold(n), country: c.country, state: c.state, metro: c.names[0] }))),
    ...REGION_TABLE.flatMap(([names, members]) => names.split('|').map((n) => ({ kind: 'region', key: fold(n), members: new Set(members.split(' ')) }))),
  ].filter((n) => n.key.length > 1).sort((a, b) => b.key.length - a.key.length);

  /** Are two names one place ("Columbus, Ohio", "United States - Texas", "Austin (Texas)")? Nothing but punctuation stands between them. */
  function joinedIn(text) {
    const flat = String(text ?? '').normalize('NFKD').replace(/\p{M}+/gu, '').replace(/['’.]/g, '').toLowerCase();
    const rx = (key) => key.split(' ').join('[^\\p{L}\\p{N}]+');
    return (x, y) => new RegExp(`(?<![\\p{L}\\p{N}])${rx(x)}(?:[\\s,–—-]+${rx(y)}(?![\\p{L}\\p{N}])|\\s*\\(${rx(y)}\\))`, 'u').test(flat);
  }
  /**
   * Every place a text names: countries, states and major cities, longest names
   * first, so "New Mexico" is not read as Mexico. Two-letter codes count only
   * when written in capitals ("Austin, TX", "US"), never as words ("in", "or").
   */
  function find(text) {
    const all = namedIn(text), joined = joinedIn(text);
    // "Austin, Minnesota" is not the well-known Austin.
    const out = all.filter((p) => { const said = p.kind === 'city' ? all.filter((s) => s.kind === 'state' && s.key !== p.key && joined(p.key, s.key)) : []; return !said.length || said.some((s) => s.country === p.country && s.state === p.state); });
    // "Denver, CO" is one place: a state that only locates a city named with it says nothing more.
    return out.filter((p) => !(p.kind === 'state' && out.some((c) => c.kind === 'city' && c.country === p.country && c.state === p.state && c.key !== p.key)));
  }
  function namedIn(text) {
    const raw = String(text ?? '');
    let left = ` ${fold(raw)} `;
    const out = [];
    const taken = new Set();
    for (const n of NAMES) {
      if (!taken.has(n.key) && !left.includes(` ${n.key} `)) continue;
      out.push(n); // the same name can be two places (Georgia): keep both readings
      if (!taken.has(n.key)) { taken.add(n.key); left = left.split(` ${n.key} `).join('  '); }
    }
    for (const m of raw.matchAll(/(?<![\p{L}\p{N}])(U\.?S\.?A?\.?|U\.?K\.?|UAE|[A-Z]{2})(?![\p{L}\p{N}])/gu)) {
      const code = m[1].replace(/\./g, '');
      const iso2 = { US: 'US', USA: 'US', UK: 'GB', UAE: 'AE' }[code];
      if (iso2) {
        const partOfName = out.some((p) => ` ${p.key} `.includes(` ${code.toLowerCase()} `)); // "Virgin Islands (U.S.)"
        if (!partOfName && !out.some((p) => p.kind === 'country' && p.country === iso2)) out.push({ kind: 'country', key: code.toLowerCase(), country: iso2 });
      } else {
        // "Denver, CO": a code counts only right after a comma. "Pune, IN", "Toronto, ON, CA": it is the country when the city in front lies there.
        const before = raw.slice(0, m.index);
        if (!/,\s*$/.test(before)) continue;
        const chain = before.split(/[;|/•\n]/).pop().split(',').map(fold).filter(Boolean), front = (kind, test) => out.some((p) => p.kind === kind && test(p) && chain.some((part) => mentions(part, p.key)));
        const s = states.find((x) => x.code === code && x.country !== 'AU'), key = code.toLowerCase();
        const inState = s && front('city', (p) => p.country === s.country && p.state === s.state && p.state === s.code), abroad = byIso.has(code) && front('city', (p) => p.country === code);
        if (s && !(abroad && !inState)) out.push({ kind: 'state', key, country: s.country, state: s.code });
        if ((abroad && !inState) || (byIso.has(code) && out.some((p) => p.kind === 'state' && p.country === code && p.key === chain.at(-1)))) out.push({ kind: 'country', key, country: code }); // "Ontario, CA" may be either
      }
    }
    return settled(out, raw);
  }
  /** Names that are two places ("Georgia"), and countries that are a town ("Lebanon, PA"): what stands around them tells which is meant. */
  function settled(found, raw) {
    const lands = found.filter((p) => p.kind === 'country');
    if (!lands.length) return found;
    const joined = joinedIn(raw), flat = flatOf(raw);
    const towns = new Set(lands.filter((c) => found.some((s) => s.kind === 'state' && s.country !== c.country && s.key !== c.key && joined(c.key, s.key) && new RegExp(`${spelled(c)}\\s*,\\s*${spelled(s)}(?![\\p{L}\\p{N}])(?!\\s*(?:,(?!\\s*(?:US|USA|United States)\\b)|/|&|(?:or|and)\\b))`, 'iu').test(flat))).map((c) => c.key));
    const out = found.filter((p) => !(p.kind === 'country' && towns.has(p.key)));
    const twice = new Set(out.filter((p) => p.kind === 'state' && out.some((q) => q.kind === 'country' && q.key === p.key && q.country !== p.country)).map((p) => p.key));
    if (!twice.size) return out;
    const others = out.filter((p) => !twice.has(p.key));
    const beside = (key) => new Set(others.filter((o) => o.kind === 'country' && (joined(key, o.key) || joined(o.key, key))).map((o) => o.country));
    const meant = (p) => { // of the two places called p.key, is it this one? null: nothing tells
      const near = beside(p.key), lies = near.size ? near : new Set(others.map((o) => o.country));
      const state = out.find((q) => q.key === p.key && q.kind === 'state');
      if (lies.has(state.country)) return p === state;
      return others.some((o) => o.kind === 'country') ? p.kind === 'country' : null;
    };
    return out.filter((p) => !twice.has(p.key) || meant(p) !== false);
  }

  // ── A state or country that only says where a town lies ──

  /** The text as written, without accents, apostrophes and dots. */
  const flatOf = (text) => String(text ?? '').normalize('NFKD').replace(/\p{M}+/gu, '').replace(/['’.]/g, '');
  /** A found place as a piece of a pattern for flatOf(); codes only in capitals. */
  const codeOf = (p) => /^(?:code )?([a-z]{2})$/i.exec(p.key)?.[1].toUpperCase();
  const spelled = (p) => codeOf(p) ?? p.key.split(' ').join('[^\\p{L}\\p{N}]+');
  const CAPITALS = '\\p{Lu}[\\p{L}-]*(?: (?:\\p{Lu}[\\p{L}-]*|of|de|la|del|du|des)){0,4}';
  const IN_FRONT = [
    new RegExp(`(?:^|[^\\p{L}\\p{N}-])(${CAPITALS})\\s*[,(]\\s*$`, 'u'), // "Lubbock, Texas"
    /(?:^|\s)(?:in|near|around|of|to|from|at|outside|by)\s+(?:the\s+)?(?:greater\s+)?((?:[\p{L}-]+\s+){0,2}[\p{L}-]+)\s*,\s*$/iu, // "near waco, texas"
    new RegExp(`(?:^|\\s)(?:in|near|around|of|to|from|at|outside|by)\\s+(?:the\\s+)?(\\p{Lu}[\\p{L}-]*(?: \\p{Lu}[\\p{L}-]*){0,3})\\s+$`, 'u'), // "near Fort Hood Texas"
  ];
  const BEHIND = new RegExp(`^\\s*[-–—/]\\s*(${CAPITALS})`, 'u'), BEHIND_LAND = new RegExp(`^\\s*,\\s*(${CAPITALS})\\s*$`, 'u'); // "TX-Lubbock"; "US, TX, Lubbock"
  const LAND_FIRST = /(?:^|[^\p{L}])(?:USA?|United States(?: of America)?|Canada|CA)\s*[,-]\s*$/u;
  const NO_TOWN = /^(?:(?:fully |100 )?remote|hybrid|on ?site|in ?person|anywhere|elsewhere|yes|no|other|either|both|states?|country|locations?|usa|(?:the )?following.*|.*\b(?:states|countries|locations)|continental|contiguous|mainland|lower|greater|metro|metropolitan|state|commonwealth|republic|kingdom)$/;
  /** "Lubbock, Texas", "Paris, TX", "near Fort Hood Texas", "US-TX-Lubbock". A list ("Texas, Oklahoma") is something else. */
  function onlyLocates(p, flat, address, all) {
    const spots = (q) => [...flat.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${spelled(q)}(?![\\p{L}\\p{N}])`, codeOf(q) ? 'gu' : 'giu'))];
    const longer = all.filter((q) => q.key !== p.key && mentions(q.key, p.key)).flatMap(spots); // the "Kansas" of "Kansas City"
    const at = spots(p).filter((m) => !longer.some((l) => m.index >= l.index && m.index < l.index + l[0].length));
    return at.length > 0 && at.every((m) => {
      const before = flat.slice(0, m.index), after = flat.slice(m.index + m[0].length);
      const names = [...IN_FRONT.map((rx) => rx.exec(before)?.[1]), BEHIND.exec(after)?.[1], LAND_FIRST.test(before) ? BEHIND_LAND.exec(after)?.[1] : ''].filter(Boolean);
      return names.some((name) => isTown(name, p, address));
    });
  }
  function isTown(name, p, address) {
    const t = fold(name);
    if (!t || NO_TOWN.test(t) || t === address.stateName || byIso.has(name) || states.some((s) => s.code === name)) return false;
    if (NAMES.some((n) => n.key === t && (n.kind === 'state' || n.kind === 'region' || (n.kind === 'country' && (p.kind === 'country' || n.country === p.country))))) return false;
    return !NAMES.some((n) => n.kind === 'city' && n.country === p.country && (!p.state || !n.state || n.state === p.state) && mentions(t, n.key)); // "Downtown Houston, Texas": the city decides
  }

  /** An address from the profile, resolved to codes. */
  function resolveAddress(address) {
    const c = country(address?.country);
    const s = state(address?.state, c?.iso2) ?? (c ? null : state(address?.state));
    return { iso2: c?.iso2 ?? s?.country ?? '', state: s?.code ?? '', stateName: fold(address?.state), city: fold(address?.city) };
  }

  /** Two-letter codes that are also ordinary words: only a place when written after a comma. */
  const WORDY_CODES = new Set(['IN', 'OR', 'ME', 'HI', 'OK', 'AI', 'IT', 'HR', 'PM', 'VP', 'US']);
  /** "LA or NY": bare codes, as people write them in a list of places. */
  function bareCodes(text) {
    const raw = String(text ?? '');
    if (!/[a-z]/.test(raw)) return []; // ALL CAPS: can't tell codes from words
    const out = [];
    for (const [code] of raw.matchAll(/(?<![\p{L}\p{N}.])[A-Z]{2}(?![\p{L}\p{N}])/gu)) {
      if (WORDY_CODES.has(code)) continue;
      for (const s of states) if (s.code === code && s.country !== 'AU') out.push({ kind: 'state', key: `code ${code}`, country: s.country, state: s.code });
      if (code === 'LA') out.push({ kind: 'city', key: 'code LA', country: 'US', state: 'CA', metro: 'Los Angeles' });
    }
    return out;
  }

  /**
   * Is the address inside (one of) the places the text names?
   * true / false, or null when that can't be told: no place we know is named,
   * the name fits two places and only one of them is right, or the address is a
   * town we don't know in the same state (it may well be a suburb).
   */
  /** A city whose commuters also live across the state line: New York for New Jersey. */
  const spills = (p, a) => p.kind === 'city' && p.country === a.iso2 && (SPILLOVER[p.metro] ?? '').split(' ').includes(a.state);
  function nextDoor(address, text) {
    const a = resolveAddress(address);
    return find(text).some((p) => spills(p, a));
  }

  function isWithin(address, text) {
    text = String(text ?? '').replace(/,\s*[\p{L} .'’-]{2,30}\b(?:County|Parish|Borough)\s*(?=,)/giu, ''); // "Austin, Mower County, Minnesota": the state is what tells
    const a = resolveAddress(address);
    if (!a.iso2 && !a.city) return null;
    const all = namedIn(text), joined = joinedIn(text), flat = flatOf(text);
    const mine = (c) => c.country === a.iso2 && (!c.state || !a.state || c.state === a.state);
    const namesakes = cities.filter((c) => c.names.some((n) => fold(n) === a.city));
    const home = namesakes.find(mine);
    if (a.city.length > 2 && mentions(fold(text), a.city)) {
      // My town, or another one of that name? The state or country right after it tells.
      const said = all.filter((p) => (p.kind === 'state' || p.kind === 'country') && p.key !== a.city && joined(a.city, p.key));
      const here = (p) => !a.iso2 || (p.country === a.iso2 && (p.kind === 'country' || !(a.state || a.stateName) || p.state === a.state || p.key === a.stateName));
      if (said.length ? said.some(here) : !a.iso2 || home || !namesakes.length) return true;
      if (!said.length) return null;
    }
    const verdict = (p) => {
      if (!a.iso2) return null;
      if (p.kind === 'region') return p.members.has(a.iso2);
      if (p.country !== a.iso2) return false;
      if (p.kind === 'country') return onlyLocates(p, flat, a, all) ? null : true;
      const myState = a.state || a.stateName;
      if (p.kind === 'state') return !myState ? null : p.state === a.state || p.key === a.stateName ? (onlyLocates(p, flat, a, all) ? null : true) : false; // in Austin, "Lubbock, Texas" is not home
      if (home && home.names[0] === p.metro && home.state === p.state) return true;
      if (myState && p.state && p.state !== a.state) return spills(p, a) ? null : false;
      return home ? false : null;
    };
    const readings = new Map(); // one name can be two places (Georgia, New York): they must agree
    // "California, United States" is California: the country only says where that is.
    const found = find(text).filter((p) => p.kind !== 'country' || all.some((q) => q.key === p.key && q.kind !== p.kind) || !all.some((q) => (q.kind === 'state' || q.kind === 'city') && q.country === p.country && q.key !== p.key && (joined(q.key, p.key) || joined(p.key, q.key))));
    // "Dallas/Houston, TX": the code only says where those cities are.
    // "Toronto, CA": that code has been read as the country.
    const codes = bareCodes(text).filter((c) => !found.some((p) => p.kind === 'city' && p.country === c.country && p.state === c.state) && !all.some((p) => p.kind === 'country' && `code ${p.key.toUpperCase()}` === c.key));
    for (const p of [...found, ...codes]) readings.set(p.key, [...(readings.get(p.key) ?? []), { own: p.country === a.iso2, v: verdict(p) }]);
    const agreed = (list) => (list.every((x) => x.v === list[0].v) ? list[0].v : null);
    // "Georgia" alone: people are asked about the one in their own country.
    const verdicts = [...readings.values()].map((list) => { const own = list.filter((x) => x.own); return agreed(own.length && own[0].v != null && own.length < list.length && !/^[a-z]{2}$|^code /.test([...readings].find(([, l]) => l === list)[0]) ? own : list); });
    if (verdicts.includes(true)) return true;
    return verdicts.length && !verdicts.includes(null) ? false : null;
  }

  const ZONES = { E: ['EST', 'Eastern'], C: ['CST', 'Central'], M: ['MST', 'Mountain'], P: ['PST', 'Pacific'], AK: ['AKST', 'Alaska'], HI: ['HST', 'Hawaii'], AT: ['AST', 'Atlantic'], N: ['NST', 'Newfoundland'] };
  /** ["CST", "Central"] for Texas; null outside the US and Canada. */
  function timeZone(address) {
    const a = resolveAddress(address);
    return ZONES[states.find((s) => s.country === a.iso2 && s.code === a.state)?.zone] ?? null;
  }

  /** Country a bare dial code most likely means when several share it. */
  const DIAL_OWNER = { 1: 'US', 7: 'RU', 39: 'IT', 44: 'GB', 47: 'NO', 61: 'AU', 64: 'NZ', 212: 'MA', 262: 'RE', 358: 'FI', 590: 'GP', 599: 'CW' };
  function countryOfDial(code) {
    const d = String(code ?? '').replace(/\D/g, '');
    if (!d) return null;
    return byIso.get(DIAL_OWNER[d]) ?? countries.find((c) => c.dial === d) ?? null;
  }

  globalThis.HasanifyPlaces = Object.freeze({ fold, country, nationality, isNational, state, find, isWithin, nextDoor, resolveAddress, timeZone, countryOfDial, byIso: (iso2) => byIso.get(iso2) ?? null });
})();

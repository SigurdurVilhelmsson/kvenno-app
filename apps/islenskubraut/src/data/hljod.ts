// AUTO-GENERATED FILE — DO NOT EDIT BY HAND.
//
// Source:     content/islenskubraut/
// Regenerate: pnpm islenskubraut:build
//
// Edit the YAML, not this file. A test fails if this file drifts from it.

/** A recording of a text on the card, in `public/hljod/`. */
export interface Hljod {
  file: string;
  /** A person has listened to it and agrees. */
  approved: boolean;
  /** A teacher heard it as wrong (`rangt`): it never plays for students, drafts live or not. */
  rejected?: boolean;
  /**
   * The version of its audio, put in its address (`?v=`), so a browser fetches a recording made
   * again rather than replaying a copy it kept of the old one.
   */
  v?: string;
}

/** The voice the clips were made with, credited wherever they play. */
export const HLJOD_VOICE =
  'Talrómur, rödd C (Háskólinn í Reykjavík, Language and Voice Lab), FastSpeech2, CC BY 4.0; raddkóðari Talrómur 1+2 Style MelGAN, Apache 2.0';

export const hljod: Record<string, Hljod> = {
  gæludýr: {
    file: 'f941ea55c17c5822.mp3',
    approved: false,
    v: 'b39bcc495dff',
  },
  'villt dýr': {
    file: '7d64500908952a58.mp3',
    approved: false,
    v: 'f2d122001baf',
  },
  'húsdýr (búfénaður)': {
    file: '077ccd8b03c35104.mp3',
    approved: false,
    v: '3aa193dd4661',
  },
  spendýr: {
    file: '564bb810e05e9fe7.mp3',
    approved: false,
    v: '89edf933c955',
  },
  fugl: {
    file: '9f8d083bbd0ddf65.mp3',
    approved: false,
    v: '44386cf0d6d5',
  },
  fiskur: {
    file: '4779cb4cab848560.mp3',
    approved: false,
    v: 'd610f497d734',
  },
  skriðdýr: {
    file: '5ede3657524f9663.mp3',
    approved: false,
    v: '7770654e9a85',
  },
  froskdýr: {
    file: 'dd458c582acf5999.mp3',
    approved: false,
    v: '468f5fa4bfd7',
  },
  skordýr: {
    file: '053e16fdcb8b7a10.mp3',
    approved: false,
    v: 'c755ed14f3ad',
  },
  'á landi': {
    file: '95187acd994d2e4c.mp3',
    approved: false,
    v: '336a03dfa525',
  },
  'í vatni': {
    file: 'b678eff2922b2776.mp3',
    approved: false,
    v: '08d1bbb41297',
  },
  'í lofti': {
    file: '687c0b16497507eb.mp3',
    approved: false,
    v: 'aa997cc7fc10',
  },
  'á landi og í vatni': {
    file: 'c4870e62003e3aa5.mp3',
    approved: false,
    v: '5fbf2d40cf08',
  },
  feld: {
    file: '5f235bb1a2f6b7ae.mp3',
    approved: false,
    v: '737f63ea7e31',
  },
  fjaðrir: {
    file: 'f622096a3f83a8fb.mp3',
    approved: false,
    v: 'af55aec7c275',
  },
  hreistur: {
    file: '055da2537eb7c9ba.mp3',
    approved: false,
    v: '64e12eb17a11',
  },
  hala: {
    file: '05cb18b8f9090923.mp3',
    approved: false,
    v: '4d35e38a8761',
  },
  gogg: {
    file: '4b2a4c648e3906ac.mp3',
    approved: false,
    v: '5b4e9c5f09fe',
  },
  horn: {
    file: '9543098f1704584b.mp3',
    approved: false,
    v: '025ea6bedee2',
  },
  'fjóra fætur': {
    file: '87242dd05829c10a.mp3',
    approved: false,
    v: 'def6613469e6',
  },
  'tvo fætur': {
    file: 'fe025fc1fa2db46b.mp3',
    approved: false,
    v: 'd09cc4218e45',
  },
  flýgur: {
    file: '7c390f11b6719607.mp3',
    approved: false,
    v: '69bdcb41e6df',
  },
  syndir: {
    file: 'ec7d3e6eb1f82f5f.mp3',
    approved: false,
    v: 'c7068dc1ec1d',
  },
  hleypur: {
    file: 'cae0b1b1a408d30e.mp3',
    approved: false,
    v: '18c807d64a1b',
  },
  lítið: {
    file: '21638f88a9389c4d.mp3',
    approved: false,
    v: 'bf20a40ae7f6',
  },
  meðalstórt: {
    file: 'f8105bfe1603a188.mp3',
    approved: false,
    v: 'e565490ae023',
  },
  stórt: {
    file: 'cb0dbc0459847d35.mp3',
    approved: false,
    v: '2564f36e15f2',
  },
  'mjög stórt': {
    file: 'e78a66e313907ac8.mp3',
    approved: false,
    v: 'b1ed7d375255',
  },
  'plöntur (grasæta)': {
    file: 'd737d209fca3f03e.mp3',
    approved: false,
    v: 'b0041bd1f9a2',
  },
  'kjöt (kjötæta)': {
    file: 'aa9681417b5b7514.mp3',
    approved: false,
    v: 'e23f3aed18d2',
  },
  húsdýr: {
    file: '3df681b76f4696c7.mp3',
    approved: false,
    v: 'd3efe59848bc',
  },
  feldur: {
    file: '56cabd00020f38bb.mp3',
    approved: false,
    v: '96874e5ffb9a',
  },
  hali: {
    file: '0f95cbece950c380.mp3',
    approved: false,
    v: '1df04f261688',
  },
  goggur: {
    file: '93a86ff2a53ec0b1.mp3',
    approved: false,
    v: '71b62ca76dc1',
  },
  'fjórir fætur': {
    file: 'a6f7918efbfebb2e.mp3',
    approved: false,
    v: '02b6deca0412',
  },
  'tveir fætur': {
    file: '36b94d48e64fa35e.mp3',
    approved: false,
    v: 'd9bf66cc10a3',
  },
  mjúkt: {
    file: '52db7ce5279b3309.mp3',
    approved: false,
    v: 'baea6f1e821c',
  },
  hart: {
    file: 'dd6b079f455bea52.mp3',
    approved: false,
    v: '3fda84b40e39',
  },
  slétt: {
    file: 'b89b7a72751dc80c.mp3',
    approved: false,
    v: '0c378f5b023e',
  },
  gróft: {
    file: 'd456ea41c1305c50.mp3',
    approved: false,
    v: '85aeb409bc12',
  },
  blautt: {
    file: 'ebb1093486528c1a.mp3',
    approved: false,
    v: 'd467d1d14835',
  },
  þurrt: {
    file: '12d421e781fd02cd.mp3',
    approved: false,
    v: 'e46e8043eaf2',
  },
  loðið: {
    file: 'b74ed1042d7fc072.mp3',
    approved: false,
    v: '294bef7b425d',
  },
  hált: {
    file: '981b7e6fc2980cd3.mp3',
    approved: false,
    v: '8704ec3727d5',
  },
  stinnt: {
    file: '81d9196c8dc47d4e.mp3',
    approved: false,
    v: '1855279f81b4',
  },
  hátt: {
    file: 'ce0bfc82b89f0169.mp3',
    approved: false,
    v: 'ad07990d537a',
  },
  lágt: {
    file: 'f960b2a6a87f4157.mp3',
    approved: false,
    v: 'b75fb0a849c5',
  },
  mjálmar: {
    file: '8b9fb36f13bd7fd3.mp3',
    approved: false,
    v: 'f5ad7ab96b32',
  },
  öskrar: {
    file: '057bb9bf9b7d8673.mp3',
    approved: false,
    v: '138c1cfd9a31',
  },
  suðar: {
    file: 'ebe6e307e884b71f.mp3',
    approved: false,
    v: '43406c21e28f',
  },
  hvæsir: {
    file: '9aaf2e4449455129.mp3',
    approved: false,
    v: 'eba141147add',
  },
  kringlótt: {
    file: 'c504d7cf13aadac8.mp3',
    approved: false,
    v: '45af4b5f0176',
  },
  ferkantað: {
    file: 'd832d9cec74ea58a.mp3',
    approved: false,
    v: 'ddf3a4e09c0c',
  },
  ílangt: {
    file: '57a4bcdf05c69899.mp3',
    approved: false,
    v: 'b8b3126eea72',
  },
  flatt: {
    file: 'd30837ff9bb91667.mp3',
    approved: false,
    v: 'c200b4151e3d',
  },
  kúlulaga: {
    file: '589b0f93ec8aa621.mp3',
    approved: false,
    v: 'fdf2fded8e09',
  },
  oddhvasst: {
    file: '056ffe5ba79dfb00.mp3',
    approved: false,
    v: '43f6af2ae919',
  },
  bogið: {
    file: '8994eeccafbfb9ee.mp3',
    approved: false,
    v: '8d57e67097a0',
  },
  beint: {
    file: 'c918ec0885af5bd4.mp3',
    approved: false,
    v: '65798ae34605',
  },
  sporöskjulaga: {
    file: '705f452b40cf886b.mp3',
    approved: false,
    v: 'bed7eea030c4',
  },
  þríhyrningslaga: {
    file: '95185ede4fe9ef6f.mp3',
    approved: false,
    v: 'b8a5d51ad829',
  },
  sívalningslaga: {
    file: 'e228f0da5d509c13.mp3',
    approved: false,
    v: '03342631cd8a',
  },
  óreglulegt: {
    file: '81d41ac98cb87686.mp3',
    approved: false,
    v: '172e615c3881',
  },
  'til að borða': {
    file: '10176746c8500991.mp3',
    approved: false,
    v: '1af095153694',
  },
  'til að vinna': {
    file: 'db1558d21d4aac35.mp3',
    approved: false,
    v: 'b5372087ac3e',
  },
  'til að leika sér': {
    file: 'd111a968b6b5e5eb.mp3',
    approved: false,
    v: 'e4b8c1ad2900',
  },
  allir: {
    file: 'd8bab4614355b777.mp3',
    approved: false,
    v: 'aa0cbb78d68b',
  },
  börn: {
    file: 'caad1f07dea7eb88.mp3',
    approved: false,
    v: '48dcf6e014d6',
  },
  fullorðnir: {
    file: '3614a0740f8dc654.mp3',
    approved: false,
    v: 'c64ef46a2530',
  },
  bændur: {
    file: 'e39e64fe1bbc113c.mp3',
    approved: false,
    v: '43c8b77a6832',
  },
  dýralæknar: {
    file: '397e39efd1a194f2.mp3',
    approved: false,
    v: '3dbdaea43bbf',
  },
  ferðamenn: {
    file: 'bc115178062f6d3d.mp3',
    approved: false,
    v: '4af9887f6879',
  },
  heima: {
    file: '900b1712dc68b7af.mp3',
    approved: false,
    v: '7625d668137b',
  },
  úti: {
    file: 'b45739ddad5ca2bd.mp3',
    approved: false,
    v: 'fbcb5745f6b8',
  },
  'í dýragarðinum': {
    file: '4663be1d0963272a.mp3',
    approved: false,
    v: '1475ac09536f',
  },
  'í náttúrunni': {
    file: 'a9ca36380077bcd3.mp3',
    approved: false,
    v: '17408c2b7331',
  },
  'í sjónum': {
    file: '0845d9d8037b768b.mp3',
    approved: false,
    v: '51052559773f',
  },
  'á hálendinu': {
    file: 'bde965d958e1cd66.mp3',
    approved: false,
    v: 'c9b73243256d',
  },
  'í skóginum': {
    file: '20385421219b98af.mp3',
    approved: false,
    v: '68a19d26256a',
  },
  'á morgnana': {
    file: 'b4fb6054e2a7aaa1.mp3',
    approved: false,
    v: '07b90439a596',
  },
  'á daginn': {
    file: '880866d92e1e52f4.mp3',
    approved: false,
    v: '3e48f22b9a36',
  },
  'á kvöldin': {
    file: 'ecc5846aad302f40.mp3',
    approved: false,
    v: '6fcb9bc7a182',
  },
  alltaf: {
    file: 'dce521f4dbbfc43f.mp3',
    approved: false,
    v: '60ce395de91a',
  },
  'á veturna': {
    file: '9b06dc5bc0162aed.mp3',
    approved: false,
    v: '47263144b2d6',
  },
  'á sumrin': {
    file: '2a2fc2a986256e72.mp3',
    approved: false,
    v: 'd0718864daa7',
  },
  'um helgar': {
    file: 'f506a4a4e54c34b1.mp3',
    approved: false,
    v: '93173efb7bdc',
  },
  'í sérstökum tilvikum': {
    file: '2d2af8602386adc7.mp3',
    approved: false,
    v: 'abc243d6d36b',
  },
  daglega: {
    file: '156c78856e5382ca.mp3',
    approved: false,
    v: '934de03c3800',
  },
  sjaldan: {
    file: 'ad49518283199d69.mp3',
    approved: false,
    v: 'a079ad49048b',
  },
  oft: {
    file: '8d1290503a08cb98.mp3',
    approved: false,
    v: 'c541cba1ff76',
  },
  'Þetta er dýr.': {
    file: '36339216751f788b.mp3',
    approved: false,
    v: 'bf4570669c37',
  },
  'Það er ___.': {
    file: 'b0c5e114238c4201.mp3',
    approved: false,
    v: 'f72498e6ebbd',
  },
  'Það hefur ___.': {
    file: 'ae151e440049e4a3.mp3',
    approved: false,
    v: '712957b4fe43',
  },
  'Maður notar það ___.': {
    file: '522960000bcfa217.mp3',
    approved: false,
    v: '936da6065eba',
  },
  'Það hefur ___ og ___.': {
    file: '7fe9e6c1e8c235c2.mp3',
    approved: false,
    v: 'c7f7c9c0b6d8',
  },
  'Það étur ___.': {
    file: 'c526d2897235e192.mp3',
    approved: false,
    v: '72e363cb3a58',
  },
  'Maður finnur það ___.': {
    file: '71443ab5e20a125f.mp3',
    approved: false,
    v: '5be388f241b4',
  },
  'Ég held að þetta sé ___ vegna þess að ___.': {
    file: 'dd8b01323981e5ad.mp3',
    approved: false,
    v: 'bc215fb35804',
  },
  'Þetta dýr er ___ og ___.': {
    file: 'aa697d3507e98f87.mp3',
    approved: false,
    v: '7165dfb287db',
  },
  'Það er líkt ___ en ólíkt ___.': {
    file: '00861ede6a512196.mp3',
    approved: false,
    v: '2bf010da21ff',
  },
  '___ nota það oftast ___.': {
    file: '8307284765d81aa0.mp3',
    approved: false,
    v: '0255daee988f',
  },
  'Þetta er dýr. Það er stórt. Það hefur feld.': {
    file: '39cdf8d81a532277.mp3',
    approved: false,
    v: '08735e04e9ba',
  },
  ávöxtur: {
    file: '6479f686699a5fe0.mp3',
    approved: false,
    v: '385504e5b371',
  },
  grænmeti: {
    file: 'fee62507b7009f29.mp3',
    approved: false,
    v: '0dedebdd6b4f',
  },
  kjöt: {
    file: 'e15292f7e3fcca3c.mp3',
    approved: false,
    v: 'e66a70e35b75',
  },
  mjólkurvara: {
    file: '9631be280c4e60b1.mp3',
    approved: false,
    v: 'deda6aa27946',
  },
  sælgæti: {
    file: 'f161938dcc95d74a.mp3',
    approved: false,
    v: 'd281720b25d7',
  },
  'brauð/korn': {
    file: '1d6b049f1455bec8.mp3',
    approved: false,
    v: '3bf1937ad950',
  },
  drykkur: {
    file: '9e9949d2aec9ba4e.mp3',
    approved: false,
    v: 'b612bcff3dd6',
  },
  sætt: {
    file: '20733b691d7ff346.mp3',
    approved: false,
    v: '78dc3d1227cb',
  },
  salt: {
    file: '63479ad69a090b25.mp3',
    approved: false,
    v: 'ece04ddf63ef',
  },
  súrt: {
    file: '341a38665b4f6e33.mp3',
    approved: false,
    v: 'ad65d4a82dbd',
  },
  beiskt: {
    file: '69bdee580ca4cfb2.mp3',
    approved: false,
    v: '326f93503cda',
  },
  'kryddað/sterkt': {
    file: '0da1293eedbf75b4.mp3',
    approved: false,
    v: 'a37ac4928856',
  },
  fljótandi: {
    file: 'b2323f056c2abd76.mp3',
    approved: false,
    v: '0d580e0301d5',
  },
  hrátt: {
    file: '99ecb3c9a29234ce.mp3',
    approved: false,
    v: 'd6ed5bb5e664',
  },
  soðið: {
    file: '0217a9e8f123f6ce.mp3',
    approved: false,
    v: 'e26c18c8e00b',
  },
  steikt: {
    file: 'b9707b4b41206fcf.mp3',
    approved: false,
    v: '670752d2516b',
  },
  bakað: {
    file: 'f2edefc394e7448f.mp3',
    approved: false,
    v: 'ddc22aaaf82e',
  },
  heitt: {
    file: 'b54f4e429abbecfb.mp3',
    approved: false,
    v: '6409dabeac5d',
  },
  kalt: {
    file: 'ae5a7b6a60c2cc08.mp3',
    approved: false,
    v: '39eba32264e9',
  },
  frosið: {
    file: 'bce61ec49917568f.mp3',
    approved: false,
    v: '1f6dd535de4a',
  },
  'í eldhúsinu': {
    file: '5e01de4929814a27.mp3',
    approved: false,
    v: '00b6ca26be3c',
  },
  'í ísskápnum': {
    file: '0c5ab4b2e660223e.mp3',
    approved: false,
    v: 'e0907ca77e1a',
  },
  'í búðinni': {
    file: 'd8c88304190cb53d.mp3',
    approved: false,
    v: '2d514deda361',
  },
  'á veitingastað': {
    file: '79cf24312df7f756.mp3',
    approved: false,
    v: '61f06d585617',
  },
  'í morgunmat': {
    file: 'a2fcde0b7106f5b2.mp3',
    approved: false,
    v: '454839ee8da8',
  },
  'í hádegismat': {
    file: '6c1926855c7aadce.mp3',
    approved: false,
    v: 'd320b43a15b1',
  },
  'í kvöldmat': {
    file: '65cd4d764ec14cb3.mp3',
    approved: false,
    v: 'ce0191455b0e',
  },
  'sem millimál': {
    file: '741c020180d49d69.mp3',
    approved: false,
    v: '3ecfd7c91d3f',
  },
  'alltaf/hvenær sem er': {
    file: 'ae66278307886890.mp3',
    approved: false,
    v: 'e69167d49122',
  },
  krydd: {
    file: '1e44e40ec54298b8.mp3',
    approved: false,
    v: '9de8dc3ef38d',
  },
  sósa: {
    file: '91593885407935f5.mp3',
    approved: false,
    v: '90ec73ddeaa1',
  },
  rautt: {
    file: '14f0e6a37ea5cba1.mp3',
    approved: false,
    v: '62bacc0dd310',
  },
  grænt: {
    file: 'c5590e09521dc508.mp3',
    approved: false,
    v: '4f6fa09d1cf2',
  },
  gult: {
    file: 'c4cb74461ebe4c7c.mp3',
    approved: false,
    v: '82ca0d4a1b17',
  },
  hvítt: {
    file: '17c229bc15c72aa6.mp3',
    approved: false,
    v: '2f754dab9563',
  },
  brúnt: {
    file: '939a42014442723d.mp3',
    approved: false,
    v: '844d6c968ed2',
  },
  appelsínugult: {
    file: 'e1da8f22e957a1b0.mp3',
    approved: false,
    v: '8e897b86e522',
  },
  langt: {
    file: '5415de79dab78beb.mp3',
    approved: false,
    v: 'f5e7dec0c28c',
  },
  kryddað: {
    file: 'd0592bc8b907f5b0.mp3',
    approved: false,
    v: '7f46141dd43c',
  },
  sterkt: {
    file: '5c32fac5957c65e0.mp3',
    approved: false,
    v: 'b668ca879ab1',
  },
  milt: {
    file: '4851cc156b4e8041.mp3',
    approved: false,
    v: '4f8a1f53d4a3',
  },
  ferskt: {
    file: '055a8276d9d9038f.mp3',
    approved: false,
    v: 'b482377ae0c6',
  },
  bragðmikið: {
    file: 'd450472cfe66305e.mp3',
    approved: false,
    v: 'ba4d1e707bfe',
  },
  bragðlaust: {
    file: '793bce4f10f5d1e0.mp3',
    approved: false,
    v: '125053b3090b',
  },
  'mjög sætt': {
    file: '765853562ef47ca4.mp3',
    approved: false,
    v: '75647d1829fb',
  },
  'náttúrulega sætt': {
    file: '0ee25623437a2f57.mp3',
    approved: false,
    v: 'd567aca35d05',
  },
  ekkert: {
    file: '3a4c3a2a78baa67e.mp3',
    approved: false,
    v: 'a03425ba4fe3',
  },
  ilmandi: {
    file: '349932141f17d448.mp3',
    approved: false,
    v: '84588a9f7d4c',
  },
  stingandi: {
    file: 'e015172c09c2617a.mp3',
    approved: false,
    v: '3799766174ac',
  },
  'til að drekka': {
    file: 'b3e736a68dc21877.mp3',
    approved: false,
    v: '9a06ef66fa63',
  },
  'til að elda með': {
    file: 'dc7898a8929837db.mp3',
    approved: false,
    v: '35d08e8a5a41',
  },
  'til að baka með': {
    file: '08bce99313dc6777.mp3',
    approved: false,
    v: '37358fc5f3f8',
  },
  'til að næra sig': {
    file: '66d34960c7670eb0.mp3',
    approved: false,
    v: 'fc68809060a7',
  },
  'til að njóta': {
    file: '202009d04a6c88ac.mp3',
    approved: false,
    v: '70f53b07c004',
  },
  kokkar: {
    file: '34a0c96e557c09ba.mp3',
    approved: false,
    v: '11eac0ad01cf',
  },
  bakarar: {
    file: 'd592c0448527b47b.mp3',
    approved: false,
    v: '8cd88594e03e',
  },
  'í búð': {
    file: '04dd14aad19757fa.mp3',
    approved: false,
    v: '5f7caf2aa842',
  },
  'í skólanum': {
    file: '47dbe434677cac88.mp3',
    approved: false,
    v: '0239fb0937f3',
  },
  'á markaði': {
    file: '132bf2ed44fa1fd7.mp3',
    approved: false,
    v: 'e1d2a0b99933',
  },
  'í garðinum': {
    file: '7a73dfc0634a8d75.mp3',
    approved: false,
    v: 'a6ea82a34321',
  },
  'á virkum dögum': {
    file: '1dc9e191078b12ab.mp3',
    approved: false,
    v: '19c59cacac91',
  },
  'á hátíðum': {
    file: 'a096fc03ed385492.mp3',
    approved: false,
    v: 'd94ac36f6143',
  },
  'Þetta er ___.': {
    file: 'aa3eead5f1903d8c.mp3',
    approved: false,
    v: '0496537a5ba5',
  },
  'Maður borðar það ___.': {
    file: 'f9098490687c9daa.mp3',
    approved: false,
    v: '4bb7d021975c',
  },
  'Þetta er ___ sem er ___.': {
    file: 'f2a95b678bd13406.mp3',
    approved: false,
    v: 'd882e0bbf4c9',
  },
  'Maður borðar/drekkur það ___.': {
    file: '4374f9ef4d088747.mp3',
    approved: false,
    v: '5ddddcede319',
  },
  'Það er gert úr ___.': {
    file: '9690003544e5325a.mp3',
    approved: false,
    v: '994e6dc13d45',
  },
  'Þetta er ___ sem bragðast ___.': {
    file: 'd9bee2f2ee40c18d.mp3',
    approved: false,
    v: '50323ab30b86',
  },
  'Það er oft borðað/drukkið ___.': {
    file: 'fbf9b0c058a07373.mp3',
    approved: false,
    v: 'e0dd7e05f69c',
  },
  'Mér finnst ___.': {
    file: '93792f45b6a958af.mp3',
    approved: false,
    v: '4f79d28ec63e',
  },
  'Það er gert úr ___ sem er ___.': {
    file: '05be89ee164601b9.mp3',
    approved: false,
    v: 'cdfacddbc877',
  },
  'Þetta er ávöxtur. Hann er sætur. Maður borðar hann í morgunmat.': {
    file: '510baac3fe6758c6.mp3',
    approved: false,
    v: 'c49a7b8a7cef',
  },
  'Þetta er grænmeti sem er grænt. Maður borðar það hrátt. Það er hollt.': {
    file: 'a2e3fe63a69f947f.mp3',
    approved: false,
    v: '0996c7c65fa7',
  },
  'Þetta er ávöxtur sem bragðast sætt og súrt. Hann er oft borðaður sem millimál. Mér finnst hann mjög góður.':
    {
      file: 'abe69c1a5951e576.mp3',
      approved: false,
      v: '91f46e4afc2e',
    },
  bíll: {
    file: '4ad0de8b973a7df4.mp3',
    approved: false,
    v: 'da9c7702d377',
  },
  rúta: {
    file: '8e154278b3255f24.mp3',
    approved: false,
    v: '19ba42dc7d7f',
  },
  'hjól/reiðhjól': {
    file: '35896e2d9b7a2251.mp3',
    approved: false,
    v: '455df91f0270',
  },
  mótorhjól: {
    file: '973d91521f195b86.mp3',
    approved: false,
    v: 'baddedd22b1b',
  },
  lest: {
    file: 'ba0b201fb157cf63.mp3',
    approved: false,
    v: '91efc2be299b',
  },
  flugvél: {
    file: '54ff2a6f9c05bc98.mp3',
    approved: false,
    v: 'e0d39799e09c',
  },
  'skip/bátur': {
    file: '4c0db285ed403683.mp3',
    approved: false,
    v: '7738c3ea3839',
  },
  sleði: {
    file: 'd549a961685cf732.mp3',
    approved: false,
    v: '1b29cf0ce4f0',
  },
  hlaupahjól: {
    file: 'f4071b339048b29c.mp3',
    approved: false,
    v: '9bdf9159dbe8',
  },
  'á sjó/vatni': {
    file: 'd590cd6d6f819780.mp3',
    approved: false,
    v: '761dca0780ce',
  },
  'á snjó': {
    file: '40d5c5736f3da1ff.mp3',
    approved: false,
    v: '1363a486d54c',
  },
  risastórt: {
    file: '51f58ad10ecc56ff.mp3',
    approved: false,
    v: '2c91d3d040b3',
  },
  hjól: {
    file: '02dbdc829cdc08ad.mp3',
    approved: false,
    v: '1ce91c417418',
  },
  'ekki hjól': {
    file: '910380734bfad8d2.mp3',
    approved: false,
    v: 'd805db647190',
  },
  'með vél': {
    file: 'f606a0cf3a724789.mp3',
    approved: false,
    v: '834a5c151fbc',
  },
  'án vélar': {
    file: '433254bbd1e8d6fa.mp3',
    approved: false,
    v: '8f63331213b8',
  },
  hraðskreitt: {
    file: '6132709f02e26e58.mp3',
    approved: false,
    v: '247e79d978b5',
  },
  hægfara: {
    file: '53da8520c3c938cc.mp3',
    approved: false,
    v: '21bdede36f43',
  },
  'allt árið': {
    file: '622aa4e7ca60a5aa.mp3',
    approved: false,
    v: 'd543942e01c5',
  },
  einn: {
    file: 'bc94ca9c38e06115.mp3',
    approved: false,
    v: '68f9a937764f',
  },
  fáir: {
    file: 'a8edbd5bd4c2c6af.mp3',
    approved: false,
    v: 'b8cf501b8ddd',
  },
  margir: {
    file: 'c75786d449ea9c2b.mp3',
    approved: false,
    v: '28d94a0e8252',
  },
  skip: {
    file: '42e93b9bb77d8a73.mp3',
    approved: false,
    v: '72b29982ae5c',
  },
  þyrla: {
    file: '6db92076d8a75bb7.mp3',
    approved: false,
    v: '4ec5486cb982',
  },
  'með hjólum': {
    file: '06b3fd8087df5d2e.mp3',
    approved: false,
    v: '32424b861955',
  },
  'án hjóla': {
    file: 'e4ad9b61e85870ce.mp3',
    approved: false,
    v: '913d71de3256',
  },
  stutt: {
    file: '0400b9edb1ef3d34.mp3',
    approved: false,
    v: '253c634f35ff',
  },
  straumlínulaga: {
    file: '17e959a92404f106.mp3',
    approved: false,
    v: 'f9f936e3a2b6',
  },
  litríkt: {
    file: '351f429362b7584c.mp3',
    approved: false,
    v: '010d6eb933c2',
  },
  'úr málmi': {
    file: 'ecf29049c4357986.mp3',
    approved: false,
    v: 'c256b7e9349a',
  },
  'úr plasti': {
    file: 'a4187d4df0b38e88.mp3',
    approved: false,
    v: 'f5306b29ebec',
  },
  'úr tré': {
    file: '178be545ab968bba.mp3',
    approved: false,
    v: '1ab266576d67',
  },
  'úr steini': {
    file: '07c3061ce75eb480.mp3',
    approved: false,
    v: 'd8599d37cdaa',
  },
  'úr gleri': {
    file: 'c84778d2c72ef9e2.mp3',
    approved: false,
    v: 'ba04dfb271f9',
  },
  'úr endurunnu efni': {
    file: 'bd31557b91721d94.mp3',
    approved: false,
    v: '03575699832a',
  },
  'úr náttúrulegum efnum': {
    file: '0295a96e4505bf44.mp3',
    approved: false,
    v: 'db79c10203cd',
  },
  'úr gerviefnum': {
    file: '9725ace80927026e.mp3',
    approved: false,
    v: 'f076680134b3',
  },
  'til að ferðast': {
    file: '2da9d1122dd6fdca.mp3',
    approved: false,
    v: 'df5929db00af',
  },
  'til að keppa': {
    file: '465d072e1267c77d.mp3',
    approved: false,
    v: '4aa65bb0b8e8',
  },
  bílstjórar: {
    file: 'd5391aea59662bda.mp3',
    approved: false,
    v: 'ba91b9cda2cb',
  },
  flugmenn: {
    file: '92605eb58935a396.mp3',
    approved: false,
    v: 'd14d08db27c0',
  },
  sjómenn: {
    file: 'ff6cbefb58593e18.mp3',
    approved: false,
    v: '2fae6a454161',
  },
  iðnaðarmenn: {
    file: '4b5a876fe2dfcb0a.mp3',
    approved: false,
    v: '95e909e6f1ad',
  },
  'á götunni': {
    file: '58a3baab47c01b70.mp3',
    approved: false,
    v: '2df87b309aa7',
  },
  'á sjónum': {
    file: '38d1c1c98ab3a398.mp3',
    approved: false,
    v: '431e2b577aff',
  },
  'í loftinu': {
    file: 'd941cfce96874eaa.mp3',
    approved: false,
    v: '9323999a777d',
  },
  'á þjóðveginum': {
    file: '91b4d7fd53cf3f76.mp3',
    approved: false,
    v: '16f39818633e',
  },
  'á flugvellinum': {
    file: 'dcfba1c88f4e661f.mp3',
    approved: false,
    v: 'c02ea9d727f4',
  },
  'í höfninni': {
    file: '705e6a5ba57f86d4.mp3',
    approved: false,
    v: 'abae58bf7768',
  },
  'Það fer ___.': {
    file: '40322ed24d86de8b.mp3',
    approved: false,
    v: '3d03afa56a26',
  },
  'Þetta er ___ sem fer ___.': {
    file: '5fd782ed6e2d0999.mp3',
    approved: false,
    v: '3a7479d66fdc',
  },
  'Það hefur ___ og er ___.': {
    file: 'ac03c19980242b59.mp3',
    approved: false,
    v: '81b9a580b385',
  },
  'Það er gert ___.': {
    file: '8642b59031883ee2.mp3',
    approved: false,
    v: 'dc69bba4eef6',
  },
  'Þetta farartæki er ___ sem er notað ___.': {
    file: '510b88ee111d0645.mp3',
    approved: false,
    v: '2618935f8678',
  },
  'Það getur flutt ___ og fer ___.': {
    file: '54bca43ef66fffaf.mp3',
    approved: false,
    v: '431ac86a6a49',
  },
  'Það er gert ___ sem er ___.': {
    file: 'd95bed60a38e0973.mp3',
    approved: false,
    v: '101b86967eda',
  },
  'Þetta er bíll. Hann fer á landi. Hann er stór.': {
    file: '446cd1ae74080ecf.mp3',
    approved: false,
    v: '09211b66189b',
  },
  'Þetta er skip sem fer á sjó. Það hefur ekki hjól og er stórt.': {
    file: 'e3cd6e6dff6a05b5.mp3',
    approved: false,
    v: '456b16f5b71c',
  },
  'Þetta farartæki er flugvél sem er notuð til að ferðast langar leiðir. Hún getur flutt marga og fer í lofti.':
    {
      file: '05cd37ed516d1278.mp3',
      approved: false,
      v: 'd7ba7897286a',
    },
  'á lífi': {
    file: '2d6de696eaa9262d.mp3',
    approved: false,
    v: '8e7fb34edc08',
  },
  'látin/látinn': {
    file: '112cd750d3c2f7de.mp3',
    approved: false,
    v: '6493bc6aa321',
  },
  'skálduð persóna': {
    file: '928702a7267ea005.mp3',
    approved: false,
    v: '7ccafaa4098e',
  },
  'fræg/frægur': {
    file: '37fa06513f095494.mp3',
    approved: false,
    v: 'f61ca343fee7',
  },
  'ekki fræg/frægur': {
    file: 'aab8b799a9c4d4ac.mp3',
    approved: false,
    v: '6b2f40136547',
  },
  leikari: {
    file: 'e23c9c5157da6bf7.mp3',
    approved: false,
    v: '8ac225bf3982',
  },
  íþróttamaður: {
    file: '4540ec2a2f637e50.mp3',
    approved: false,
    v: '0d05095614b7',
  },
  söngvari: {
    file: '5fa36b43a39869db.mp3',
    approved: false,
    v: 'bb53357c16c6',
  },
  stjórnmálamaður: {
    file: 'b60f305cbc7e813f.mp3',
    approved: false,
    v: '727fcf973aad',
  },
  nemandi: {
    file: 'dba6a637e15846b6.mp3',
    approved: false,
    v: '84153d3a0ac1',
  },
  kennari: {
    file: '634c32d9b760b32f.mp3',
    approved: false,
    v: 'c99aa44b3b12',
  },
  læknir: {
    file: '5d1b8ba2531a21c9.mp3',
    approved: false,
    v: '6a1b75d5c387',
  },
  lögreglumaður: {
    file: '5b35a97fa267b893.mp3',
    approved: false,
    v: '595cb103ed41',
  },
  kokkur: {
    file: '49aa4111020fc00f.mp3',
    approved: false,
    v: 'e4acbf650862',
  },
  listamaður: {
    file: '3d76db9c398d05e4.mp3',
    approved: false,
    v: '572e192f3d64',
  },
  barn: {
    file: 'e43a7ece3a362be4.mp3',
    approved: false,
    v: '2b7bcb5b2983',
  },
  unglingur: {
    file: '01968fcb7ef9c88d.mp3',
    approved: false,
    v: '55e5b6b41744',
  },
  'fullorðin/fullorðinn': {
    file: 'c9b8ddd94a222964.mp3',
    approved: false,
    v: 'a3ebb56b62b1',
  },
  'öldruð/aldraður': {
    file: '03696afbdd4d323a.mp3',
    approved: false,
    v: 'd85ffd3e4813',
  },
  'há/hár': {
    file: 'ebdfbd3c9ee31602.mp3',
    approved: false,
    v: 'fad20172c904',
  },
  'lág/lágur': {
    file: '892a9adc5263dda1.mp3',
    approved: false,
    v: 'beac2e1763a2',
  },
  'ung/ungur': {
    file: '7e25392302fb7e1c.mp3',
    approved: false,
    v: '53dfd33eb56c',
  },
  'gömul/gamall': {
    file: '15b96ba2bc65a1b0.mp3',
    approved: false,
    v: 'd4d15950dac2',
  },
  'með sítt hár': {
    file: 'e489636f118bf0d4.mp3',
    approved: false,
    v: 'fed37c6bf193',
  },
  'með stutt hár': {
    file: '9cc16f553ca089f5.mp3',
    approved: false,
    v: '19326658e731',
  },
  'sköllótt/sköllóttur': {
    file: 'f5c67e8e6e6bc513.mp3',
    approved: false,
    v: 'b63423f9939d',
  },
  'með gleraugu': {
    file: '6412230d1813555d.mp3',
    approved: false,
    v: '580229b8ec2f',
  },
  'án gleraugna': {
    file: 'f72d0de6a4605100.mp3',
    approved: false,
    v: '9e472424e825',
  },
  'með skegg': {
    file: '5e105a0ba9670ab5.mp3',
    approved: false,
    v: '4799907268b5',
  },
  'án skeggs': {
    file: 'd72a7d0b655d70ac.mp3',
    approved: false,
    v: 'a50174e9732c',
  },
  vinnur: {
    file: 'e2e45b772990a420.mp3',
    approved: false,
    v: '9833c4b8b8a7',
  },
  lærir: {
    file: '236688174f863edf.mp3',
    approved: false,
    v: '5bb6828dcc69',
  },
  syngur: {
    file: 'ccf689398fb88d90.mp3',
    approved: false,
    v: '3fc2c8eb8412',
  },
  spilar: {
    file: 'e684e1978a5e29c8.mp3',
    approved: false,
    v: '8530afde2306',
  },
  ferðast: {
    file: '6bcc0074a355562e.mp3',
    approved: false,
    v: 'b73956f7b990',
  },
  eldar: {
    file: '96db16b696c381f1.mp3',
    approved: false,
    v: 'd6b01de0576e',
  },
  les: {
    file: '7b5454f75089acf2.mp3',
    approved: false,
    v: 'f545705aad1b',
  },
  teiknar: {
    file: '2de132e4b18993a9.mp3',
    approved: false,
    v: '129a8533e879',
  },
  'leikur sér': {
    file: '0076b7842cc11a9d.mp3',
    approved: false,
    v: '5a2b802071a1',
  },
  læknar: {
    file: 'ab1b58c578116e55.mp3',
    approved: false,
    v: 'bf4c404e9b21',
  },
  kennir: {
    file: 'f05d336a2c1eef71.mp3',
    approved: false,
    v: 'f5f1b44141b7',
  },
  stjórnar: {
    file: '38386ad3059aa048.mp3',
    approved: false,
    v: '1d8ceb88542c',
  },
  'í vinnunni': {
    file: 'b8f06afd0d69b98c.mp3',
    approved: false,
    v: 'e69bd9eab93f',
  },
  'á sjúkrahúsi': {
    file: 'c6baa3616e3df78b.mp3',
    approved: false,
    v: '5980346f2924',
  },
  'á leikvelli': {
    file: '9d778e506fc6bc4f.mp3',
    approved: false,
    v: '348653b4548c',
  },
  'á sviði': {
    file: '5e7d5b4445d514e1.mp3',
    approved: false,
    v: '0df7b9f2353c',
  },
  'í sjónvarpi': {
    file: '95e2d7d065273aa4.mp3',
    approved: false,
    v: '59f9867ef519',
  },
  'á ferðalagi': {
    file: '4c5fb9be0b472dd7.mp3',
    approved: false,
    v: '4f1147a70c7c',
  },
  'Hún/Hann er ___.': {
    file: '63fb709e115c3390.mp3',
    approved: false,
    v: 'c723dad87e85',
  },
  'Hún/Hann ___.': {
    file: '46003ba532c60e5e.mp3',
    approved: false,
    v: '5cd50307270c',
  },
  'Hún/Hann er ___ og ___.': {
    file: '0f75da64878146cb.mp3',
    approved: false,
    v: 'e78dbac7c8a0',
  },
  'Hún/Hann vinnur sem ___.': {
    file: '821d173f49e978a5.mp3',
    approved: false,
    v: '43113c9e9178',
  },
  'Hún/Hann er oft ___.': {
    file: 'e182734e96def1bf.mp3',
    approved: false,
    v: '45b3bd1f43ad',
  },
  'Hún/Hann er oft ___ vegna þess að ___.': {
    file: '7347c7afc993eff3.mp3',
    approved: false,
    v: '83ba8001ba58',
  },
  'Þetta er kennari. Hún er ung. Hún les.': {
    file: '42c054980a5a5cff.mp3',
    approved: false,
    v: '54c92dfc82b2',
  },
  'Ég held að þetta sé söngvari vegna þess að hún er fræg og syngur. Þessi manneskja er ung og er þekkt fyrir tónlist.':
    {
      file: 'c25738b8c2efb3d5.mp3',
      approved: false,
      v: '0925ed2a6d07',
    },
  hús: {
    file: '6a86a50a4a2a6842.mp3',
    approved: false,
    v: '064f0b64eca3',
  },
  íbúð: {
    file: 'e70e20019391747d.mp3',
    approved: false,
    v: '098988da2c3c',
  },
  skóli: {
    file: '00d8592d3699cafd.mp3',
    approved: false,
    v: '23db74e94c1d',
  },
  sjúkrahús: {
    file: '225c2b2c0655a994.mp3',
    approved: false,
    v: '372b13d736d3',
  },
  'búð/verslun': {
    file: '0a876af0e32aabd4.mp3',
    approved: false,
    v: 'bef3b40146ae',
  },
  veitingastaður: {
    file: '7e362291cffda506.mp3',
    approved: false,
    v: 'fc520f0ddd15',
  },
  safn: {
    file: '617cfbf6a458c190.mp3',
    approved: false,
    v: '35980567acb7',
  },
  kirkja: {
    file: 'f7ad1e39a03c344f.mp3',
    approved: false,
    v: '18892610e794',
  },
  sundlaug: {
    file: '0f4fab3ca07d2666.mp3',
    approved: false,
    v: '2e5c86b7f477',
  },
  leikvöllur: {
    file: '2d71542613d4d0bd.mp3',
    approved: false,
    v: 'a39fa4213b2f',
  },
  'í bænum/borginni': {
    file: '4110a553efa70b3c.mp3',
    approved: false,
    v: '56f6f20240a5',
  },
  'í úthverfi': {
    file: 'bda81ffb3a68e35e.mp3',
    approved: false,
    v: '676c3e559d6a',
  },
  'við sjóinn': {
    file: '3fc3a34dac23ba2e.mp3',
    approved: false,
    v: '58e249978091',
  },
  'í fjöllunum': {
    file: 'd64dd3b9250db928.mp3',
    approved: false,
    v: 'f8f0d7089c84',
  },
  'lítill/lítil/lítið': {
    file: 'c34edc2de8ccba2a.mp3',
    approved: false,
    v: 'c1e42f952ede',
  },
  'meðalstór/meðalstórt': {
    file: '077a007613af2bce.mp3',
    approved: false,
    v: 'b60e0c0283ae',
  },
  'stór/stórt': {
    file: 'c056a525df789ff7.mp3',
    approved: false,
    v: 'd4830dee59a0',
  },
  borðar: {
    file: '24698065ff4bb967.mp3',
    approved: false,
    v: 'b1899fd6a0c1',
  },
  verslar: {
    file: '324d821e9d418591.mp3',
    approved: false,
    v: '1d705b73600b',
  },
  sefur: {
    file: '61414a0a79899ab1.mp3',
    approved: false,
    v: 'f12d6a3b5b82',
  },
  búð: {
    file: 'fd21b32f6abc8763.mp3',
    approved: false,
    v: 'cc2470b3e18c',
  },
  bókasafn: {
    file: '7868df569565f605.mp3',
    approved: false,
    v: '4f33e93b8df1',
  },
  íþróttahús: {
    file: '40f871b3a899ff88.mp3',
    approved: false,
    v: 'e1e61e5ece09',
  },
  gamalt: {
    file: '580fc8273a40c895.mp3',
    approved: false,
    v: '095306627d69',
  },
  nýtt: {
    file: 'c96ac29579fe2480.mp3',
    approved: false,
    v: 'aee73b55df06',
  },
  fallegt: {
    file: '4cb0a72c1fb5157f.mp3',
    approved: false,
    v: '3b2c4174da26',
  },
  ljótt: {
    file: 'ede6dc35a1025952.mp3',
    approved: false,
    v: '692e307a9e50',
  },
  nútímalegt: {
    file: 'f82564f5db2d15f0.mp3',
    approved: false,
    v: 'd4d057740ada',
  },
  sögulegt: {
    file: 'd7c21c3c3fc48a0b.mp3',
    approved: false,
    v: 'c9857c3d516b',
  },
  'til að stunda íþróttir': {
    file: 'ab210ee2be546b6f.mp3',
    approved: false,
    v: '0979b5c23fac',
  },
  nemendur: {
    file: 'a9f7d868241d09fb.mp3',
    approved: false,
    v: '0d2c00431d16',
  },
  kennarar: {
    file: '0874d75c8739b2e7.mp3',
    approved: false,
    v: '33a5e0226a76',
  },
  listamenn: {
    file: '79f4c58e79d41ab9.mp3',
    approved: false,
    v: '8c7331aa2bde',
  },
  'í bænum': {
    file: '8d9c2e22bb55b66c.mp3',
    approved: false,
    v: 'e7aedfffd26a',
  },
  'úti á landi': {
    file: 'd238601e2d793b0b.mp3',
    approved: false,
    v: '9e8a72f07078',
  },
  'í miðborginni': {
    file: 'b1e364aad82bf356.mp3',
    approved: false,
    v: '0f3477e8311c',
  },
  'Maður ___ þar.': {
    file: '520e97ecc697163c.mp3',
    approved: false,
    v: '431f5d137c32',
  },
  'Maður fer þangað ___.': {
    file: 'a48d11a31c4b4d30.mp3',
    approved: false,
    v: '4d25c8fb525d',
  },
  'Fólk fer þangað ___ og ___.': {
    file: '98b649d58a7d76ae.mp3',
    approved: false,
    v: '67fce87830b2',
  },
  'Mér finnst þetta ___ vegna þess að ___.': {
    file: 'cb8479c286193a03.mp3',
    approved: false,
    v: '2c23eeab2533',
  },
  'Þetta er skóli. Maður lærir þar.': {
    file: 'c6f7cfd6c3ce20c4.mp3',
    approved: false,
    v: 'f90113e6ec86',
  },
  'Þetta er sundlaug sem er í bænum. Maður fer þangað til að synda.': {
    file: '2016dbd43f4438e2.mp3',
    approved: false,
    v: 'd086df9e1b9b',
  },
  'bolur/stuttermabolur': {
    file: '773cd437df167e2d.mp3',
    approved: false,
    v: '81848cc19abf',
  },
  peysa: {
    file: '43a19ffd3e549409.mp3',
    approved: false,
    v: '9f4230e9a1ce',
  },
  skyrta: {
    file: 'd96107adeb6dc7cd.mp3',
    approved: false,
    v: '4f52e1fdbf8a',
  },
  buxur: {
    file: '404bfd37fd58dfda.mp3',
    approved: false,
    v: '552887064257',
  },
  pils: {
    file: '630b20986b900379.mp3',
    approved: false,
    v: '029164cef592',
  },
  jakki: {
    file: 'c473cbf76eec89d8.mp3',
    approved: false,
    v: '08a2b48ee6eb',
  },
  úlpa: {
    file: 'ecd50533b6b353a5.mp3',
    approved: false,
    v: 'c27933723287',
  },
  sokkar: {
    file: 'ec391a6c409daa00.mp3',
    approved: false,
    v: 'b36b7526217d',
  },
  skór: {
    file: 'ffc6710796e06595.mp3',
    approved: false,
    v: '3b3afa26ffb0',
  },
  húfa: {
    file: '4a96db4abe35f283.mp3',
    approved: false,
    v: '126782c71aa7',
  },
  hanskar: {
    file: '73bb1621776188a1.mp3',
    approved: false,
    v: 'fffa21172799',
  },
  trefill: {
    file: 'e98ecc8f3614b163.mp3',
    approved: false,
    v: '41f180354c7b',
  },
  'rauður/rauð/rautt': {
    file: '5aacdbcc192ef853.mp3',
    approved: false,
    v: 'f33792799138',
  },
  'blár/blá/blátt': {
    file: 'd41c83460cd675d7.mp3',
    approved: false,
    v: '86469bb60c11',
  },
  'grænn/græn/grænt': {
    file: 'ba1537249d57643a.mp3',
    approved: false,
    v: 'dfdae6d96048',
  },
  'gulur/gul/gult': {
    file: '6d9b21baf469af70.mp3',
    approved: false,
    v: '1bf81ac1647d',
  },
  'svartur/svört/svart': {
    file: '83124fc9590b9aa3.mp3',
    approved: false,
    v: '7920c332a189',
  },
  'hvítur/hvít/hvítt': {
    file: 'af344cc3bb888a88.mp3',
    approved: false,
    v: '87e5d40e1f2f',
  },
  'bleikur/bleik/bleikt': {
    file: 'ee05627e7f02194e.mp3',
    approved: false,
    v: 'a5bdd5dea1a8',
  },
  'brúnn/brún/brúnt': {
    file: 'd1ce6f9e9f143d9e.mp3',
    approved: false,
    v: 'aa4e8201bf9f',
  },
  'rauðir/rauðar': {
    file: '00955f5c36ce3fb0.mp3',
    approved: false,
    v: '922a62b12b06',
  },
  'bláir/bláar': {
    file: 'd22c53cdc9aab4f7.mp3',
    approved: false,
    v: 'e8bf01e21009',
  },
  'grænir/grænar': {
    file: 'ca95193408e1081d.mp3',
    approved: false,
    v: 'df6323cc09b2',
  },
  'gulir/gular': {
    file: 'cf8c927289fe3916.mp3',
    approved: false,
    v: 'a8bd464b897d',
  },
  'svartir/svartar': {
    file: 'c225f371d2a19ac4.mp3',
    approved: false,
    v: '9cfb561ee42d',
  },
  'hvítir/hvítar': {
    file: '2c003dddf5d01d92.mp3',
    approved: false,
    v: 'b67ab0c5003a',
  },
  'bleikir/bleikar': {
    file: '08c5facd4574b8fc.mp3',
    approved: false,
    v: '7e5eaa401d52',
  },
  'brúnir/brúnar': {
    file: 'f8ea91bbc9950f4b.mp3',
    approved: false,
    v: '09bf3c5126a2',
  },
  'úr ull': {
    file: '9b39f6ccd91f3fdc.mp3',
    approved: false,
    v: 'eb0ec06abe4e',
  },
  'úr bómull': {
    file: '9a86ae50d75e6267.mp3',
    approved: false,
    v: '543e7db5fb3d',
  },
  'úr leðri': {
    file: '9c67f34bf2d0345b.mp3',
    approved: false,
    v: 'edacd07dd93e',
  },
  'þegar rignir': {
    file: '9d73583c04aee05f.mp3',
    approved: false,
    v: 'b1fe7bd16138',
  },
  'við sérstök tilefni': {
    file: 'c44667e4696a012d.mp3',
    approved: false,
    v: '66eade71ba29',
  },
  'á höfðinu': {
    file: 'b0fe28940a581871.mp3',
    approved: false,
    v: '4b43e4600465',
  },
  'á efri hluta líkamans': {
    file: '22087e1baef61979.mp3',
    approved: false,
    v: 'e898d31677b3',
  },
  'á neðri hluta líkamans': {
    file: '3e676d7ab87d158b.mp3',
    approved: false,
    v: '2e5dbd5279b8',
  },
  'á fótunum': {
    file: '8c1f9f665f29f0a4.mp3',
    approved: false,
    v: 'd054d6753a7f',
  },
  'á höndunum': {
    file: '9b0f45ef94e3d5bb.mp3',
    approved: false,
    v: 'd915eb76a4a3',
  },
  bolur: {
    file: '318a201f78a49995.mp3',
    approved: false,
    v: 'b2d8b4eebceb',
  },
  blátt: {
    file: 'db5ff99ab7189636.mp3',
    approved: false,
    v: 'd83b187a7dc2',
  },
  svart: {
    file: '65932a53ece1419d.mp3',
    approved: false,
    v: 'b34053c748ad',
  },
  bleikt: {
    file: '8b59ecdf709220c4.mp3',
    approved: false,
    v: 'e10e077b02b7',
  },
  einlitt: {
    file: '49dba3b069dc616b.mp3',
    approved: false,
    v: '4710fd918753',
  },
  'til að hlýja sér': {
    file: 'f325b64337d9d753.mp3',
    approved: false,
    v: 'b80a58578797',
  },
  'til að verja sig': {
    file: '7c9f2dbe92fd21e2.mp3',
    approved: false,
    v: 'ef669e09443e',
  },
  'til að líta vel út': {
    file: 'fe79651135e87de3.mp3',
    approved: false,
    v: 'ea7915a21d35',
  },
  'til að líða vel': {
    file: '14f0db93976fdfed.mp3',
    approved: false,
    v: 'a87240dc6d53',
  },
  íþróttamenn: {
    file: '6849ea88f04ccf82.mp3',
    approved: false,
    v: '6948cf174b54',
  },
  inni: {
    file: '22243f75604b645a.mp3',
    approved: false,
    v: 'f4ecfcd1faa6',
  },
  'í íþróttum': {
    file: 'afab82af54c6a7c7.mp3',
    approved: false,
    v: 'f6bdce75cfd9',
  },
  'á hátíð': {
    file: 'd287fbfd5255d303.mp3',
    approved: false,
    v: '112b71087266',
  },
  'Maður klæðist því ___.': {
    file: '7e9b493dc1fe1916.mp3',
    approved: false,
    v: 'f0361e5f2f50',
  },
  'Þetta er ___ sem er ___. Maður notar það ___.': {
    file: '20e349534f5dc01a.mp3',
    approved: false,
    v: '929b828a2eb0',
  },
  'Það er ___ og hentar vel ___.': {
    file: '4ababec58eddc067.mp3',
    approved: false,
    v: '75b5f2829cf3',
  },
  'Þetta er úlpa. Hún er blá.': {
    file: 'dc81e229dead263f.mp3',
    approved: false,
    v: '414aa376765d',
  },
  'Þetta er peysa sem er rauð. Maður klæðist henni á veturna.': {
    file: 'c884db635c2406b3.mp3',
    approved: false,
    v: 'ebf70c097e73',
  },
  'Þetta er jakki sem er úr leðri. Maður notar hann á veturna. Hann er svartur og hentar vel í kulda.':
    {
      file: '41f1f95f304b15dd.mp3',
      approved: false,
      v: '1f104d5b9671',
    },
  bók: {
    file: '0253c3d11a009b41.mp3',
    approved: false,
    v: '40ac8f2f48e9',
  },
  penni: {
    file: 'db44efcb22dded32.mp3',
    approved: false,
    v: '1ca9a36597cc',
  },
  blýantur: {
    file: 'f3cef931c7be84b2.mp3',
    approved: false,
    v: '5f3878d760ca',
  },
  tölva: {
    file: '141742b5b991038b.mp3',
    approved: false,
    v: 'a9bf55053966',
  },
  stílabók: {
    file: '4e4c6a03fde0c355.mp3',
    approved: false,
    v: '0cc15e3d0bf5',
  },
  strokleður: {
    file: 'bd6e38796420f6f7.mp3',
    approved: false,
    v: 'e491730341dd',
  },
  reglustika: {
    file: '95bb7dd990d42c4b.mp3',
    approved: false,
    v: '7678a3a7aaac',
  },
  reiknivél: {
    file: '1865a628e19d9a4b.mp3',
    approved: false,
    v: '2468787e0065',
  },
  taska: {
    file: '3151851e02cc9209.mp3',
    approved: false,
    v: 'c1682dc2d456',
  },
  skólastofa: {
    file: '5b8d6254bb0382c8.mp3',
    approved: false,
    v: 'fc04fc5caf99',
  },
  matsalur: {
    file: '275a49b185bfb0d2.mp3',
    approved: false,
    v: 'cc3946d85cb5',
  },
  íþróttasalur: {
    file: 'b3fcb3060b5ea606.mp3',
    approved: false,
    v: '66710d64cf62',
  },
  gangur: {
    file: '9449920947bb8235.mp3',
    approved: false,
    v: '3b363746df95',
  },
  skrifstofa: {
    file: '03a0f667c67d9106.mp3',
    approved: false,
    v: '8007650f0f89',
  },
  námsráðgjafi: {
    file: '4d35f93220bffd64.mp3',
    approved: false,
    v: 'a1cd36a069cc',
  },
  bekkjarfélagi: {
    file: '3ff5f695a3e089a7.mp3',
    approved: false,
    v: '3f14aa42bb7e',
  },
  íslenska: {
    file: 'f2af59cd2f25aa54.mp3',
    approved: false,
    v: 'cb65ffa4b281',
  },
  stærðfræði: {
    file: 'e513fc399641a47c.mp3',
    approved: false,
    v: 'b72a41805558',
  },
  enska: {
    file: '4d9826fd3e60a5b1.mp3',
    approved: false,
    v: 'a86aeda20f0c',
  },
  saga: {
    file: '936fccfc8fe9a540.mp3',
    approved: false,
    v: '8315947f7c05',
  },
  náttúrufræði: {
    file: '57cb42d24d31d646.mp3',
    approved: false,
    v: 'be7f132b9cc8',
  },
  íþróttir: {
    file: '377e8822becba2cc.mp3',
    approved: false,
    v: '64ba99214b59',
  },
  lestu: {
    file: 'f699a9df92872b86.mp3',
    approved: false,
    v: 'edee2070b8cc',
  },
  skrifaðu: {
    file: '6df9ae9dbc8130d2.mp3',
    approved: false,
    v: '9e3a4833d6ca',
  },
  hlustaðu: {
    file: '0381a8ec6ddc1f31.mp3',
    approved: false,
    v: '20882f196390',
  },
  svaraðu: {
    file: 'e5bf3bd13ff4f91c.mp3',
    approved: false,
    v: '5cd892a726de',
  },
  'merktu við': {
    file: '97e5304b6bd0e568.mp3',
    approved: false,
    v: 'd73b682eed24',
  },
  lýstu: {
    file: 'c95a95e63bdcf837.mp3',
    approved: false,
    v: 'f84c3f1e06ca',
  },
  'berðu saman': {
    file: 'bd1335a7af904b30.mp3',
    approved: false,
    v: 'ddce953a45a8',
  },
  útskýrðu: {
    file: '906eb5888b9591d2.mp3',
    approved: false,
    v: 'd1311c1dfd6f',
  },
  kennslubók: {
    file: 'e42640a936eb8f18.mp3',
    approved: false,
    v: 'bf759a0e3fe9',
  },
  verkefnablað: {
    file: 'ef31b2f8a35b7d8a.mp3',
    approved: false,
    v: '53b4bb3910bf',
  },
  listir: {
    file: '2fce83ea2cc06128.mp3',
    approved: false,
    v: 'ef872e0a9365',
  },
  danska: {
    file: '4579b81fa84c7700.mp3',
    approved: false,
    v: '952a2c0b4dfc',
  },
  félagsfræði: {
    file: 'c60db1cc8401a13a.mp3',
    approved: false,
    v: 'f0657afc2bdb',
  },
  efnafræði: {
    file: '73f95e222aae710e.mp3',
    approved: false,
    v: 'a8d85d0f75ad',
  },
  rökstyddu: {
    file: '7b3a27ce1d847c08.mp3',
    approved: false,
    v: '5b7aa9a9151a',
  },
  'dragðu saman': {
    file: 'd2d21cb4da5fb5d5.mp3',
    approved: false,
    v: 'c27634431000',
  },
  greindu: {
    file: '8d6652ed657b341e.mp3',
    approved: false,
    v: '99c2aa1192f3',
  },
  hluti: {
    file: 'af784fa16e3a454f.mp3',
    approved: false,
    v: '3e9b8812e789',
  },
  áhrif: {
    file: '698b5537756c0797.mp3',
    approved: false,
    v: 'f022305800fc',
  },
  breyting: {
    file: 'd0c60eb4ed7a99fb.mp3',
    approved: false,
    v: '907f0a9333aa',
  },
  mikilvægur: {
    file: '22c92e2966109438.mp3',
    approved: false,
    v: '228c57359cda',
  },
  einstaklingur: {
    file: 'fcffc6be2e87a72c.mp3',
    approved: false,
    v: '31374aad821a',
  },
  starf: {
    file: '88b971bd1bdc3571.mp3',
    approved: false,
    v: 'a1219c074bf0',
  },
  auka: {
    file: 'b140b2416ae36d44.mp3',
    approved: false,
    v: 'bd328e4a480f',
  },
  meðferð: {
    file: 'c7ac26f026526c3f.mp3',
    approved: false,
    v: '8a0acc10aaf8',
  },
  heimild: {
    file: '73ae2568d784ccb6.mp3',
    approved: false,
    v: '1342361f5fd4',
  },
  greina: {
    file: '2bfbaf1660b7f1ed.mp3',
    approved: false,
    v: '449176c9214d',
  },
  tengja: {
    file: 'a5364b65194238bf.mp3',
    approved: false,
    v: '536d9af0335a',
  },
  hugmynd: {
    file: '5341f979870a093d.mp3',
    approved: false,
    v: '37ebbfd1a381',
  },
  lesum: {
    file: '5701968d1fd98284.mp3',
    approved: false,
    v: 'f8efa2e24108',
  },
  skrifum: {
    file: 'e8a04790250b1a0b.mp3',
    approved: false,
    v: '72a5732eebe6',
  },
  hlustum: {
    file: 'd27e879f6a5e2c81.mp3',
    approved: false,
    v: '18aa99e4c081',
  },
  tölum: {
    file: 'a46e949cb5cfeab2.mp3',
    approved: false,
    v: 'fc8e6478a5dd',
  },
  reiknum: {
    file: '12292d33d468607e.mp3',
    approved: false,
    v: '4ab13199c932',
  },
  svörum: {
    file: 'd779bf34a1674307.mp3',
    approved: false,
    v: '745b0457a590',
  },
  spyrjum: {
    file: '1a6cc2cc96de47f0.mp3',
    approved: false,
    v: 'c04521ee9fd3',
  },
  'vinnum saman': {
    file: 'ee45f1822ce4cf29.mp3',
    approved: false,
    v: 'c008d693b231',
  },
  vinur: {
    file: '8ce639fdb829defb.mp3',
    approved: false,
    v: 'c3675124237e',
  },
  umsjónarkennari: {
    file: '1277f3027194613a.mp3',
    approved: false,
    v: 'ea0b85091f77',
  },
  túlkur: {
    file: '1ed4ce5994abe49e.mp3',
    approved: false,
    v: '9571f126634e',
  },
  'í skólastofunni': {
    file: '349612218ed5a070.mp3',
    approved: false,
    v: '4953265e13c1',
  },
  'á bókasafninu': {
    file: '2af2ce897ca7ee93.mp3',
    approved: false,
    v: 'c5546b82f7b6',
  },
  'í íþróttasalnum': {
    file: 'e97fb98464baa62e.mp3',
    approved: false,
    v: '250889035383',
  },
  'í matsalnum': {
    file: '92054d4a8adfb2ec.mp3',
    approved: false,
    v: 'c74186a822af',
  },
  'á ganginum': {
    file: '8cdce37b7a35a152.mp3',
    approved: false,
    v: '6371fadbe440',
  },
  'á skrifstofunni': {
    file: '59efd4cfc5cc387b.mp3',
    approved: false,
    v: 'f19eedc5d5a3',
  },
  'hjá námsráðgjafa': {
    file: '0a8eeb180d8174ae.mp3',
    approved: false,
    v: '98e8b24398b5',
  },
  'í frímínútum': {
    file: '5643e1d70464868b.mp3',
    approved: false,
    v: '844280e84ca3',
  },
  'eftir skóla': {
    file: '87cfced016b2d810.mp3',
    approved: false,
    v: 'a2ac89e6e68b',
  },
  'í hádeginu': {
    file: '007496ded6c36588.mp3',
    approved: false,
    v: 'f31e1dab16f1',
  },
  'á mánudögum': {
    file: '30b91b2a0d857a8d.mp3',
    approved: false,
    v: '16ee84e13b94',
  },
  'í prófinu': {
    file: 'd5c3c93ffa4239da.mp3',
    approved: false,
    v: '553db5d7c6ea',
  },
  'fyrir próf': {
    file: '6872cc1e9f0d5f1f.mp3',
    approved: false,
    v: 'f0829b1ee234',
  },
  'í lok annar': {
    file: 'fca5a844e4f3f752.mp3',
    approved: false,
    v: '21280f1a1ac7',
  },
  'Ég er ___.': {
    file: 'c5c84992c8d83eac.mp3',
    approved: false,
    v: '7516ca2da47c',
  },
  'Við ___ í tímanum.': {
    file: 'eb1ed98c2c301ebc.mp3',
    approved: false,
    v: '29bd68f88af7',
  },
  'Kennarinn segir: ___!': {
    file: 'cc9c879502d069a0.mp3',
    approved: false,
    v: '02ad6fb7872b',
  },
  'Í ___ lærum við að ___.': {
    file: '20ce928a7393e6aa.mp3',
    approved: false,
    v: '3343dab48c0b',
  },
  'Ég þarf ___ til að ___.': {
    file: '92d334618a6ea644.mp3',
    approved: false,
    v: '67efb32a4f15',
  },
  'Kennarinn biður okkur að ___.': {
    file: '3e0a03d1b3f7266f.mp3',
    approved: false,
    v: 'dfdecbc291be',
  },
  'Ég skil ekki ___. Getur þú hjálpað mér?': {
    file: '6ae11221a80e6af0.mp3',
    approved: false,
    v: 'dc8ce1c32d9f',
  },
  'Í dag lærðum við um ___.': {
    file: '6cc6c41a24b20fbb.mp3',
    approved: false,
    v: '04a68d46c8cc',
  },
  '___ skiptir máli vegna þess að ___.': {
    file: 'f48ac25cd9907151.mp3',
    approved: false,
    v: '9f4aa2aee0b5',
  },
  'Ég er sammála/ósammála af því að ___.': {
    file: '12f320b091d4888a.mp3',
    approved: false,
    v: '9d25ad51dd07',
  },
  'Hvað finnst þér um ___?': {
    file: '0f4c53815ca42310.mp3',
    approved: false,
    v: '8bd1f82d66a5',
  },
  'Þetta er bók. Ég er í skólastofunni. Við lesum í tímanum.': {
    file: '16bd51157bb56809.mp3',
    approved: false,
    v: '1dc0fb4a99c9',
  },
  'Í stærðfræði lærum við að reikna. Ég þarf reiknivél til að reikna. Kennarinn biður okkur að svara.':
    {
      file: 'f09399a86c0162d5.mp3',
      approved: false,
      v: '28d6cb94f895',
    },
  'Í dag lærðum við um breytingar á loftslagi. Þær skipta máli vegna þess að þær hafa áhrif á alla. Hvað finnst þér um það?':
    {
      file: '74f185e2260b737b.mp3',
      approved: false,
      v: 'daab0dbe68fa',
    },
  'Það heyrist ___ í því.': {
    file: 'dedf8b3679aef853.mp3',
    approved: false,
    v: '08d3704b064c',
  },
  'Það ___.': {
    file: '8336c35da9319b0d.mp3',
    approved: false,
    v: '2f4ee69caf41',
  },
  'Það er ___ viðkomu.': {
    file: 'b956e1512e4948d7.mp3',
    approved: false,
    v: '5a20cc486637',
  },
  'Það sést oftast ___ vegna þess að ___.': {
    file: '2c81a573dc0c6bcc.mp3',
    approved: false,
    v: '6961c6d8b2ea',
  },
  kjúklingur: {
    file: 'f5d75e5e31d3cba2.mp3',
    approved: false,
    v: 'e424b4c6d67f',
  },
  lambakjöt: {
    file: 'bed9e61e0fc8d573.mp3',
    approved: false,
    v: '2ce8bc69ba00',
  },
  svínakjöt: {
    file: '47653b02415783c1.mp3',
    approved: false,
    v: 'ff9c50c71f2b',
  },
  egg: {
    file: '34707c3f40dfa20c.mp3',
    approved: false,
    v: '92cc3a6c886b',
  },
  hrísgrjón: {
    file: '97b72771060d98cc.mp3',
    approved: false,
    v: '34131cd4f5fc',
  },
  góð: {
    file: '87dc4d926b07eed7.mp3',
    approved: false,
    v: '996f98750564',
  },
  vond: {
    file: 'c3b18a50cec11964.mp3',
    approved: false,
    v: 'c3d656fa5c22',
  },
  engin: {
    file: '2e1a21a4c4cbf1c5.mp3',
    approved: false,
    v: 'ba00b80853a5',
  },
  fersk: {
    file: '369c627ea9add1c2.mp3',
    approved: false,
    v: '47f8baf5eb68',
  },
  sterk: {
    file: '4aaa7f4bddf1bbb8.mp3',
    approved: false,
    v: 'd199bdb5d9b1',
  },
  mild: {
    file: '8290c583738717f6.mp3',
    approved: false,
    v: '73c0a1578a71',
  },
  sæt: {
    file: '89601ce4151091ae.mp3',
    approved: false,
    v: 'cca544eb44b3',
  },
  beisk: {
    file: '1aaf026e03cfbb5f.mp3',
    approved: false,
    v: 'a484f879fb5a',
  },
  strætó: {
    file: 'e6214f80ceea9c1d.mp3',
    approved: false,
    v: '42864d3b2c1b',
  },
  hjúkrunarfræðingur: {
    file: '45afea5a6585eabc.mp3',
    approved: false,
    v: 'a99be57e2f2b',
  },
  bílstjóri: {
    file: '95e526b83a3d8fb5.mp3',
    approved: false,
    v: '985870b63d91',
  },
  'Þessi manneskja er ___ og er þekkt fyrir ___.': {
    file: 'b8203a7db0e04b6d.mp3',
    approved: false,
    v: '41def4a08dba',
  },
  'Þetta er kona sem er há. Hún er ung og með gleraugu. Hún vinnur sem læknir.': {
    file: 'de99a20614501cb8.mp3',
    approved: false,
    v: '16f2d4381dde',
  },
  heilsugæsla: {
    file: '920ad427410542a7.mp3',
    approved: false,
    v: '9177d2fc0a22',
  },
  moska: {
    file: '662b28624453c67b.mp3',
    approved: false,
    v: '779bda5350a1',
  },
  býr: {
    file: 'ca62ccb8dc0c4cf9.mp3',
    approved: false,
    v: '74d8366ac8c4',
  },
  'hvílir sig': {
    file: '4209337432e4fc9d.mp3',
    approved: false,
    v: '782b5f785b5e',
  },
  'stundar íþróttir': {
    file: 'ebdc72b78ae49aa5.mp3',
    approved: false,
    v: 'd5ed9f0e6173',
  },
  'skemmtir sér': {
    file: '6b5ba29ebbfe9cd2.mp3',
    approved: false,
    v: '663168b27e80',
  },
  '___ fara þangað oftast ___.': {
    file: '753624c4d6c033d1.mp3',
    approved: false,
    v: 'd9aacb70669a',
  },
  kjóll: {
    file: 'de35fc20bbdb3b65.mp3',
    approved: false,
    v: 'a64f9cd4d728',
  },
  slæða: {
    file: 'd62838f45f40e0cf.mp3',
    approved: false,
    v: 'b15c3de43501',
  },
  'með mynstri': {
    file: '3a268f51065b3115.mp3',
    approved: false,
    v: 'a0afa9510c2a',
  },
  hlýtt: {
    file: '11eff71a31d7fb1f.mp3',
    approved: false,
    v: 'aed97db3c6d9',
  },
  'Ég skil ekki.': {
    file: 'a980c5aa0afeb2fe.mp3',
    approved: false,
    v: '8fa6008692ec',
  },
  sportbíll: {
    file: '31c87105aa428e3a.mp3',
    approved: false,
    v: 'bc0d775b2d8a',
  },
  'á lestarstöðinni': {
    file: 'b2fbb840b7aad6a0.mp3',
    approved: false,
    v: '0b19bdbdcd0e',
  },
  rófu: {
    file: '1fe3988dbc596581.mp3',
    approved: false,
    v: '06d1163e1e08',
  },
  tagl: {
    file: 'c87f466cc19fd586.mp3',
    approved: false,
    v: '0722ef1a5e55',
  },
  dindil: {
    file: '169aca563c0eacef.mp3',
    approved: false,
    v: 'd29ef75dee97',
  },
  sporð: {
    file: 'ecf763da2a5e9674.mp3',
    approved: false,
    v: '75673194eb62',
  },
  rófa: {
    file: '7f5d939e6e1c941c.mp3',
    approved: false,
    v: '9d0b8cbe6416',
  },
  dindill: {
    file: 'bed3072eedc53200.mp3',
    approved: false,
    v: '4077c1c694c7',
  },
  sporður: {
    file: '504b8e46799c1efb.mp3',
    approved: false,
    v: 'bdda753d4902',
  },
  geltir: {
    file: 'cec02c47d962f552.mp3',
    approved: false,
    v: '56c663fb513f',
  },
  galar: {
    file: '8fcfe6a0d87a5dce.mp3',
    approved: false,
    v: 'e0e48af5684a',
  },
  'plöntur og kjöt (alæta)': {
    file: '0843b384a83240c9.mp3',
    approved: false,
    v: '6436a089ded1',
  },
  'á sveitabæ': {
    file: '5315817d252e18e3.mp3',
    approved: false,
    v: '4cdcde6f3c0a',
  },
  'Þetta er ___ sem lifir ___.': {
    file: '93b0ac6ee4266b7a.mp3',
    approved: false,
    v: 'e38f91f0928b',
  },
  'Það er ___ viðkomu vegna þess að ___.': {
    file: 'fced1eb66477f941.mp3',
    approved: false,
    v: 'a4f566e85129',
  },
  'Þetta er dýr sem lifir í vatni. Það hefur hreistur og sporð. Það étur plöntur.': {
    file: 'fee19355e75a3fda.mp3',
    approved: false,
    v: '3e8ac3e2a10c',
  },
  'Ég held að þetta sé höfrungur vegna þess að hann syndir og lifir í sjónum. Þetta dýr er grátt og snjallt. Það er líkt hval en ólíkt fiski.':
    {
      file: 'f2863b57f12482eb.mp3',
      approved: false,
      v: '163f5486bdb7',
    },
  seigt: {
    file: '7f85dccce6884491.mp3',
    approved: false,
    v: '94b229e8c52a',
  },
  reiðhjól: {
    file: '2b65b98310171cec.mp3',
    approved: false,
    v: 'f7fda6ed198e',
  },
  drynur: {
    file: '46d4d290f6b4e3bd.mp3',
    approved: false,
    v: '6ec1900b1c8f',
  },
  'til að flytja vörur': {
    file: '8d13992b0fe951ed.mp3',
    approved: false,
    v: '46be8f671011',
  },
  'til að bjarga fólki': {
    file: '2b8dc91b3559c46c.mp3',
    approved: false,
    v: '6d14c84b3510',
  },
  'læknar fólk': {
    file: 'def27851fbb32c5f.mp3',
    approved: false,
    v: '3428bfa86b26',
  },
  keppir: {
    file: '661a03dd3273ef52.mp3',
    approved: false,
    v: 'dc1532bbf984',
  },
  'skapar list': {
    file: 'cccb2b0ab106da76.mp3',
    approved: false,
    v: '21936fe5cdc2',
  },
  'úti á landi/í sveitinni': {
    file: '85d3726b118578b0.mp3',
    approved: false,
    v: 'd277dd8f9f77',
  },
  'Það er byggt ___.': {
    file: 'd69938e8bc3cf0d0.mp3',
    approved: false,
    v: '326e518e4580',
  },
  'Það er byggt ___ sem er ___.': {
    file: '45f29a142a25ddc2.mp3',
    approved: false,
    v: '50ae1fa2d290',
  },
  'Þetta er safn sem er í borginni. Fólk fer þangað til að læra og skoða list.': {
    file: '787bdb4654bfebf0.mp3',
    approved: false,
    v: '3c48c33a0668',
  },
  teygjanlegt: {
    file: '162e2507a7acd5e9.mp3',
    approved: false,
    v: '1a86f02f5d94',
  },
  skólameistari: {
    file: 'a6be707c19eebeb3.mp3',
    approved: false,
    v: '7f6e4542a718',
  },
  'ræðum saman': {
    file: '20c253b7737ef681.mp3',
    approved: false,
    v: '421042133828',
  },
  'kynnum verkefni': {
    file: 'df9ada83d3749eb6.mp3',
    approved: false,
    v: '8790411846ad',
  },
};

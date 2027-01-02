import type { PaperSlot, PaperTask } from '@shared/components/PaperTasks';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): what shifts, and above all
 * why. Nothing is calculated. Never take a task from a class test, which is confidential.
 */

// ---------------------------------------------------------- 1. four disturbances

const SO3: PaperTask = {
  id: 'alag-so3',
  heading: 'Fjórar breytingar, fjórar skýringar',
  task: [
    '{2SO₂(g) + O₂(g) ⇌ 2SO₃(g)}, {ΔH < 0}',
    'Kerfið er í jafnvægi í lokuðu íláti með stimpli. Ein breyting er gerð í einu.',
  ],
  parts: [
    'Meira af O₂ er dælt inn.',
    'Stimplinum er ýtt niður svo að rúmmálið minnkar.',
    'Hitinn er hækkaður.',
    'Hvata er bætt við.',
  ],
  solution: [
    'a) Til hægri. Q lækkar því hvarfefni bættist við, og hvarfið fer þá til hægri þar til Q = K. K breytist ekki.',
    'b) Til hægri. Þrjú mól af gasi eru vinstra megin en tvö hægra megin. Þrýstingurinn lækkar á ný þegar hvarfið fer þangað sem færri mól eru. K breytist ekki.',
    'c) Til vinstri. Hvarfið er útvermið til hægri, svo varmi er eins og myndefni. Þegar hitinn hækkar fer hvarfið í innvermnu áttina. Hér lækkar K.',
    'd) Ekkert hliðrast. Hvatinn flýtir hvarfinu jafn mikið í báðar áttir. Jafnvægi næst fyrr en er á sama stað.',
  ],
  checks: [
    { id: 'attir', text: 'Við hverja breytingu er bæði átt og skýring.' },
    { id: 'mol', text: 'Í b) taldi ég mól af gasi báðum megin.' },
    { id: 'k', text: 'Ég skrifaði að aðeins hitinn breytir K.' },
    { id: 'hvati', text: 'Ég skrifaði að hvati flýtir hvarfinu í báðar áttir.' },
  ],
};
const PCL5: PaperTask = {
  id: 'alag-pcl5',
  heading: 'Fjórar breytingar, fjórar skýringar',
  task: [
    '{PCl₅(g) ⇌ PCl₃(g) + Cl₂(g)}, {ΔH > 0}',
    'Kerfið er í jafnvægi í lokuðu íláti með stimpli. Ein breyting er gerð í einu.',
  ],
  parts: [
    'Cl₂ er fjarlægt.',
    'Stimplinum er lyft svo að rúmmálið eykst.',
    'Kerfið er kælt.',
    'Argoni er dælt inn við fast rúmmál.',
  ],
  solution: [
    'a) Til hægri. Q lækkar því myndefni var fjarlægt, og hvarfið fer þá til hægri þar til Q = K. K breytist ekki.',
    'b) Til hægri. Eitt mól af gasi er vinstra megin en tvö hægra megin. Þegar þrýstingurinn lækkar fer hvarfið þangað sem fleiri mól eru. K breytist ekki.',
    'c) Til vinstri. Hvarfið er innvermið til hægri, svo varmi er eins og hvarfefni. Þegar varmi er tekinn fer hvarfið í útvermnu áttina. Hér lækkar K.',
    'd) Ekkert hliðrast. Argon er ekki með í hvarfinu. Heildarþrýstingurinn hækkar en styrkur efnanna þriggja er sá sami, svo Q breytist ekki.',
  ],
  checks: [
    { id: 'attir', text: 'Við hverja breytingu er bæði átt og skýring.' },
    { id: 'mol', text: 'Í b) taldi ég mól af gasi báðum megin.' },
    { id: 'k', text: 'Ég skrifaði að aðeins hitinn breytir K.' },
    { id: 'argon', text: 'Ég skrifaði hvers vegna argon breytir ekki Q.' },
  ],
};

// --------------------------------------------- 2. an observation to the sign of ΔH

const COBALT: PaperTask = {
  id: 'litur-kobalt',
  heading: 'Lestu formerki ΔH úr lit',
  task: [
    '{[Co(H₂O)₆]²⁺(aq) + 4Cl⁻(aq)} {⇌ [CoCl₄]²⁻(aq) + 6H₂O(l)}',
    'Jónin vinstra megin er bleik en sú hægra megin blá. Lausnin er fjólublá við stofuhita. Hún verður blá í heitu vatni og bleik í ísbaði.',
  ],
  parts: [
    'Í hvora átt hliðrast jafnvægið þegar lausnin hitnar? Hvernig sést það?',
    'Er hvarfið útvermið eða innvermið til hægri? Rökstyddu.',
    'Hvort er K hærra í heitu vatni eða í ísbaði?',
    'Hvernig má gera lausnina bláa án þess að hita hana?',
  ],
  solution: [
    'a) Til hægri, því bláa jónin er myndefni og lausnin verður blá.',
    'b) Innvermið, ΔH > 0. Þegar varmi bætist við fer hvarfið í þá átt sem notar varma, og það er til hægri.',
    'c) Í heitu vatni. Þar er meira af myndefnum við jafnvægi.',
    'd) Bæta við Cl⁻, til dæmis úr saltsýru. Þá lækkar Q og hvarfið fer til hægri.',
  ],
  checks: [
    { id: 'litur', text: 'Ég notaði litinn til að segja hvor jónin er í meirihluta.' },
    { id: 'rok', text: 'Formerki ΔH er rökstutt með því hvert hvarfið fór við hitun.' },
    { id: 'k', text: 'Ég tengdi hliðrunina við stærð K.' },
    { id: 'jon', text: 'Í d) er jón sem er í jöfnunni, ekki bara „eitthvert efni“.' },
  ],
};
const BROWN_GAS: PaperTask = {
  id: 'litur-no2',
  heading: 'Lestu formerki ΔH úr lit',
  task: [
    '{2NO₂(g) ⇌ N₂O₄(g)}',
    'NO₂ er brúnt en N₂O₄ litlaust. Lokað glerrör með blöndunni er ljósbrúnt við stofuhita. Það dökknar í heitu vatni og verður næstum litlaust í ísbaði.',
  ],
  parts: [
    'Í hvora átt hliðrast jafnvægið þegar rörið er kælt? Hvernig sést það?',
    'Er hvarfið útvermið eða innvermið til hægri? Rökstyddu.',
    'Hvort er K hærra í heitu vatni eða í ísbaði?',
    'Blandan er í sprautu og stimplinum ýtt snöggt inn. Hvað verður um mólin af NO₂ þegar jafnvægi næst á ný?',
  ],
  solution: [
    'a) Til hægri, því brúna gasið eyðist og litlausa gasið myndast.',
    'b) Útvermið, ΔH < 0. Þegar varmi er tekinn fer hvarfið í þá átt sem gefur frá sér varma, og það er til hægri.',
    'c) Í ísbaði. Þar er meira af myndefninu við jafnvægi.',
    'd) Þeim fækkar. Tvö mól af gasi eru vinstra megin en eitt hægra megin, svo hvarfið fer til hægri þegar þrýstingurinn hækkar.',
  ],
  checks: [
    { id: 'litur', text: 'Ég notaði litinn til að segja hvort gasið er í meirihluta.' },
    { id: 'rok', text: 'Formerki ΔH er rökstutt með því hvert hvarfið fór við kælingu.' },
    { id: 'k', text: 'Ég tengdi hliðrunina við stærð K.' },
    { id: 'mol', text: 'Í d) taldi ég mól af gasi báðum megin.' },
  ],
};

// ------------------------------------------------- 3. why the factory compromises

const FACTORY: PaperTask = {
  id: 'verksmidja',
  heading: 'Hvers vegna svona heitt?',
  task: [
    '{N₂(g) + 3H₂(g) ⇌ 2NH₃(g)}, {ΔH < 0}',
    'Ammóníak er framleitt við um 450 °C og yfir 150 atm, með járnhvata. Nemandi segir: „Hvarfið er útvermið, svo það væri betra að hafa kalt.“',
  ],
  parts: [
    'Hvað er rétt hjá nemandanum?',
    'Hvers vegna er samt hitað?',
    'Hvers vegna er þrýstingurinn hafður svona hár?',
    'Hvaða gagn er að hvatanum ef hann hliðrar ekki jafnvæginu?',
  ],
  solution: [
    'a) Við lægri hita er K hærra, svo meira væri af NH₃ við jafnvægi.',
    'b) Við lágan hita er hvarfið svo hægt að jafnvægi næst varla. Betra er að fá minni heimtur hratt en miklar heimtur aldrei.',
    'c) Fjögur mól af gasi eru vinstra megin en tvö hægra megin. Hár þrýstingur hliðrar jafnvæginu til hægri.',
    'd) Hann flýtir hvarfinu, svo jafnvægi næst á styttri tíma. Þá er líka hægt að hafa kaldara en annars og fá hærra K.',
  ],
  checks: [
    {
      id: 'tvennt',
      text: 'Ég greindi á milli þess hve langt hvarfið fer og hve hratt það gengur.',
    },
    { id: 'k', text: 'Ég skrifaði að K er hærra við lægri hita.' },
    { id: 'mol', text: 'Ég taldi mól af gasi báðum megin.' },
    { id: 'hvati', text: 'Ég skrifaði að hvati breytir hraðanum en ekki K.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [[SO3, PCL5], [COBALT, BROWN_GAS], FACTORY];

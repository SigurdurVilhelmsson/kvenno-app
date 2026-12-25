/**
 * Reads the lab-report criteria from content/lab-reports/ and refuses anything it cannot stand
 * behind: the report standard (skyrsla.yaml: chapters and their rules, the three hand-ins, the
 * marking sheet's rows) and one sheet per lab (tilraunir/<lab>.yaml).
 *
 * The YAML is Icelandic, for the teachers who edit it; what this module returns has English
 * keys, for the code that reads it. content/lab-reports/README.md explains the files.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parse } from 'yaml';

import { findInvisible } from '../islenskubraut/text.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const CONTENT_DIR = resolve(ROOT, 'content/lab-reports');

/** The marking sheet is out of 100, and the grade is the points divided by ten. */
export const TOTAL_POINTS = 100;

/** How a lab fills a rule of the standard: with parts judged one by one, or a list to compare with. */
const LAB_FILLS = ['lidir', 'vidmid'];

/** The key under a chapter where a lab sheet adds criteria of its own. */
const EXTRA_KEY = 'atridi';

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Words that must carry an Icelandic letter, written without it. Text pasted through a tool
 * that strips accents reads almost right, which is how such text has reached students before.
 * The first group are stems, so an ending may follow; the second are whole words.
 */
const FLATTENED_RE =
  /(^|[^a-záðéíóúýþæö])((fraedi|nidurstod|skyrsl|utreikn|maeling|jofnu|lokaord|framkvaemd|vinnusedil|utskyr|efnajofn|hvarfid|vidmid)|(taeki|toflu|syru|adeins|thad|med|thegar)(?![a-záðéíóúýþæö]))/i;

function assert(condition, message) {
  if (!condition) throw new Error(`lab-reports content: ${message}`);
}

function checkString(value, where) {
  assert(typeof value === 'string' && value.trim().length > 0, `${where} must be non-empty text`);
  assert(value === value.trim(), `${where} starts or ends with a space: "${value}"`);
  const invisible = findInvisible(value);
  assert(invisible.length === 0, `${where} contains ${invisible.join(', ')}: "${value}"`);
  assert(value === value.normalize('NFC'), `${where} is not NFC-normalised: "${value}"`);
  assert(
    !FLATTENED_RE.test(value),
    `${where} looks like Icelandic without its accents: "${value}"`
  );
}

function checkId(value, where) {
  assert(typeof value === 'string' && ID_RE.test(value), `${where} is not an id: "${value}"`);
}

function checkKeys(object, allowed, where) {
  assert(object && typeof object === 'object' && !Array.isArray(object), `${where} must be a map`);
  for (const key of Object.keys(object))
    assert(allowed.includes(key), `${where} has an unknown key "${key}"`);
}

function unique(ids, where) {
  const seen = new Set();
  for (const id of ids) {
    assert(!seen.has(id), `${where} repeats the id "${id}"`);
    seen.add(id);
  }
}

const TRANSLITERATE = {
  á: 'a',
  ð: 'd',
  é: 'e',
  í: 'i',
  ó: 'o',
  ú: 'u',
  ý: 'y',
  þ: 'th',
  æ: 'ae',
  ö: 'o',
  δ: 'd',
  π: 'pi',
  σ: 's',
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

/**
 * The id of one of a lab's own entries, made from its words so that the sheet stays plain text.
 * Reordering a list keeps every id; rewording an entry gives it a new one, and it is a new
 * criterion then.
 */
export function slug(text) {
  const ascii = [...text.toLowerCase()].map((char) => TRANSLITERATE[char] ?? char).join('');
  const words = ascii.split(/[^a-z0-9]+/).filter(Boolean);
  let id = '';
  for (const word of words) {
    if (id.length > 0 && id.length + 1 + word.length > 60) break;
    id = id ? `${id}-${word}` : word;
  }
  return id;
}

function loadYaml(file) {
  return parse(readFileSync(file, 'utf8'));
}

/** One rule of a chapter, as the standard writes it. */
function loadItem(item, chapterId) {
  const where = `skyrsla.yaml, ${chapterId}/${item?.id}`;
  checkKeys(item, ['id', 'texti', 'skyring', 'ur_tilraun', 'metur', 'adeins_endurgjof'], where);
  checkId(item.id, `${where}: id`);
  assert(item.id !== EXTRA_KEY, `${where}: "${EXTRA_KEY}" is the key for a lab's own criteria`);
  checkString(item.texti, `${where}: texti`);
  if (item.skyring !== undefined) checkString(item.skyring, `${where}: skyring`);
  assert(
    item.ur_tilraun === undefined || LAB_FILLS.includes(item.ur_tilraun),
    `${where}: ur_tilraun is "${item.ur_tilraun}", not one of ${LAB_FILLS.join(', ')}`
  );
  assert(
    item.metur === undefined || item.metur === 'kennari',
    `${where}: metur is "${item.metur}"; write kennari, or leave it out for the tool`
  );
  assert(
    item.adeins_endurgjof === undefined || item.adeins_endurgjof === true,
    `${where}: adeins_endurgjof is true or left out`
  );
  const judgedBy = item.metur === 'kennari' ? 'teacher' : 'tool';
  assert(
    !(judgedBy === 'teacher' && item.ur_tilraun),
    `${where}: a rule the teacher judges takes nothing from the lab sheet`
  );
  assert(
    !(judgedBy === 'teacher' && item.adeins_endurgjof),
    `${where}: a rule the teacher judges is never counted, so adeins_endurgjof says nothing`
  );
  return {
    id: item.id,
    text: item.texti,
    ...(item.skyring ? { note: item.skyring } : {}),
    judgedBy,
    feedbackOnly: item.adeins_endurgjof === true,
    ...(item.ur_tilraun ? { labFills: item.ur_tilraun } : {}),
  };
}

function loadLevels(levels, where) {
  assert(Array.isArray(levels) && levels.length >= 2, `${where} needs at least two levels`);
  let threshold = 0;
  return levels.map((level, i) => {
    const at = `${where}, level ${i + 1}`;
    checkKeys(level, ['heiti', 'stig', 'lagmark'], at);
    checkString(level.heiti, `${at}: heiti`);
    assert(Number.isInteger(level.stig) && level.stig >= 0, `${at}: stig must be a whole number`);
    if (i === 0) {
      assert(level.stig === 0, `${at}: the lowest level gives 0 points`);
      assert(level.lagmark === undefined, `${at}: the lowest level has no lagmark`);
    } else {
      assert(level.stig > levels[i - 1].stig, `${at}: each level gives more points than the last`);
    }
    if (level.lagmark !== undefined) {
      assert(
        typeof level.lagmark === 'number' && level.lagmark > 0 && level.lagmark <= 1,
        `${at}: lagmark is a share of the items, above 0 and at most 1`
      );
      assert(level.lagmark > threshold, `${at}: lagmark must rise from level to level`);
      threshold = level.lagmark;
    } else {
      assert(threshold === 0, `${at}: a level above one with a lagmark needs a higher lagmark`);
    }
    return {
      title: level.heiti,
      points: level.stig,
      ...(level.lagmark !== undefined ? { threshold: level.lagmark } : {}),
    };
  });
}

/** The report standard: chapters with their rules, hand-ins, and the marking sheet's rows. */
export function loadStandard(contentDir = CONTENT_DIR) {
  const doc = loadYaml(resolve(contentDir, 'skyrsla.yaml'));
  checkKeys(doc, ['kaflar', 'skil', 'fyrirgjof'], 'skyrsla.yaml');

  assert(Array.isArray(doc.kaflar) && doc.kaflar.length > 0, 'skyrsla.yaml has no kaflar');
  const chapters = doc.kaflar.map((chapter) => {
    const where = `skyrsla.yaml, kafli ${chapter?.id}`;
    checkKeys(chapter, ['id', 'heiti', 'atridi'], where);
    checkId(chapter.id, `${where}: id`);
    checkString(chapter.heiti, `${where}: heiti`);
    assert(Array.isArray(chapter.atridi) && chapter.atridi.length > 0, `${where} has no atridi`);
    const items = chapter.atridi.map((item) => loadItem(item, chapter.id));
    unique(
      items.map((item) => item.id),
      where
    );
    return { id: chapter.id, title: chapter.heiti, items };
  });
  unique(
    chapters.map((chapter) => chapter.id),
    'skyrsla.yaml, kaflar'
  );
  const chapterOf = new Map(chapters.map((chapter) => [chapter.id, chapter]));

  assert(Array.isArray(doc.skil) && doc.skil.length > 0, 'skyrsla.yaml has no skil');
  const handIns = doc.skil.map((handIn) => {
    const where = `skyrsla.yaml, skil ${handIn?.id}`;
    checkKeys(handIn, ['id', 'heiti', 'kaflar'], where);
    checkId(handIn.id, `${where}: id`);
    checkString(handIn.heiti, `${where}: heiti`);
    assert(Array.isArray(handIn.kaflar) && handIn.kaflar.length > 0, `${where} names no kaflar`);
    for (const id of handIn.kaflar) assert(chapterOf.has(id), `${where} names no kafli "${id}"`);
    unique(handIn.kaflar, where);
    return { id: handIn.id, title: handIn.heiti, chapters: handIn.kaflar };
  });
  unique(
    handIns.map((handIn) => handIn.id),
    'skyrsla.yaml, skil'
  );
  const handInOf = new Map(handIns.map((handIn) => [handIn.id, handIn]));

  assert(Array.isArray(doc.fyrirgjof) && doc.fyrirgjof.length > 0, 'skyrsla.yaml has no fyrirgjof');
  const rows = doc.fyrirgjof.map((row) => {
    const where = `skyrsla.yaml, fyrirgjof ${row?.id}`;
    checkKeys(row, ['id', 'heiti', 'skil', 'midad_vid', 'byggir_a', 'kennari', 'threp'], where);
    checkId(row.id, `${where}: id`);
    checkString(row.heiti, `${where}: heiti`);
    const levels = loadLevels(row.threp, where);
    assert(
      row.kennari === undefined || row.kennari === true,
      `${where}: kennari is true or left out`
    );
    if (row.kennari === true) {
      // A row only the teacher can set, such as the hand-in through Turnitin.
      for (const key of ['skil', 'midad_vid', 'byggir_a'])
        assert(row[key] === undefined, `${where}: a row the teacher sets has no ${key}`);
      for (const level of levels)
        assert(level.threshold === undefined, `${where}: a row the teacher sets has no lagmark`);
      return { id: row.id, title: row.heiti, handIn: null, teacherOnly: true, restsOn: [], levels };
    }
    assert(handInOf.has(row.skil), `${where}: skil names no hand-in "${row.skil}"`);
    const inHandIn = handInOf.get(row.skil).chapters;
    assert(
      Array.isArray(row.byggir_a) && row.byggir_a.length > 0,
      `${where} rests on nothing: name a kafli or a kafli/atridi under byggir_a`
    );
    unique(row.byggir_a, `${where}: byggir_a`);
    for (const ref of row.byggir_a) {
      assert(typeof ref === 'string', `${where}: byggir_a holds "${ref}"`);
      const [chapterId, itemId, more] = ref.split('/');
      assert(more === undefined && chapterOf.has(chapterId), `${where} rests on no kafli "${ref}"`);
      assert(
        inHandIn.includes(chapterId),
        `${where} rests on "${ref}", which the hand-in ${row.skil} does not hold`
      );
      if (itemId === undefined) continue;
      const item = chapterOf.get(chapterId).items.find((x) => x.id === itemId);
      assert(item, `${where} rests on no atridi "${ref}"`);
      assert(item.judgedBy === 'tool', `${where} rests on "${ref}", which the teacher judges`);
      assert(!item.feedbackOnly, `${where} rests on "${ref}", which says adeins_endurgjof`);
    }
    if (row.midad_vid !== undefined) {
      assert(
        handInOf.has(row.midad_vid),
        `${where}: midad_vid names no hand-in "${row.midad_vid}"`
      );
      assert(row.midad_vid !== row.skil, `${where}: midad_vid is the row's own hand-in`);
      const earlier = handInOf.get(row.midad_vid).chapters;
      for (const ref of row.byggir_a)
        assert(
          earlier.includes(ref.split('/')[0]),
          `${where} is compared with ${row.midad_vid}, which does not hold "${ref}"`
        );
    }
    return {
      id: row.id,
      title: row.heiti,
      handIn: row.skil,
      teacherOnly: false,
      ...(row.midad_vid ? { comparedWith: row.midad_vid } : {}),
      restsOn: row.byggir_a,
      levels,
    };
  });
  unique(
    rows.map((row) => row.id),
    'skyrsla.yaml, fyrirgjof'
  );
  const total = rows.reduce((sum, row) => sum + row.levels.at(-1).points, 0);
  assert(
    total === TOTAL_POINTS,
    `skyrsla.yaml: the rows' top levels add up to ${total} points, not ${TOTAL_POINTS}`
  );

  // Every rule the tool judges either counts towards a row or says that it is feedback only,
  // so that a rule cannot fall out of the marking unnoticed.
  for (const chapter of chapters) {
    const whole = rows.some((row) => row.restsOn.includes(chapter.id));
    for (const item of chapter.items) {
      if (item.judgedBy !== 'tool') continue;
      const counted = whole || rows.some((row) => row.restsOn.includes(`${chapter.id}/${item.id}`));
      const where = `skyrsla.yaml, ${chapter.id}/${item.id}`;
      assert(
        counted || item.feedbackOnly,
        `${where}: no row of fyrirgjof rests on it; add it to a row or say adeins_endurgjof: true`
      );
      assert(
        !(counted && item.feedbackOnly),
        `${where} says adeins_endurgjof, but a row of fyrirgjof rests on it`
      );
    }
  }

  return { chapters, handIns, rows };
}

/** One entry of a lab's list: plain text, or text with a clarification. */
function loadEntry(entry, where) {
  if (typeof entry === 'string') {
    checkString(entry, where);
    return { text: entry };
  }
  checkKeys(entry, ['texti', 'skyring'], where);
  checkString(entry.texti, `${where}: texti`);
  if (entry.skyring !== undefined) checkString(entry.skyring, `${where}: skyring`);
  return { text: entry.texti, ...(entry.skyring ? { note: entry.skyring } : {}) };
}

function loadList(list, where) {
  assert(Array.isArray(list) && list.length > 0, `${where} must be a list with something in it`);
  return list.map((entry, i) => loadEntry(entry, `${where}[${i + 1}]`));
}

/**
 * One lab, resolved against the standard: every chapter with the criteria a report on this lab
 * is judged by, and for each row of the marking sheet the criteria it rests on.
 */
export function loadLab(id, standard, contentDir = CONTENT_DIR) {
  const file = `tilraunir/${id}.yaml`;
  const doc = loadYaml(resolve(contentDir, file));
  const chapterIds = standard.chapters.map((chapter) => chapter.id);
  checkKeys(
    doc,
    ['id', 'ar', 'afangi', 'numer', 'heiti', 'vinnusedill', 'kennari', ...chapterIds],
    file
  );
  assert(doc.id === id, `${file} declares id "${doc.id}"`);
  checkId(id, `${file}: id`);
  assert([1, 2, 3].includes(doc.ar), `${file}: ar is ${doc.ar}, not 1, 2 or 3`);
  checkString(doc.afangi, `${file}: afangi`);
  assert(Number.isInteger(doc.numer) && doc.numer > 0, `${file}: numer is the lab's number`);
  checkString(doc.heiti, `${file}: heiti`);
  checkString(doc.vinnusedill, `${file}: vinnusedill`);

  const chapters = standard.chapters.map((chapter) => {
    const own = doc[chapter.id] ?? {};
    const where = `${file}, ${chapter.id}`;
    const fillable = chapter.items.filter((item) => item.labFills).map((item) => item.id);
    checkKeys(own, [...fillable, EXTRA_KEY], where);

    const items = [];
    for (const rule of chapter.items) {
      const base = {
        chapter: chapter.id,
        judgedBy: rule.judgedBy,
        feedbackOnly: rule.feedbackOnly,
      };
      const fill =
        own[rule.id] === undefined ? null : loadList(own[rule.id], `${where}.${rule.id}`);
      if (rule.labFills === 'lidir' && fill) {
        // The lab names the parts of the rule, and each part is judged by itself.
        const parent = {
          id: `${chapter.id}/${rule.id}`,
          text: rule.text,
          ...(rule.note ? { note: rule.note } : {}),
        };
        for (const entry of fill) {
          const part = slug(entry.text);
          assert(part, `${where}.${rule.id}: "${entry.text}" gives no id; put words in it`);
          items.push({
            id: `${parent.id}/${part}`,
            ...base,
            text: entry.text,
            ...(entry.note ? { note: entry.note } : {}),
            rule: parent,
            source: 'lab',
          });
        }
        continue;
      }
      if (rule.labFills === 'vidmid' && fill)
        for (const entry of fill)
          assert(!entry.note, `${where}.${rule.id}: an entry to compare with is plain text`);
      items.push({
        id: `${chapter.id}/${rule.id}`,
        ...base,
        text: rule.text,
        ...(rule.note ? { note: rule.note } : {}),
        ...(rule.labFills === 'vidmid' && fill
          ? { reference: fill.map((entry) => entry.text) }
          : {}),
        source: 'standard',
      });
    }

    if (own[EXTRA_KEY] !== undefined) {
      // A lab's own criterion counts where a row rests on the whole chapter, and nowhere else.
      assert(
        standard.rows.some((row) => row.restsOn.includes(chapter.id)),
        `${where}: no row of fyrirgjof rests on the whole chapter, so a lab cannot add atridi to it`
      );
      for (const entry of loadList(own[EXTRA_KEY], `${where}.${EXTRA_KEY}`)) {
        const part = slug(entry.text);
        assert(part, `${where}.${EXTRA_KEY}: "${entry.text}" gives no id; put words in it`);
        items.push({
          id: `${chapter.id}/${part}`,
          chapter: chapter.id,
          judgedBy: 'tool',
          feedbackOnly: false,
          text: entry.text,
          ...(entry.note ? { note: entry.note } : {}),
          source: 'lab',
        });
      }
    }
    unique(
      items.map((item) => item.id),
      where
    );
    return { id: chapter.id, title: chapter.title, items };
  });

  const teacher = doc.kennari ?? {};
  checkKeys(teacher, ['vidmid'], `${file}, kennari`);
  const teacherReference =
    teacher.vidmid === undefined
      ? []
      : loadList(teacher.vidmid, `${file}, kennari.vidmid`).map((entry) => {
          assert(!entry.note, `${file}, kennari.vidmid: a line of reference is plain text`);
          return entry.text;
        });

  const counted = (item) => item.judgedBy === 'tool' && !item.feedbackOnly;
  const rows = standard.rows.map((row) => {
    const items = [];
    for (const ref of row.restsOn) {
      const [chapterId, itemId] = ref.split('/');
      const chapter = chapters.find((x) => x.id === chapterId);
      for (const item of chapter.items) {
        if (!counted(item)) continue;
        if (itemId === undefined || item.id === ref || item.rule?.id === ref) items.push(item.id);
      }
    }
    assert(
      row.teacherOnly || items.length > 0,
      `${file}: the row ${row.id} of fyrirgjof rests on no criterion in this lab`
    );
    return { id: row.id, items };
  });

  return {
    id,
    year: doc.ar,
    course: doc.afangi,
    number: doc.numer,
    title: doc.heiti,
    worksheet: doc.vinnusedill,
    chapters,
    rows,
    teacherReference,
  };
}

/** The ids of the lab sheets on disk. */
export function labIds(contentDir = CONTENT_DIR) {
  return readdirSync(resolve(contentDir, 'tilraunir'))
    .filter((name) => name.endsWith('.yaml'))
    .map((name) => name.slice(0, -'.yaml'.length))
    .sort();
}

/** Every lab, by year and then by its number in the course. */
export function loadLabs(standard, contentDir = CONTENT_DIR) {
  return labIds(contentDir)
    .map((id) => loadLab(id, standard, contentDir))
    .sort((a, b) => a.year - b.year || a.number - b.number || a.id.localeCompare(b.id));
}

/** The standard and every lab, read and checked. */
export function loadAll(contentDir = CONTENT_DIR) {
  const standard = loadStandard(contentDir);
  return { standard, labs: loadLabs(standard, contentDir) };
}

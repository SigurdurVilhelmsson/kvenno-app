import { useRef, useState, type KeyboardEvent } from 'react';

import { useParams, useSearchParams, Link } from 'react-router-dom';

import { Container } from '@kvenno/shared/components';

import {
  DownloadButton,
  EggetButton,
  GameButton,
  PictureCardsButton,
  TextiButton,
  WordListButton,
} from '../components/DownloadButton';
import { FleiriUrraedi } from '../components/FleiriUrraedi';
import { DrogContext, HljodCredit, useAnyClip } from '../components/Hlusta';
import { LEVELS, LevelSelector } from '../components/LevelSelector';
import { MalContext, MalPicker, useMal } from '../components/Mal';
import { ArasaacCredit, hasPictures } from '../components/Pictogram';
import type { PageTitle } from '../components/Sheet';
import { SpjaldPreview } from '../components/SpjaldPreview';
import { SpurningaSpjald } from '../components/SpurningaSpjald';
import { getCategoryById } from '../data';
import { egget } from '../data/egget';
import { giskaleikur } from '../data/giskaleikur';
import { myndir } from '../data/myndir';
import { texti } from '../data/texti';
import { Category, Level, sheetHasPictures } from '../data/types';
import { useDrog } from '../drog';

type ViewTab = 'spurningaspjald' | 'ordafordi' | 'setningarammar';

// The printed card's page order (`PAGES` in Sheet.tsx), so the preview reads as the PDF does.
const TABS: { id: ViewTab; label: PageTitle }[] = [
  { id: 'ordafordi', label: 'Orðaforði' },
  { id: 'setningarammar', label: 'Setningarammar' },
  { id: 'spurningaspjald', label: 'Spurningaspjald' },
];

/** The level lives in the URL (`?stig=B1`), so a card can be bookmarked and shared. */
function parseLevel(value: string | null): Level {
  return LEVELS.find((l) => l.value === value)?.value ?? 'A1';
}

export function SpjaldPage() {
  const { flokkur } = useParams<{ flokkur: string }>();
  const category = getCategoryById(flokkur || '');
  const [searchParams, setSearchParams] = useSearchParams();
  const level = parseLevel(searchParams.get('stig'));
  // Keeps any other parameter, such as `?drog`, which shows the links still awaiting approval.
  const setLevel = (next: Level) =>
    setSearchParams(
      (params) => {
        params.set('stig', next);
        return params;
      },
      { replace: true }
    );
  // Drafts show while they are live (`DROG_BIRT`) or under `?drog`; only `?drog` marks them.
  const { show: drafts, marks, asked } = useDrog();
  const [mal, setMal] = useMal(drafts);
  const [activeTab, setActiveTab] = useState<ViewTab>(TABS[0].id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Arrow keys, Home and End move between tabs, as in the WAI-ARIA tabs pattern.
  const onTabKeyDown = (event: KeyboardEvent, index: number) => {
    const last = TABS.length - 1;
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : event.key === 'ArrowLeft'
          ? (index + last) % TABS.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    setActiveTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  if (!category) {
    return (
      <Container className="py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-warm-900 mb-4">Flokkur fannst ekki</h1>
        <p className="text-warm-600 mb-8">
          Þessi flokkur er ekki til. Veldu annan flokk af forsíðunni.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-warm-600 hover:text-warm-900 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Til baka
        </Link>
      </Container>
    );
  }

  return (
    <Container className="py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Brauðmolaslóð" className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-warm-500 hover:text-warm-900 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Allir flokkar
        </Link>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <div
          className="inline-flex items-center gap-3 px-5 py-3 rounded-xl text-white"
          style={{ backgroundColor: category.color }}
        >
          <span className="text-3xl">{category.icon}</span>
          <h1 className="font-heading text-2xl font-bold">{category.name}</h1>
        </div>
        <p className="text-warm-600">{category.description}</p>
        {category.draft && marks && (
          <p
            role="note"
            className="mt-4 rounded-xl border border-warm-300 bg-warm-100 px-4 py-3 text-sm text-warm-800"
          >
            Drög: kennari hefur ekki enn farið yfir þetta spjald.
          </p>
        )}
      </div>

      {/* Level selector */}
      <div className="mb-8">
        <h2
          id="erfidleikastig"
          className="font-heading text-sm font-semibold text-warm-500 uppercase tracking-wider mb-3"
        >
          Veldu erfiðleikastig
        </h2>
        <LevelSelector
          selected={level}
          onChange={setLevel}
          color={category.color}
          labelledBy="erfidleikastig"
        />
        <div className="mt-4">
          <MalPicker drafts={drafts} marks={marks} value={mal} onChange={setMal} />
        </div>
      </div>

      {/* The card and its word list; the A1 picture cards once the build renders them, which is
          by the approved pictures alone (`sheetHasPictures`), drafts or no; the guessing game
          (C13), the talk-to-write sheet (C14), the can-do sheet (C16) and the sentence builder
          (C9) once a teacher has confirmed them, or while drafts show */}
      <div className="mb-10 flex flex-wrap items-center gap-4">
        <DownloadButton categoryId={category.id} level={level} color={category.color} />
        <WordListButton categoryId={category.id} level={level} color={category.color} />
        {level === 'A1' && sheetHasPictures(category, myndir[category.id]) && (
          <PictureCardsButton categoryId={category.id} color={category.color} />
        )}
        {giskaleikur[category.id] && (giskaleikur[category.id].confirmed || drafts) && (
          <GameButton categoryId={category.id} level={level} color={category.color} />
        )}
        {texti[category.id] && (texti[category.id].confirmed || drafts) && (
          <TextiButton categoryId={category.id} level={level} color={category.color} />
        )}
        {egget[category.id] && (egget[category.id].confirmed || drafts) && (
          <EggetButton categoryId={category.id} level={level} color={category.color} />
        )}
        {/* Read off the category's tags, not the sentences, which load only with their page. */}
        {category.builder?.some((b) => b.level === level && (b.confirmed || drafts)) && (
          <Link
            to={`/smidur/${category.id}`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold border-2 text-warm-900 hover:bg-warm-100 transition-colors"
            style={{ borderColor: category.color }}
          >
            Setningasmiður
          </Link>
        )}
      </div>

      {/* Tab navigation */}
      <div className="mb-6">
        <div
          role="tablist"
          aria-label="Hlutar spjaldsins"
          className="flex gap-1 p-1 bg-warm-100 rounded-xl max-w-lg mx-auto"
        >
          {TABS.map((tab, index) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`flipi-${tab.id}`}
                aria-selected={selected}
                aria-controls="spjald-synishorn"
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={`flex-1 min-w-0 px-3 py-2 text-sm font-semibold rounded-lg transition-all phone:px-1 phone:text-xs ${
                  selected
                    ? 'bg-surface-raised text-warm-900 shadow-xs'
                    : 'text-warm-600 hover:text-warm-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview content */}
      <div
        role="tabpanel"
        id="spjald-synishorn"
        aria-labelledby={`flipi-${activeTab}`}
        tabIndex={0}
        className="max-w-lg mx-auto"
      >
        {/* Recordings play when approved, every one under ?drog, and while the drafts are live
            every one not heard as wrong (REVIEW-QUEUE C15). `asked`, not `marks`: with the switch
            off `marks` is true on every page, and every draft would play for students. */}
        <DrogContext.Provider value={asked}>
          <MalContext.Provider value={mal}>
            {activeTab === 'spurningaspjald' && (
              <SpurningaSpjald category={category} level={level} />
            )}
            {activeTab !== 'spurningaspjald' && (
              <SpjaldPreview category={category} level={level} view={activeTab} />
            )}
            <CardAudioCredit category={category} level={level} />
          </MalContext.Provider>
        </DrogContext.Provider>
      </div>
      {activeTab === 'spurningaspjald' && level === 'A1' && hasPictures(category.id) && (
        <ArasaacCredit className="max-w-lg mx-auto mt-4" />
      )}

      <FleiriUrraedi
        categoryId={category.id}
        level={level}
        drafts={drafts}
        marks={marks}
        className="max-w-lg mx-auto mt-12"
      />
    </Container>
  );
}

/** The voice's credit, under the card whenever any of its texts has a recording that plays. */
function CardAudioCredit({ category, level }: { category: Category; level: Level }) {
  const texts = [
    ...category.subCategories.flatMap((s) => s.options),
    ...category.guidingQuestions.flatMap(
      (q) => q.answers.find((a) => a.level === level)?.options ?? []
    ),
    ...(category.sentenceFrames.find((f) => f.level === level)?.frames ?? []),
    ...category.examples.filter((e) => e.level === level).map((e) => e.text),
  ];
  return useAnyClip(texts) ? <HljodCredit className="mt-4" /> : null;
}

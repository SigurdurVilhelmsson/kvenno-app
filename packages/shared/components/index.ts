// Site-wide components
export { Header } from './Header';
export type { HeaderVariant } from './Header';
export { Breadcrumbs } from './Breadcrumbs';
export type { BreadcrumbItem } from './Breadcrumbs';
export { Footer } from './Footer';
export { MoreGamesLink } from './MoreGamesLink';
export type { MoreGamesLinkProps } from './MoreGamesLink';
export { BottomNav } from './BottomNav';
export type { BottomNavProps } from './BottomNav';

// Design system primitives
export { Card } from './Card';
export type { CardProps, CardVariant, CardPadding } from './Card';
export { Button } from './Button';
export type { ButtonProps, ButtonVariant, ButtonSize } from './Button';
export { Container } from './Container';
export type { ContainerProps } from './Container';
export { PageBackground } from './PageBackground';
export type { PageBackgroundProps, PageBackgroundVariant } from './PageBackground';
export { Badge } from './Badge';
export type { BadgeProps, BadgeVariant } from './Badge';
export { SkipLink } from './SkipLink';
export type { SkipLinkProps } from './SkipLink';

export { ErrorBoundary, useErrorHandler } from './ErrorBoundary';

// AnimatedMolecule component - sub-components available via '@shared/components/AnimatedMolecule'
export { AnimatedMolecule, ELEMENT_VISUALS } from './AnimatedMolecule';

// HintSystem component - tiered progressive hint system
export { HintSystem, HintTier } from './HintSystem';

// InteractiveGraph component - reusable canvas-based graph
export { InteractiveGraph } from './InteractiveGraph';
export type {
  DataPoint,
  DataSeries,
  AxisConfig,
  MarkerConfig,
  RegionConfig,
  HorizontalLineConfig,
  VerticalLineConfig,
  InteractiveGraphProps,
} from './InteractiveGraph';

// ParticleSimulation component - physics-based particle visualization
export {
  ParticleSimulation,
  useParticleSimulation,
  PARTICLE_TYPES,
  PHYSICS_PRESETS,
  CONTAINER_PRESETS,
  createGasSimulation,
  createGasMixture,
  createKineticsSimulation,
  createEquilibriumSimulation,
} from './ParticleSimulation';
export type {
  ParticleType,
  Particle,
  ContainerConfig,
  PhysicsConfig,
  ParticleGroup,
  ReactionConfig,
  RegionHighlight as ParticleRegionHighlight,
  ParticleSimulationProps,
  SimulationControls,
} from './ParticleSimulation';

// ResponsiveContainer - wrapper for responsive sizing of fixed-dimension components
export { ResponsiveContainer, useResponsiveSize } from './ResponsiveContainer';
export type { ResponsiveContainerProps } from './ResponsiveContainer';

// MoleculeViewer - standardized molecule display with dark background
export { MoleculeViewer, MoleculeViewerGrid } from './MoleculeViewer';
export type { MoleculeViewerProps, MoleculeViewerGridProps } from './MoleculeViewer';

// ScientificInput - an answer as a number and a power of ten (3-ar games)
export { ScientificInput, toggleSign } from './ScientificInput';

// WrittenNumberRow - the same with a power of ten that may be left empty (1-ar games)
export { WrittenNumberRow } from './WrittenNumberRow';

// FeedbackPanel - detailed feedback for game answers
export { FeedbackPanel } from './FeedbackPanel';
export type {
  DetailedFeedback,
  FeedbackSeverity,
  FeedbackPanelConfig,
  FeedbackPanelProps,
} from './FeedbackPanel';

// DragDropBuilder - flexible drag-and-drop interface
export { DragDropBuilder, DraggableItem, DropZone } from './DragDropBuilder';
export type {
  DraggableItemData,
  DraggableItemProps,
  DropZoneData,
  DropZoneProps,
  DropResult,
  ZoneState,
  DragDropBuilderProps,
} from './DragDropBuilder';

// MoleculeViewer3D - 3D molecule visualization (lazy-loaded)
// NOTE: Exported from '@shared/components/MoleculeViewer3D' (not the barrel)
// to avoid pulling @react-three into every app's bundle.
// import { MoleculeViewer3DLazy } from '@shared/components/MoleculeViewer3D';

// AnimatedCounter - animated score displays, popups, and streak indicators
export { AnimatedCounter, ScorePopup, StreakCounter, useScorePopups } from './AnimatedCounter';
export type {
  AnimatedCounterProps,
  ScorePopupProps,
  StreakCounterProps,
  PopupItem,
  UseScorePopupsReturn,
} from './AnimatedCounter';

// PhoneDisclosure - reference content that starts closed on a phone, always open elsewhere
export { PhoneDisclosure } from './PhoneDisclosure';
export type { PhoneDisclosureProps } from './PhoneDisclosure';

// PinnedTask - a target strip and an action bar pinned on a portrait phone, in the flow elsewhere
export { TaskStrip, PinnedActions, PIN_BUDGET } from './PinnedTask';
export type { TaskStripProps, PinnedActionsProps } from './PinnedTask';

// Transition - lightweight AnimatePresence replacement
export { Presence, FadePresence } from './Transition';

// Game menus: the card and progress line every Year-3 menu shares (2026-11-17)
export {
  CLEAR_SOLUTION,
  COPPER_SOLUTION,
  ELECTRON_COLOR,
  ElectronArrow,
  GalvanicCell,
  HALF_STYLE,
  HalfBox,
  ION_COLOR,
  METAL_COLOR,
  cellLabelSize,
  useLabelSize,
  PotentialTable,
} from './Cell';
export type { CellSide, GalvanicCellProps, Half } from './Cell';
export {
  CORE_LABEL,
  CORE_NOTE,
  CoreParts,
  EXTRA_LABEL,
  ExtraMark,
  MenuCard,
  MenuProgress,
  MenuReset,
} from './GameMenu';
export type {
  CorePartsProps,
  ExtraMarkProps,
  MenuCardProps,
  MenuCardTone,
  MenuProgressProps,
} from './GameMenu';

// The small parts a practice screen puts around the loop: the verdict group, the
// neutral line under it, the unreadable-entry message, focus after "Reyna aftur"
export { Verdict, VerdictDetail, EntryAlert, useRetryFocus, STEP_CHIP } from './Practice';

// Practice - the parts every section screen is built from (docs/game-ux-standard.md)
export {
  SectionBar,
  PracticeActions,
  PracticeFrame,
  TableFrame,
  PHONE_ON_SIDE_QUERY,
  usePhoneOnSide,
  ActionButton,
  HintButton,
  HINT_COST_WORDS,
  hintCostLabel,
  ResultScreen,
  resultLabel,
  bestCorrect,
  EXTRAS_NOTE,
  EXTRAS_OPEN,
  PredictionStep,
  ExplorePage,
  ExploreOnward,
  Unbroken,
  NuclideText,
  useExploreOnward,
  EquationText,
  Powers,
  powersText,
  InfoBox,
  Segments,
  LabBench,
  LabRecord,
  ScrollBox,
  LabAction,
  LabField,
  BalanceView,
  FlaskView,
  LabRun,
  LabToolRow,
  LabFacts,
  OptionList,
  choiceReason,
  usePracticeRun,
  useRunRecord,
  joinRecords,
  firstTries,
  secondTries,
  leaveRecord,
  repeatIsAsked,
  useRunWithExtras,
  ItemPractice,
  TaughtSection,
  UncountedPages,
  PredictionPage,
  FormulaLine,
  StepSlider,
  StepsList,
  fieldAnswer,
  NEW_NUMBERS_NOTE,
  numbersRight,
  useVersions,
  versionAt,
  inVersions,
  withVersions,
  orderRight,
  severalRight,
  severalSlip,
} from './Practice';
export type {
  SectionBarProps,
  PracticeActionsProps,
  HintCost,
  PracticeFrameProps,
  TableFrameProps,
  ResultScreenProps,
  PredictionStepProps,
  PredictionOption,
  ExplorePageProps,
  ExploreOnwardProps,
  InfoBoxProps,
  InfoBoxKind,
  SegmentsProps,
  LabBenchProps,
  LabFieldProps,
  LabRecordProps,
  LabRecordColumn,
  LabRecordRow,
  BalanceViewProps,
  FlaskStage,
  FlaskViewProps,
  OnPan,
  LabRunConfig,
  LabRunEvents,
  LabRunState,
  OptionListProps,
  ChoiceOption,
  ReasonedOption,
  RunWithExtras,
  PracticeRun,
  KeptRunRecord,
  RunRecord,
  RunStart,
  SectionProps,
  ItemPracticeProps,
  ItemPictures,
  ItemControls,
  ItemControlProps,
  TaughtSectionProps,
  PredictionCard,
  UncountedPagesProps,
  UncountedProps,
  ChoiceItem,
  CustomItem,
  ItemChoice,
  NumberField,
  NumberItem,
  OrderItem,
  PracticeItem,
  SeveralItem,
} from './Practice';

// The whole periodic table, small enough for a phone, and the arrows that move a pick on it
export { BlockKey, BLOCK_PAINT, ElementTable, TableSteps } from './ElementTable';
export type { BlockKeyProps, ElementTableProps, TableStepsProps } from './ElementTable';

// The shaded drawings: paints, glassware, balls and small molecules (docs/drawing-style.md)
export { NEUTRON_COLOR, Nucleus, NucleusKey, PROTON_COLOR } from './Nucleus';
export {
  ball,
  Ball,
  ballCss,
  Balloon,
  Beaker,
  Becomes,
  BULB_BASE,
  Burner,
  CardPicture,
  ConicalFlask,
  Crystal,
  darker,
  Flame,
  GasBox,
  flaskHalf,
  glare,
  glass,
  GlassMark,
  GLASS_LINE,
  LightBulb,
  lighter,
  isMoleculeName,
  liquid,
  matte,
  metal,
  moleculeAtoms,
  moleculeBox,
  paper,
  mix,
  pool,
  PouringPicture,
  scatter,
  type Region as ScatterRegion,
  Scattered,
  Sediment,
  Shadow,
  shadow,
  haze,
  shine,
  SmallMolecule,
  Stick,
  surface,
  Thermometer,
  token,
  tokenCss,
  Tongs,
  Tube,
  Unknown,
  Vessel,
  WATER,
} from './Shaded';
export type {
  BallProps,
  BeakerProps,
  BulbLight,
  ConicalFlaskProps,
  FlaskShape,
  GlassMarkState,
  MoleculeName,
  PictureColumn,
  PictureKey,
  PictureNote,
  Place,
  PouringGlass,
  ScatteredGroup,
  StickProps,
  TubeProps,
  VesselProps,
} from './Shaded';

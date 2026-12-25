/**
 * Type definitions for the kvenno-app Express backend server.
 */

// ---------------------------------------------------------------------------
// Server response types
// ---------------------------------------------------------------------------

/** Response from GET /health */
export interface HealthResponse {
  status: 'ok';
  timestamp: string;
}

/** Generic error response */
export interface ErrorResponse {
  error: string;
}

// ---------------------------------------------------------------------------
// Document processing types
// ---------------------------------------------------------------------------

/** Result from pandoc processing */
export interface PandocResult {
  content: string;
  format: 'markdown';
  equations: string[];
}

/** Response from POST /api/process-document */
export interface ProcessDocumentResponse {
  pdfData: string;
  equations: string[];
  type: 'converted-pdf';
  format: 'pdf';
}

// ---------------------------------------------------------------------------
// Íslenskubraut data types — generated, identical to the app's copy
// ---------------------------------------------------------------------------

export type {
  Category,
  ContextKind,
  GuidingQuestion,
  GuidingQuestionAnswer,
  Level,
  LevelText,
  SentenceFrame,
  SubCategory,
} from './islenskubraut.js';

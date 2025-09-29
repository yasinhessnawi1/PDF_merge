/**
 * Security configuration for the Norwegian PDF merger
 *
 * SECURITY NOTE: File size and count limits have been removed as requested.
 * All other security measures remain intact to prevent malicious activity.
 */

// ===== REMOVED LIMITS =====
// No file size limits - PDFs of any size are allowed
// No file count limits - Unlimited number of PDF files allowed

// ===== PERFORMANCE WARNINGS =====
export const PERFORMANCE_THRESHOLDS = {
  // Show performance warning above these thresholds (but don't prevent)
  FILE_SIZE_WARNING_MB: 50, // 50MB per file
  TOTAL_SIZE_WARNING_MB: 200, // 200MB total
  FILE_COUNT_WARNING: 20, // 20 files
  PROCESSING_TIME_WARNING_MS: 30000, // 30 seconds
} as const;

// ===== SECURITY CONFIGURATION =====
export const SECURITY_CONFIG = {
  // PDF Content Security
  ALLOWED_MIME_TYPES: ['application/pdf'] as const,
  ALLOWED_FILE_EXTENSIONS: ['.pdf'] as const,

  // PDF Structure Validation
  VALIDATE_PDF_SIGNATURE: true,
  REQUIRE_VALID_PDF_STRUCTURE: true,
  CHECK_PDF_VERSION: true,

  // Content Security Scanning
  SCAN_FOR_JAVASCRIPT: true,
  SCAN_FOR_FORMS: true,
  SCAN_FOR_EMBEDDED_FILES: true,
  SCAN_FOR_EXTERNAL_REFERENCES: true,

  // Memory Management (warnings only, no hard limits)
  MONITOR_MEMORY_USAGE: true,
  MEMORY_WARNING_THRESHOLD: 0.8, // 80% of available memory

  // Input Sanitization
  SANITIZE_FILE_NAMES: true,
  REMOVE_DANGEROUS_CHARACTERS: true,
  NORMALIZE_FILE_NAMES: true,

  // XSS Prevention
  ESCAPE_METADATA_STRINGS: true,
  VALIDATE_METADATA_ENCODING: true,

  // Processing Security
  TIMEOUT_VALIDATION_MS: 30000, // 30 seconds per file validation
  TIMEOUT_MERGING_MS: 300000, // 5 minutes total merging
  MAX_RECURSION_DEPTH: 100,

  // Worker Security
  USE_SECURE_WORKER_CONTEXT: true,
  ISOLATE_WORKER_PROCESSING: true,

} as const;

// ===== CONTENT SECURITY PATTERNS =====
export const SECURITY_PATTERNS = {
  // Dangerous JavaScript patterns in PDFs
  JAVASCRIPT_PATTERNS: [
    /\/JavaScript\s*\(/i,
    /\/JS\s*\(/i,
    /app\.alert/i,
    /eval\s*\(/i,
    /document\.write/i,
    /XMLHttpRequest/i,
    /fetch\s*\(/i,
  ],

  // Suspicious form patterns
  FORM_PATTERNS: [
    /\/AcroForm/i,
    /\/XFA/i,
    /\/SubmitForm/i,
  ],



  // File name sanitization
  DANGEROUS_FILENAME_CHARS: /[<>:"|?*\x00-\x1f]/g,
  CONTROL_CHARS: /[\x00-\x1f\x7f-\x9f]/g,

} as const;

// ===== ERROR MESSAGES (Norwegian) =====
export const SECURITY_MESSAGES = {
  // File type validation
  INVALID_FILE_TYPE: 'Kun PDF-filer er tillatt. Denne filen er ikke en gyldig PDF.',
  INVALID_PDF_SIGNATURE: 'Filen har en ugyldig PDF-signatur og kan være skadet eller farlig.',
  CORRUPTED_PDF: 'PDF-filen er skadet og kan ikke behandles sikkert.',

  // Content security warnings
  JAVASCRIPT_DETECTED: 'PDF-filen inneholder JavaScript-kode som kan være farlig. Fortsett med forsiktighet.',
  FORMS_DETECTED: 'PDF-filen inneholder interaktive skjemaer. Vær oppmerksom på eventuelle sikkerhetsproblemer.',
  EMBEDDED_FILES_DETECTED: 'PDF-filen inneholder innebygde filer som kan være farlige.',
  EXTERNAL_REFERENCES: 'PDF-filen inneholder referanser til eksterne ressurser.',

  // Performance warnings (instead of limits)
  LARGE_FILE_WARNING: 'Dette er en stor PDF-fil (over 50MB). Behandlingen kan ta lenger tid.',
  MANY_FILES_WARNING: 'Du har valgt mange filer (over 20). Dette kan påvirke ytelsen.',
  LARGE_TOTAL_WARNING: 'Total filstørrelse er stor (over 200MB). Behandlingen kan ta betydelig tid.',
  MEMORY_WARNING: 'Høy minnebruk oppdaget. Vurder å behandle færre filer om gangen for bedre ytelse.',

  // Processing warnings
  SLOW_PROCESSING_WARNING: 'Behandlingen tar lenger tid enn forventet. Dette kan skyldes store eller komplekse filer.',
  TIMEOUT_WARNING: 'Behandlingen nærmer seg tidsgrensen. Vurder å dele opp i mindre operasjoner.',

  // General security
  PROCESSING_ERROR: 'En feil oppstod under behandling av PDF-filen. Dette kan skyldes sikkerhetsvalidering.',
  VALIDATION_FAILED: 'PDF-validering mislyktes. Filen kan være skadet eller farlig.',
  WORKER_ERROR: 'Feil i bakgrunnsprosessering. Prøv igjen eller last siden på nytt.',

} as const;

// ===== SECURITY UTILITIES =====
export const SECURITY_UTILS = {
  /**
   * Check if a file size should trigger a performance warning
   */
  shouldWarnAboutFileSize: (sizeBytes: number): boolean => {
    return sizeBytes > PERFORMANCE_THRESHOLDS.FILE_SIZE_WARNING_MB * 1024 * 1024;
  },

  /**
   * Check if total size should trigger a performance warning
   */
  shouldWarnAboutTotalSize: (totalSizeBytes: number): boolean => {
    return totalSizeBytes > PERFORMANCE_THRESHOLDS.TOTAL_SIZE_WARNING_MB * 1024 * 1024;
  },

  /**
   * Check if file count should trigger a performance warning
   */
  shouldWarnAboutFileCount: (count: number): boolean => {
    return count > PERFORMANCE_THRESHOLDS.FILE_COUNT_WARNING;
  },

  /**
   * Sanitize a filename for security
   */
  sanitizeFileName: (fileName: string): string => {
    return fileName
      .replace(SECURITY_PATTERNS.DANGEROUS_FILENAME_CHARS, '_')
      .replace(SECURITY_PATTERNS.CONTROL_CHARS, '')
      .trim()
      .substring(0, 255); // Limit length but don't reject
  },

  /**
   * Check if a mime type is allowed
   */
  isAllowedMimeType: (mimeType: string): boolean => {
    return (SECURITY_CONFIG.ALLOWED_MIME_TYPES as readonly string[]).includes(mimeType);
  },

  /**
   * Check if a file extension is allowed
   */
  isAllowedExtension: (fileName: string): boolean => {
    const extension = fileName.toLowerCase().slice(fileName.lastIndexOf('.'));
    return (SECURITY_CONFIG.ALLOWED_FILE_EXTENSIONS as readonly string[]).includes(extension);
  },

} as const;

export type SecurityConfig = typeof SECURITY_CONFIG;
export type SecurityMessages = typeof SECURITY_MESSAGES;
export type PerformanceThresholds = typeof PERFORMANCE_THRESHOLDS;
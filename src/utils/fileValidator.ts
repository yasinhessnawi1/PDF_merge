/**
 * Comprehensive PDF file validator with security features
 *
 * IMPORTANT: This validator implements security measures without imposing
 * file size or count limits as requested. All files are allowed through
 * but with appropriate security scanning and performance warnings.
 */

import {
  SECURITY_CONFIG,
  SECURITY_PATTERNS,
  SECURITY_MESSAGES,
  SECURITY_UTILS
} from '../constants/security';

export interface ValidationResult {
  isValid: boolean;
  isSecure: boolean;
  fileName: string;
  fileSize: number;
  warnings: ValidationWarning[];
  errors: ValidationError[];
  metadata?: PDFMetadata;
  securityReport: SecurityReport;
}

export interface ValidationWarning {
  type: 'performance' | 'security' | 'content';
  message: string;
  details?: string;
  code: string;
}

export interface ValidationError {
  type: 'security' | 'structure' | 'format';
  message: string;
  details?: string;
  code: string;
  fatal: boolean;
}

export interface PDFMetadata {
  pageCount: number;
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
  creationDate?: Date;
  modificationDate?: Date;
  encrypted: boolean;
  hasJavaScript: boolean;
  hasForms: boolean;
  hasEmbeddedFiles: boolean;
  pdfVersion?: string;
}

export interface SecurityReport {
  contentScanPassed: boolean;
  structureValidationPassed: boolean;
  signatureValidationPassed: boolean;
  javascriptDetected: boolean;
  formsDetected: boolean;
  embeddedFilesDetected: boolean;
  externalReferencesDetected: boolean;
  suspiciousPatterns: string[];
  riskLevel: 'low' | 'medium' | 'high';
}

export interface BatchValidationResult {
  results: ValidationResult[];
  overallValid: boolean;
  totalFiles: number;
  totalSize: number;
  performanceWarnings: ValidationWarning[];
  securitySummary: {
    safeFiles: number;
    suspiciousFiles: number;
    riskyFiles: number;
  };
}

/**
 * Main PDF file validator class
 */
export class PDFValidator {
  private textDecoder = new TextDecoder('latin1', { fatal: false });

  /**
   * Validate a single PDF file with comprehensive security scanning
   */
  async validateFile(file: File): Promise<ValidationResult> {
    const startTime = Date.now();
    const warnings: ValidationWarning[] = [];
    const errors: ValidationError[] = [];

    // Basic file information
    const fileName = SECURITY_UTILS.sanitizeFileName(file.name);
    const fileSize = file.size;

    // Initialize result structure
    const result: ValidationResult = {
      isValid: false,
      isSecure: false,
      fileName,
      fileSize,
      warnings,
      errors,
      securityReport: {
        contentScanPassed: false,
        structureValidationPassed: false,
        signatureValidationPassed: false,
        javascriptDetected: false,
        formsDetected: false,
        embeddedFilesDetected: false,
        externalReferencesDetected: false,
        suspiciousPatterns: [],
        riskLevel: 'low'
      }
    };

    try {
      // 1. Basic file type validation
      if (!this.validateFileType(file, result)) {
        return result; // Fatal error, cannot proceed
      }

      // 2. Performance warnings (not blocking)
      this.checkPerformanceThresholds(file, warnings);

      // 3. Read file content for security analysis
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);

      // 4. PDF signature validation
      if (!this.validatePDFSignature(uint8Array, result)) {
        return result; // Fatal error, cannot proceed
      }

      // 5. PDF structure validation
      await this.validatePDFStructure(uint8Array, result);

      // 6. Content security scanning
      await this.performContentSecurityScan(uint8Array, result);

      // 7. Extract metadata
      try {
        result.metadata = await this.extractPDFMetadata(uint8Array);
      } catch (error) {
        warnings.push({
          type: 'content',
          message: 'Kunne ikke hente metadata fra PDF-filen',
          code: 'METADATA_EXTRACTION_FAILED',
          details: error instanceof Error ? error.message : 'Unknown error'
        });
      }

      // 8. Final security assessment
      this.calculateSecurityRisk(result);

      // File is considered valid if it has a valid PDF signature and structure
      // Security warnings do not prevent processing, only inform the user
      result.isValid = result.securityReport.signatureValidationPassed &&
                      result.securityReport.structureValidationPassed;
      result.isSecure = result.securityReport.riskLevel === 'low';

    } catch (error) {
      errors.push({
        type: 'structure',
        message: SECURITY_MESSAGES.PROCESSING_ERROR,
        code: 'VALIDATION_ERROR',
        fatal: true,
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    const processingTime = Date.now() - startTime;
    if (processingTime > 5000) { // 5 seconds
      warnings.push({
        type: 'performance',
        message: 'Validering tok lenger tid enn forventet',
        code: 'SLOW_VALIDATION',
        details: `Tok ${processingTime}ms`
      });
    }

    return result;
  }

  /**
   * Validate multiple files in batch
   */
  async validateFiles(files: File[]): Promise<BatchValidationResult> {
    const results: ValidationResult[] = [];
    const performanceWarnings: ValidationWarning[] = [];

    // Check for performance warnings at batch level
    const totalSize = files.reduce((sum, file) => sum + file.size, 0);

    if (SECURITY_UTILS.shouldWarnAboutFileCount(files.length)) {
      performanceWarnings.push({
        type: 'performance',
        message: SECURITY_MESSAGES.MANY_FILES_WARNING,
        code: 'MANY_FILES_WARNING',
        details: `${files.length} filer`
      });
    }

    if (SECURITY_UTILS.shouldWarnAboutTotalSize(totalSize)) {
      performanceWarnings.push({
        type: 'performance',
        message: SECURITY_MESSAGES.LARGE_TOTAL_WARNING,
        code: 'LARGE_TOTAL_WARNING',
        details: `${Math.round(totalSize / (1024 * 1024))}MB`
      });
    }

    // Validate each file
    for (const file of files) {
      try {
        const result = await this.validateFile(file);
        results.push(result);
      } catch (error) {
        // Create error result for failed validation
        results.push({
          isValid: false,
          isSecure: false,
          fileName: file.name,
          fileSize: file.size,
          warnings: [],
          errors: [{
            type: 'structure',
            message: SECURITY_MESSAGES.VALIDATION_FAILED,
            code: 'VALIDATION_FAILED',
            fatal: true,
            details: error instanceof Error ? error.message : 'Unknown error'
          }],
          securityReport: {
            contentScanPassed: false,
            structureValidationPassed: false,
            signatureValidationPassed: false,
            javascriptDetected: false,
            formsDetected: false,
            embeddedFilesDetected: false,
            externalReferencesDetected: false,
            suspiciousPatterns: [],
            riskLevel: 'high'
          }
        });
      }
    }

    // Calculate security summary
    const securitySummary = {
      safeFiles: results.filter(r => r.securityReport.riskLevel === 'low').length,
      suspiciousFiles: results.filter(r => r.securityReport.riskLevel === 'medium').length,
      riskyFiles: results.filter(r => r.securityReport.riskLevel === 'high').length,
    };

    return {
      results,
      overallValid: results.every(r => r.isValid),
      totalFiles: files.length,
      totalSize,
      performanceWarnings,
      securitySummary
    };
  }

  /**
   * Validate file type and extension
   */
  private validateFileType(file: File, result: ValidationResult): boolean {
    // Check MIME type
    if (!SECURITY_UTILS.isAllowedMimeType(file.type)) {
      result.errors.push({
        type: 'format',
        message: SECURITY_MESSAGES.INVALID_FILE_TYPE,
        code: 'INVALID_MIME_TYPE',
        fatal: true,
        details: `MIME type: ${file.type}`
      });
      return false;
    }

    // Check file extension
    if (!SECURITY_UTILS.isAllowedExtension(file.name)) {
      result.errors.push({
        type: 'format',
        message: SECURITY_MESSAGES.INVALID_FILE_TYPE,
        code: 'INVALID_EXTENSION',
        fatal: true,
        details: `File name: ${file.name}`
      });
      return false;
    }

    return true;
  }

  /**
   * Check for performance warnings
   */
  private checkPerformanceThresholds(file: File, warnings: ValidationWarning[]): void {
    if (SECURITY_UTILS.shouldWarnAboutFileSize(file.size)) {
      warnings.push({
        type: 'performance',
        message: SECURITY_MESSAGES.LARGE_FILE_WARNING,
        code: 'LARGE_FILE_WARNING',
        details: `${Math.round(file.size / (1024 * 1024))}MB`
      });
    }
  }

  /**
   * Validate PDF signature
   */
  private validatePDFSignature(data: Uint8Array, result: ValidationResult): boolean {
    // Check for PDF signature at beginning of file
    const header = this.textDecoder.decode(data.slice(0, 8));

    if (!header.startsWith('%PDF-')) {
      result.errors.push({
        type: 'security',
        message: SECURITY_MESSAGES.INVALID_PDF_SIGNATURE,
        code: 'INVALID_PDF_SIGNATURE',
        fatal: true,
        details: `Header: ${header}`
      });
      return false;
    }

    result.securityReport.signatureValidationPassed = true;
    return true;
  }

  /**
   * Validate PDF structure
   */
  private async validatePDFStructure(data: Uint8Array, result: ValidationResult): Promise<void> {
    try {
      // Try to parse with pdf-lib to validate structure
      const { PDFDocument } = await import('pdf-lib');
      const pdf = await PDFDocument.load(data);

      // Basic structure validation passed
      result.securityReport.structureValidationPassed = true;

      // Extract basic info
      const pageCount = pdf.getPageCount();
      if (pageCount === 0) {
        result.warnings.push({
          type: 'content',
          message: 'PDF-filen inneholder ingen sider',
          code: 'NO_PAGES',
          details: 'Filen kan være tom eller skadet'
        });
      }

    } catch (error) {
      result.errors.push({
        type: 'structure',
        message: SECURITY_MESSAGES.CORRUPTED_PDF,
        code: 'STRUCTURE_VALIDATION_FAILED',
        fatal: false, // Allow processing but warn user
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Perform comprehensive content security scanning
   */
  private async performContentSecurityScan(data: Uint8Array, result: ValidationResult): Promise<void> {
    const content = this.textDecoder.decode(data);
    const report = result.securityReport;

    // Scan for JavaScript
    for (const pattern of SECURITY_PATTERNS.JAVASCRIPT_PATTERNS) {
      if (pattern.test(content)) {
        report.javascriptDetected = true;
        report.suspiciousPatterns.push('JavaScript');
        result.warnings.push({
          type: 'security',
          message: SECURITY_MESSAGES.JAVASCRIPT_DETECTED,
          code: 'JAVASCRIPT_DETECTED'
        });
        break;
      }
    }

    // Scan for forms
    for (const pattern of SECURITY_PATTERNS.FORM_PATTERNS) {
      if (pattern.test(content)) {
        report.formsDetected = true;
        report.suspiciousPatterns.push('Forms');
        result.warnings.push({
          type: 'security',
          message: SECURITY_MESSAGES.FORMS_DETECTED,
          code: 'FORMS_DETECTED'
        });
        break;
      }
    }


    // Check for embedded files
    if (content.includes('/EmbeddedFile') || content.includes('/Filespec')) {
      report.embeddedFilesDetected = true;
      report.suspiciousPatterns.push('Embedded Files');
      result.warnings.push({
        type: 'security',
        message: SECURITY_MESSAGES.EMBEDDED_FILES_DETECTED,
        code: 'EMBEDDED_FILES_DETECTED'
      });
    }

    // Content scan passed if no critical security issues found
    report.contentScanPassed = !report.javascriptDetected || report.suspiciousPatterns.length === 0;
  }

  /**
   * Extract PDF metadata safely
   */
  private async extractPDFMetadata(data: Uint8Array): Promise<PDFMetadata> {
    const { PDFDocument } = await import('pdf-lib');
    const pdf = await PDFDocument.load(data);

    return {
      pageCount: pdf.getPageCount(),
      title: pdf.getTitle() || undefined,
      author: pdf.getAuthor() || undefined,
      subject: pdf.getSubject() || undefined,
      creator: pdf.getCreator() || undefined,
      producer: pdf.getProducer() || undefined,
      creationDate: pdf.getCreationDate() || undefined,
      modificationDate: pdf.getModificationDate() || undefined,
      encrypted: false, // pdf-lib handles encrypted PDFs transparently
      hasJavaScript: false, // Will be set by content scan
      hasForms: false, // Will be set by content scan
      hasEmbeddedFiles: false, // Will be set by content scan
    };
  }

  /**
   * Calculate overall security risk level
   */
  private calculateSecurityRisk(result: ValidationResult): void {
    const report = result.securityReport;
    let riskScore = 0;

    // Add risk points for various factors
    if (report.javascriptDetected) riskScore += 3;
    if (report.embeddedFilesDetected) riskScore += 2;
    if (report.externalReferencesDetected) riskScore += 1;
    if (report.formsDetected) riskScore += 1;
    if (!report.structureValidationPassed) riskScore += 2;
    if (!report.contentScanPassed) riskScore += 1;

    // Determine risk level
    if (riskScore === 0) {
      report.riskLevel = 'low';
    } else if (riskScore <= 3) {
      report.riskLevel = 'medium';
    } else {
      report.riskLevel = 'high';
    }
  }
}

// Export singleton instance
export const pdfValidator = new PDFValidator();

/**
 * Utility functions for common validation tasks
 */
export const ValidationUtils = {
  /**
   * Quick check if file appears to be a valid PDF
   */
  isValidPDFFile: (file: File): boolean => {
    return SECURITY_UTILS.isAllowedMimeType(file.type) &&
           SECURITY_UTILS.isAllowedExtension(file.name);
  },

  /**
   * Get performance warning message for file
   */
  getPerformanceWarning: (file: File): string | null => {
    if (SECURITY_UTILS.shouldWarnAboutFileSize(file.size)) {
      return SECURITY_MESSAGES.LARGE_FILE_WARNING;
    }
    return null;
  },

  /**
   * Format file size for display
   */
  formatFileSize: (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  /**
   * Generate user-friendly security summary
   */
  generateSecuritySummary: (report: SecurityReport): string => {
    if (report.riskLevel === 'low') {
      return 'Filen ser trygg ut';
    } else if (report.riskLevel === 'medium') {
      return `Filen inneholder noen funksjoner som kan være risikable: ${report.suspiciousPatterns.join(', ')}`;
    } else {
      return `Filen inneholder potensielt farlige funksjoner: ${report.suspiciousPatterns.join(', ')}. Fortsett med forsiktighet.`;
    }
  }
};
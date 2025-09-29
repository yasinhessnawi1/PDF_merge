/**
 * PDF Worker utility for offloading heavy PDF processing to Web Workers
 * Prevents main thread blocking during intensive operations
 *
 * SECURITY UPDATE: Enhanced with comprehensive security validation
 * No file size or count limits imposed - only security scanning and performance monitoring
 */

export interface PDFWorkerMessage {
  type: 'merge-pdfs' | 'validate-pdf' | 'extract-metadata';
  data: PDFFileData | PDFFileData[];
  id: string;
}

export interface PDFWorkerResponse {
  type: 'progress' | 'complete' | 'error' | 'memory-warning';
  id?: string;
  stage?: 'initializing' | 'processing' | 'finalizing' | 'validating';
  progress?: number;
  message?: string;
  currentFile?: string;
  filesCompleted?: number;
  totalFiles?: number;
  result?: MergeResult | ValidationResult | MetadataResult;
  error?: {
    message: string;
    stage?: string;
    filesProcessed?: number;
    stack?: string;
  };
  memoryUsage?: {
    used: number;
    total: number;
    percentage: number;
  };
}

export interface PDFFileData {
  name: string;
  data: ArrayBuffer;
}

export interface MergeResult {
  pdfBytes: Uint8Array;
  metadata: {
    totalFiles: number;
    totalPages: number;
    processingTime: number;
    averageTimePerFile: number;
  };
}

export interface ValidationResult {
  isValid: boolean;
  isSecure: boolean;
  pageCount?: number;
  hasPages?: boolean;
  fileName: string;
  fileSize?: number;
  error?: string;
  securityReport?: {
    riskLevel: 'low' | 'medium' | 'high';
    javascriptDetected: boolean;
    formsDetected: boolean;
    embeddedFilesDetected: boolean;
    externalReferencesDetected: boolean;
    suspiciousPatterns: string[];
  };
  warnings?: string[];
}

export interface MetadataResult {
  pageCount: number;
  title: string;
  author: string;
  subject: string;
  creator: string;
  producer: string;
  creationDate?: Date;
  modificationDate?: Date;
  fileName: string;
  fileSize: number;
  isSecure: boolean;
  securityReport: {
    riskLevel: 'low' | 'medium' | 'high';
    hasJavaScript: boolean;
    hasForms: boolean;
    hasEmbeddedFiles: boolean;
    encrypted: boolean;
  };
  performanceMetrics: {
    processingTime: number;
    memoryUsage?: number;
  };
}

class PDFWorkerManager {
  private worker: Worker | null = null;
  private requestCounter = 0;
  private pendingRequests = new Map<string, {
    resolve: (value: MergeResult | ValidationResult | MetadataResult) => void;
    reject: (error: Error) => void;
    onProgress?: (progress: PDFWorkerResponse) => void;
  }>();

  constructor() {
    if (typeof window !== 'undefined' && window.Worker) {
      this.initializeWorker();
    }
  }

  private initializeWorker(): void {
    try {
      this.worker = new Worker('/pdf-worker.js');
      this.worker.onmessage = this.handleWorkerMessage.bind(this);
      this.worker.onerror = this.handleWorkerError.bind(this);

      console.log('PDF Worker initialized successfully');
    } catch (error) {
      console.warn('Failed to initialize PDF Worker:', error);
      this.worker = null;
    }
  }

  private handleWorkerMessage(event: MessageEvent<PDFWorkerResponse>): void {
    const { type, id, error, result } = event.data;

    if (type === 'memory-warning') {
      console.warn('Worker memory warning:', event.data.memoryUsage);
      return;
    }

    if (!id) {
      console.warn('Received worker message without ID:', event.data);
      return;
    }

    const request = this.pendingRequests.get(id);
    if (!request) {
      console.warn('Received response for unknown request:', id);
      return;
    }

    switch (type) {
      case 'progress':
        request.onProgress?.(event.data);
        break;

      case 'complete':
        this.pendingRequests.delete(id);
        if (result) {
          request.resolve(result);
        } else {
          request.reject(new Error('No result returned from worker'));
        }
        break;

      case 'error':
        this.pendingRequests.delete(id);
        const errorMessage = error?.message || 'Unknown worker error';
        request.reject(new Error(errorMessage));
        break;

      default:
        console.warn('Unknown worker response type:', type);
    }
  }

  private handleWorkerError(error: ErrorEvent): void {
    console.error('Worker error:', error);

    // Reject all pending requests
    this.pendingRequests.forEach(({ reject }) => {
      reject(new Error('Worker crashed'));
    });
    this.pendingRequests.clear();

    // Try to reinitialize worker
    setTimeout(() => {
      this.initializeWorker();
    }, 1000);
  }

  private sendMessage(
    type: PDFWorkerMessage['type'],
    data: PDFFileData | PDFFileData[],
    onProgress?: (progress: PDFWorkerResponse) => void
  ): Promise<MergeResult | ValidationResult | MetadataResult> {
    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('PDF Worker not available'));
        return;
      }

      const id = `req_${++this.requestCounter}_${Date.now()}`;

      this.pendingRequests.set(id, { resolve, reject, onProgress });

      this.worker.postMessage({ type, data, id });

      // Set timeout for long-running operations
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error('Worker operation timeout'));
        }
      }, 300000); // 5 minutes timeout
    });
  }

  /**
   * Merge multiple PDF files using Web Worker with security validation
   */
  async mergePDFs(
    files: PDFFileData[],
    onProgress?: (progress: PDFWorkerResponse) => void
  ): Promise<MergeResult> {
    if (!this.isSupported()) {
      throw new Error('Web Workers not supported');
    }

    if (files.length === 0) {
      throw new Error('No files provided for merging');
    }

    // Performance warning for large operations (not blocking)
    const totalSize = files.reduce((sum, file) => sum + file.data.byteLength, 0);
    const totalSizeMB = totalSize / (1024 * 1024);

    if (totalSizeMB > 200) {
      console.warn(`Large merge operation: ${Math.round(totalSizeMB)}MB total size`);
      onProgress?.({
        type: 'memory-warning',
        message: `Processing ${Math.round(totalSizeMB)}MB of PDF data - this may take some time`,
        memoryUsage: {
          used: totalSize,
          total: totalSize * 1.5, // Estimated memory usage
          percentage: 0.8
        }
      });
    }

    if (files.length > 20) {
      console.warn(`Large merge operation: ${files.length} files`);
      onProgress?.({
        type: 'progress',
        message: `Processing ${files.length} files - this may take some time`,
        stage: 'initializing',
        totalFiles: files.length
      });
    }

    const result = await this.sendMessage('merge-pdfs', files, onProgress);
    return result as MergeResult;
  }

  /**
   * Validate a PDF file using Web Worker with comprehensive security scanning
   */
  async validatePDF(
    file: PDFFileData,
    onProgress?: (progress: PDFWorkerResponse) => void
  ): Promise<ValidationResult> {
    if (!this.isSupported()) {
      throw new Error('Web Workers not supported');
    }

    // Performance warning for large files (not blocking)
    const fileSizeMB = file.data.byteLength / (1024 * 1024);
    if (fileSizeMB > 50) {
      console.warn(`Large file validation: ${Math.round(fileSizeMB)}MB`);
      onProgress?.({
        type: 'progress',
        message: `Validating large file (${Math.round(fileSizeMB)}MB) - this may take some time`,
        stage: 'initializing'
      });
    }

    const result = await this.sendMessage('validate-pdf', file, onProgress);
    return result as ValidationResult;
  }

  /**
   * Extract metadata from PDF using Web Worker
   */
  async extractMetadata(
    file: PDFFileData,
    onProgress?: (progress: PDFWorkerResponse) => void
  ): Promise<MetadataResult> {
    if (!this.isSupported()) {
      throw new Error('Web Workers not supported');
    }

    const result = await this.sendMessage('extract-metadata', file, onProgress);
    return result as MetadataResult;
  }

  /**
   * Check if Web Workers are supported
   */
  isSupported(): boolean {
    return this.worker !== null;
  }

  /**
   * Get worker status
   */
  getStatus(): {
    supported: boolean;
    pendingRequests: number;
    initialized: boolean;
  } {
    return {
      supported: typeof Worker !== 'undefined',
      pendingRequests: this.pendingRequests.size,
      initialized: this.worker !== null,
    };
  }

  /**
   * Terminate the worker and clean up
   */
  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }

    // Reject all pending requests
    this.pendingRequests.forEach(({ reject }) => {
      reject(new Error('Worker terminated'));
    });
    this.pendingRequests.clear();
  }
}

// Singleton instance
export const pdfWorkerManager = new PDFWorkerManager();

/**
 * Hook for cleanup on page unload
 */
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    pdfWorkerManager.terminate();
  });
}

/**
 * Utility function to convert File to PDFFileData with basic security validation
 */
export async function fileToPDFFileData(file: File): Promise<PDFFileData> {
  // Basic file type validation
  if (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error(`Invalid file type: ${file.name}. Only PDF files are allowed.`);
  }

  // File size warning (not blocking)
  const fileSizeMB = file.size / (1024 * 1024);
  if (fileSizeMB > 50) {
    console.warn(`Large file detected: ${file.name} (${Math.round(fileSizeMB)}MB)`);
  }

  const arrayBuffer = await file.arrayBuffer();

  // Basic PDF signature validation
  const uint8Array = new Uint8Array(arrayBuffer);
  const header = new TextDecoder('latin1').decode(uint8Array.slice(0, 8));

  if (!header.startsWith('%PDF-')) {
    throw new Error(`Invalid PDF signature in file: ${file.name}`);
  }

  return {
    name: file.name.replace(/[<>:"|?*\x00-\x1f]/g, '_'), // Sanitize filename
    data: arrayBuffer,
  };
}

/**
 * Utility function to convert multiple Files to PDFFileData array with batch validation
 */
export async function filesToPDFFileData(files: File[]): Promise<PDFFileData[]> {
  // Batch performance warnings
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const totalSizeMB = totalSize / (1024 * 1024);

  if (files.length > 20) {
    console.warn(`Processing large batch: ${files.length} files`);
  }

  if (totalSizeMB > 200) {
    console.warn(`Processing large batch: ${Math.round(totalSizeMB)}MB total size`);
  }

  // Process files with individual error handling
  const results: PDFFileData[] = [];
  const errors: string[] = [];

  for (const file of files) {
    try {
      const pdfFileData = await fileToPDFFileData(file);
      results.push(pdfFileData);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : `Failed to process ${file.name}`;
      errors.push(errorMsg);
      console.warn(errorMsg);
    }
  }

  if (results.length === 0) {
    throw new Error(`No valid PDF files found. Errors: ${errors.join(', ')}`);
  }

  if (errors.length > 0) {
    console.warn(`Successfully processed ${results.length}/${files.length} files. ${errors.length} files had errors.`);
  }

  return results;
}

/**
 * Fallback PDF merger for when Workers are not available
 * Includes security validation and performance monitoring
 */
export async function fallbackMergePDFs(files: File[]): Promise<Uint8Array> {
  // Import PDF-lib dynamically to avoid bundle size issues
  const { PDFDocument } = await import('pdf-lib');

  // Performance monitoring
  const startTime = Date.now();
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const totalSizeMB = totalSize / (1024 * 1024);

  if (totalSizeMB > 200) {
    console.warn(`Fallback merge: Large operation (${Math.round(totalSizeMB)}MB)`);
  }

  if (files.length > 20) {
    console.warn(`Fallback merge: Many files (${files.length})`);
  }

  const mergedPdf = await PDFDocument.create();
  let processedFiles = 0;

  for (const file of files) {
    try {
      const arrayBuffer = await file.arrayBuffer();

      // Basic security check - validate PDF signature
      const uint8Array = new Uint8Array(arrayBuffer);
      const header = new TextDecoder('latin1').decode(uint8Array.slice(0, 8));

      if (!header.startsWith('%PDF-')) {
        console.warn(`Skipping file with invalid PDF signature: ${file.name}`);
        continue;
      }

      const sourcePdf = await PDFDocument.load(arrayBuffer);
      const pageIndices = Array.from({ length: sourcePdf.getPageCount() }, (_, i) => i);
      const copiedPages = await mergedPdf.copyPages(sourcePdf, pageIndices);
      copiedPages.forEach(page => mergedPdf.addPage(page));

      processedFiles++;

      // Memory monitoring
      if (typeof window !== 'undefined' && 'performance' in window) {
        const memory = (performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } }).memory;
        if (memory && memory.usedJSHeapSize > memory.totalJSHeapSize * 0.8) {
          console.warn(`High memory usage during fallback merge: ${Math.round(memory.usedJSHeapSize / 1024 / 1024)}MB`);
        }
      }

      // Time monitoring
      const currentTime = Date.now();
      if (currentTime - startTime > 30000) { // 30 seconds
        console.warn(`Fallback merge taking longer than expected: ${Math.round((currentTime - startTime) / 1000)}s`);
      }

    } catch (error) {
      console.warn(`Failed to process file ${file.name}:`, error);
      // Continue with other files
    }
  }

  if (processedFiles === 0) {
    throw new Error('No valid PDF files could be processed');
  }

  const result = await mergedPdf.save();

  // Final performance log
  const totalTime = Date.now() - startTime;
  console.log(`Fallback merge completed: ${processedFiles}/${files.length} files processed in ${Math.round(totalTime / 1000)}s`);

  return result;
}
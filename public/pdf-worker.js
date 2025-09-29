/**
 * Web Worker for PDF processing to prevent main thread blocking
 * Handles CPU-intensive PDF operations in the background
 */

// Import PDF-lib for worker context
importScripts('https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js');

const { PDFDocument } = PDFLib;

// Worker message handler
self.onmessage = async function(e) {
  const { type, data, id } = e.data;

  try {
    switch (type) {
      case 'merge-pdfs':
        await mergePDFs(data, id);
        break;
      case 'validate-pdf':
        await validatePDF(data, id);
        break;
      case 'extract-metadata':
        await extractMetadata(data, id);
        break;
      default:
        throw new Error(`Unknown operation type: ${type}`);
    }
  } catch (error) {
    self.postMessage({
      type: 'error',
      id,
      error: {
        message: error.message,
        stack: error.stack,
      },
    });
  }
};

/**
 * Merge multiple PDF files into one
 */
async function mergePDFs(files, requestId) {
  const startTime = performance.now();
  let processedFiles = 0;

  try {
    // Create new merged PDF
    const mergedPdf = await PDFDocument.create();

    self.postMessage({
      type: 'progress',
      id: requestId,
      stage: 'initializing',
      progress: 0,
      message: 'Initialiserer sammenslåing...',
    });

    // Process each file
    for (let i = 0; i < files.length; i++) {
      const fileData = files[i];

      self.postMessage({
        type: 'progress',
        id: requestId,
        stage: 'processing',
        progress: (i / files.length) * 90, // Reserve 10% for final steps
        message: `Behandler ${fileData.name}...`,
        currentFile: fileData.name,
        filesCompleted: i,
        totalFiles: files.length,
      });

      try {
        // Load PDF from ArrayBuffer
        const sourcePdf = await PDFDocument.load(fileData.data);

        // Get all page indices
        const pageCount = sourcePdf.getPageCount();
        const pageIndices = Array.from({ length: pageCount }, (_, index) => index);

        // Copy pages to merged document
        const copiedPages = await mergedPdf.copyPages(sourcePdf, pageIndices);

        // Add pages to merged document
        copiedPages.forEach(page => mergedPdf.addPage(page));

        processedFiles++;

        // Allow other tasks to run
        if (i % 3 === 0) {
          await new Promise(resolve => setTimeout(resolve, 0));
        }

      } catch (error) {
        throw new Error(`Feil ved behandling av ${fileData.name}: ${error.message}`);
      }
    }

    self.postMessage({
      type: 'progress',
      id: requestId,
      stage: 'finalizing',
      progress: 95,
      message: 'Fullfører PDF...',
    });

    // Generate final PDF bytes
    const pdfBytes = await mergedPdf.save();

    const endTime = performance.now();
    const duration = endTime - startTime;

    self.postMessage({
      type: 'complete',
      id: requestId,
      result: {
        pdfBytes: pdfBytes,
        metadata: {
          totalFiles: files.length,
          totalPages: mergedPdf.getPageCount(),
          processingTime: duration,
          averageTimePerFile: duration / files.length,
        },
      },
    });

  } catch (error) {
    self.postMessage({
      type: 'error',
      id: requestId,
      error: {
        message: error.message,
        stage: 'merging',
        filesProcessed: processedFiles,
      },
    });
  }
}

/**
 * Validate a single PDF file
 */
async function validatePDF(fileData, requestId) {
  try {
    self.postMessage({
      type: 'progress',
      id: requestId,
      stage: 'validating',
      progress: 0,
      message: `Validerer ${fileData.name}...`,
    });

    const pdf = await PDFDocument.load(fileData.data);
    const pageCount = pdf.getPageCount();

    // Basic validation checks
    const isValid = pageCount > 0;
    const hasPages = pageCount > 0;

    self.postMessage({
      type: 'complete',
      id: requestId,
      result: {
        isValid,
        pageCount,
        hasPages,
        fileName: fileData.name,
        fileSize: fileData.data.byteLength,
      },
    });

  } catch (error) {
    self.postMessage({
      type: 'complete',
      id: requestId,
      result: {
        isValid: false,
        error: error.message,
        fileName: fileData.name,
      },
    });
  }
}

/**
 * Extract metadata from PDF
 */
async function extractMetadata(fileData, requestId) {
  try {
    const pdf = await PDFDocument.load(fileData.data);

    const metadata = {
      pageCount: pdf.getPageCount(),
      title: pdf.getTitle() || '',
      author: pdf.getAuthor() || '',
      subject: pdf.getSubject() || '',
      creator: pdf.getCreator() || '',
      producer: pdf.getProducer() || '',
      creationDate: pdf.getCreationDate(),
      modificationDate: pdf.getModificationDate(),
      fileName: fileData.name,
      fileSize: fileData.data.byteLength,
    };

    self.postMessage({
      type: 'complete',
      id: requestId,
      result: metadata,
    });

  } catch (error) {
    self.postMessage({
      type: 'error',
      id: requestId,
      error: {
        message: error.message,
        fileName: fileData.name,
      },
    });
  }
}

// Handle uncaught errors
self.onerror = function(error) {
  self.postMessage({
    type: 'error',
    error: {
      message: error.message,
      filename: error.filename,
      lineno: error.lineno,
      colno: error.colno,
    },
  });
};

// Memory monitoring
setInterval(() => {
  if (typeof performance !== 'undefined' && performance.memory) {
    const memory = performance.memory;
    const used = Math.round(memory.usedJSHeapSize / 1024 / 1024);
    const total = Math.round(memory.totalJSHeapSize / 1024 / 1024);
    const percentage = Math.round((memory.usedJSHeapSize / memory.totalJSHeapSize) * 100);

    if (percentage > 85) {
      self.postMessage({
        type: 'memory-warning',
        memoryUsage: {
          used,
          total,
          percentage,
        },
      });
    }
  }
}, 5000); // Check every 5 seconds

console.log('PDF Worker initialized and ready');
'use client';

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { PDFDocument } from 'pdf-lib';
import { AlertCircle, Shield, Clock, FileWarning, GripVertical } from 'lucide-react';
import { pdfValidator, ValidationResult, ValidationWarning } from '../utils/fileValidator';
import { SECURITY_MESSAGES, SECURITY_UTILS } from '../constants/security';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface PDFFile {
  file: File;
  id: string;
  name: string;
  size: number;
  validationResult?: ValidationResult;
  isValidating?: boolean;
}

interface SortablePDFCardProps {
  pdfFile: PDFFile;
  index: number;
  onRemove: (id: string) => void;
  formatFileSize: (bytes: number) => string;
}

function SortablePDFCard({ pdfFile, index, onRemove, formatFileSize }: SortablePDFCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: pdfFile.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all animate-slide-in-right ${
        isDragging ? 'z-50 shadow-xl' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          title="Dra for å endre rekkefølge"
        >
          <GripVertical className="h-5 w-5" />
        </button>
        <div className="relative">
          <svg className="h-8 w-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
          </svg>
          {pdfFile.isValidating && (
            <div className="absolute -top-1 -right-1">
              <svg className="animate-spin h-4 w-4 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          )}
          {pdfFile.validationResult && (
            <div className="absolute -top-1 -right-1">
              {pdfFile.validationResult.securityReport.riskLevel === 'low' && (
                <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
              {pdfFile.validationResult.securityReport.riskLevel === 'medium' && (
                <FileWarning className="w-4 h-4 text-yellow-500" />
              )}
              {pdfFile.validationResult.securityReport.riskLevel === 'high' && (
                <AlertCircle className="w-4 h-4 text-red-500" />
              )}
            </div>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="font-medium text-gray-900 dark:text-white">
              {pdfFile.name}
            </p>
            {SECURITY_UTILS.shouldWarnAboutFileSize(pdfFile.size) && (
              <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs rounded">
                Stor fil
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <span>{formatFileSize(pdfFile.size)}</span>
            {pdfFile.validationResult && (
              <span className="text-xs">
                • {pdfFile.validationResult.metadata?.pageCount || '?'} sider
                {pdfFile.validationResult.securityReport.riskLevel !== 'low' && (
                  <span className="ml-1 text-yellow-600">
                    • {pdfFile.validationResult.securityReport.suspiciousPatterns.length} advarsler
                  </span>
                )}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500 dark:text-gray-400">
          #{index + 1}
        </span>
        {pdfFile.validationResult && pdfFile.validationResult.warnings.length > 0 && (
          <button
            className="p-1 text-yellow-500 hover:text-yellow-600 transition-colors"
            title={`${pdfFile.validationResult.warnings.length} advarsler - klikk for detaljer`}
          >
            <FileWarning className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={() => onRemove(pdfFile.id)}
          className="p-1 text-gray-400 hover:text-red-500 transition-colors"
          title="Fjern fil"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default function PDFMerger() {
  const [pdfFiles, setPdfFiles] = useState<PDFFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [securityWarnings, setSecurityWarnings] = useState<ValidationWarning[]>([]);
  const [performanceWarnings, setPerformanceWarnings] = useState<ValidationWarning[]>([]);
  const [showSecurityDetails, setShowSecurityDetails] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setPdfFiles((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const validPdfFiles = acceptedFiles.filter(file =>
      SECURITY_UTILS.isAllowedMimeType(file.type) &&
      SECURITY_UTILS.isAllowedExtension(file.name)
    );

    if (validPdfFiles.length !== acceptedFiles.length) {
      setError(SECURITY_MESSAGES.INVALID_FILE_TYPE);
    } else {
      setError(null);
    }

    // Create PDF file objects with validation status
    const newPdfFiles: PDFFile[] = validPdfFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      name: SECURITY_UTILS.sanitizeFileName(file.name),
      size: file.size,
      isValidating: true
    }));

    setPdfFiles(prev => [...prev, ...newPdfFiles]);

    // Validate files in the background
    validateNewFiles(newPdfFiles);
  }, []);

  const validateNewFiles = async (files: PDFFile[]) => {
    const batchResult = await pdfValidator.validateFiles(files.map(f => f.file));

    // Update files with validation results
    setPdfFiles(prev => prev.map(file => {
      const result = batchResult.results.find(r =>
        SECURITY_UTILS.sanitizeFileName(r.fileName) === file.name
      );
      return {
        ...file,
        validationResult: result,
        isValidating: false
      };
    }));

    // Update warnings
    setPerformanceWarnings(batchResult.performanceWarnings);

    const allSecurityWarnings = batchResult.results.flatMap(r =>
      r.warnings.filter(w => w.type === 'security')
    );
    setSecurityWarnings(allSecurityWarnings);

    // Show error if any files failed validation
    const failedFiles = batchResult.results.filter(r => !r.isValid);
    if (failedFiles.length > 0) {
      setError(`${failedFiles.length} filer mislyktes validering. De kan fortsatt brukes, men vær forsiktig.`);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    multiple: true
  });

  const removeFile = (id: string) => {
    setPdfFiles(prev => prev.filter(file => file.id !== id));
    setError(null);

    // Recalculate warnings after file removal
    const remainingFiles = pdfFiles.filter(file => file.id !== id);
    updateWarningsForFiles(remainingFiles);
  };

  const updateWarningsForFiles = (files: PDFFile[]) => {
    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    const newPerformanceWarnings: ValidationWarning[] = [];

    if (SECURITY_UTILS.shouldWarnAboutFileCount(files.length)) {
      newPerformanceWarnings.push({
        type: 'performance',
        message: SECURITY_MESSAGES.MANY_FILES_WARNING,
        code: 'MANY_FILES_WARNING'
      });
    }

    if (SECURITY_UTILS.shouldWarnAboutTotalSize(totalSize)) {
      newPerformanceWarnings.push({
        type: 'performance',
        message: SECURITY_MESSAGES.LARGE_TOTAL_WARNING,
        code: 'LARGE_TOTAL_WARNING'
      });
    }

    setPerformanceWarnings(newPerformanceWarnings);
  };


  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const mergePDFs = async () => {
    if (pdfFiles.length < 2) {
      setError('Du må velge minst 2 PDF-filer for å slå dem sammen.');
      return;
    }

    // Check if any files are still validating
    const stillValidating = pdfFiles.some(file => file.isValidating);
    if (stillValidating) {
      setError('Vent til alle filer er validert før sammenslåing.');
      return;
    }

    // Check for high-risk files
    const highRiskFiles = pdfFiles.filter(file =>
      file.validationResult?.securityReport.riskLevel === 'high'
    );

    if (highRiskFiles.length > 0) {
      const proceed = confirm(
        `${highRiskFiles.length} filer har høy sikkerhetsrisiko. ` +
        `Disse kan inneholde farlig innhold. Vil du fortsette?`
      );
      if (!proceed) {
        return;
      }
    }

    setIsProcessing(true);
    setError(null);

    const startTime = Date.now();
    let processedFiles = 0;

    try {
      const mergedPdf = await PDFDocument.create();

      // Show progress for large operations
      const showProgress = pdfFiles.length > 5 || pdfFiles.some(f => f.size > 10 * 1024 * 1024);

      for (const pdfFile of pdfFiles) {
        try {
          const arrayBuffer = await pdfFile.file.arrayBuffer();
          const pdf = await PDFDocument.load(arrayBuffer);
          const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
          copiedPages.forEach((page) => mergedPdf.addPage(page));

          processedFiles++;

          // Check for memory warnings
          if (showProgress && typeof window !== 'undefined' && 'performance' in window) {
            const perfWithMemory = performance as Performance & {
              memory?: {
                usedJSHeapSize: number;
                totalJSHeapSize: number;
              };
            };
            if (perfWithMemory.memory && perfWithMemory.memory.usedJSHeapSize > perfWithMemory.memory.totalJSHeapSize * 0.8) {
              console.warn('High memory usage detected during PDF merge');
            }
          }

          // Check processing time
          const currentTime = Date.now();
          if (currentTime - startTime > 30000) { // 30 seconds warning
            console.warn('PDF merging taking longer than expected');
          }

        } catch (fileError) {
          console.error(`Feil ved behandling av ${pdfFile.name}:`, fileError);
          // Continue with other files, but show warning
          setError(`Advarsel: Kunne ikke behandle ${pdfFile.name}. Fortsetter med andre filer.`);
        }
      }

      if (processedFiles === 0) {
        throw new Error('Ingen filer kunne behandles');
      }

      const pdfBytes = await mergedPdf.save();
      const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `sammenslatt-pdf-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Performance feedback
      const totalTime = Date.now() - startTime;
      if (totalTime > 10000) { // More than 10 seconds
        console.log(`PDF merge completed in ${Math.round(totalTime / 1000)} seconds for ${processedFiles} files`);
      }

    } catch (err) {
      console.error('Feil ved sammenslåing av PDF:', err);
      if (err instanceof Error && err.message.includes('memory')) {
        setError(SECURITY_MESSAGES.MEMORY_WARNING + ' Prøv med færre eller mindre filer.');
      } else {
        setError('Det oppstod en feil ved sammenslåing av PDF-filene. Prøv igjen eller kontakt support.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Hero Section */}
      <div className="text-center animate-zoom-in">
        <div className="mb-8">
          <svg
            className="mx-auto h-16 w-16 text-blue-500 mb-4 animate-float"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Slå sammen PDF-filer enkelt og raskt
        </h2>
        <p className="text-gray-600 dark:text-gray-300 text-lg">
          Dra og slipp PDF-filene dine her, eller klikk for å velge filer
        </p>
      </div>

      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
          transition-all duration-200 ease-in-out animate-fade-in-scale
          ${isDragActive
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 drag-active'
            : 'border-gray-300 dark:border-gray-600 hover:border-blue-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
          }
        `}
      >
        <input {...getInputProps()} />
        <div className="space-y-4">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {isDragActive ? (
            <div className="animate-bounce-in">
              <p className="text-lg font-medium text-blue-600 dark:text-blue-400">
                Slipp PDF-filene her
              </p>
            </div>
          ) : (
            <div>
              <p className="text-lg font-medium text-gray-900 dark:text-white">
                Dra PDF-filer hit
              </p>
              <p className="text-gray-500 dark:text-gray-400">
                eller klikk for å velge filer
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg animate-shake">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Security Warnings */}
      {securityWarnings.length > 0 && (
        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start gap-2">
            <Shield className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-yellow-800 dark:text-yellow-200 font-medium mb-2">
                Sikkerhetsadvarsler ({securityWarnings.length})
              </h4>
              <div className="space-y-1">
                {securityWarnings.slice(0, 3).map((warning, index) => (
                  <p key={index} className="text-yellow-700 dark:text-yellow-300 text-sm">
                    {warning.message}
                  </p>
                ))}
                {securityWarnings.length > 3 && (
                  <button
                    onClick={() => setShowSecurityDetails(!showSecurityDetails)}
                    className="text-yellow-600 dark:text-yellow-400 text-sm underline hover:no-underline"
                  >
                    {showSecurityDetails ? 'Vis færre' : `Vis ${securityWarnings.length - 3} til`}
                  </button>
                )}
                {showSecurityDetails && securityWarnings.slice(3).map((warning, index) => (
                  <p key={index + 3} className="text-yellow-700 dark:text-yellow-300 text-sm">
                    {warning.message}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Performance Warnings */}
      {performanceWarnings.length > 0 && (
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-start gap-2">
            <Clock className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-blue-800 dark:text-blue-200 font-medium mb-2">
                Ytelsesadvarsler
              </h4>
              <div className="space-y-1">
                {performanceWarnings.map((warning, index) => (
                  <p key={index} className="text-blue-700 dark:text-blue-300 text-sm">
                    {warning.message}
                  </p>
                ))}
              </div>
              <p className="text-blue-600 dark:text-blue-400 text-xs mt-2">
                Disse filene vil fortsatt behandles, men det kan ta lenger tid.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* File List */}
      {pdfFiles.length > 0 && (
        <div className="space-y-4 animate-fade-in">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Valgte filer ({pdfFiles.length})
          </h3>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={pdfFiles.map(file => file.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {pdfFiles.map((pdfFile, index) => (
                  <SortablePDFCard
                    key={pdfFile.id}
                    pdfFile={pdfFile}
                    index={index}
                    onRemove={removeFile}
                    formatFileSize={formatFileSize}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Floating Merge Button */}
      {pdfFiles.length > 0 && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50 animate-fade-in">
          <div className="flex flex-col items-center gap-2">
            {/* Status message above button */}
            <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
              {pdfFiles.length < 2 && (
                <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                  Legg til minst 2 PDF-filer for å slå dem sammen
                </p>
              )}
              {pdfFiles.some(f => f.isValidating) && pdfFiles.length >= 2 && (
                <p className="text-sm text-blue-600 dark:text-blue-400 whitespace-nowrap">
                  Validerer filer... Dette kan ta litt tid for store filer.
                </p>
              )}
              {pdfFiles.length >= 2 && !pdfFiles.some(f => f.isValidating) && (
                <p className="text-sm text-green-600 dark:text-green-400 whitespace-nowrap">
                  ✓ Alle filer er klare for sammenslåing!
                </p>
              )}
            </div>
            
            {/* Floating action button */}
            <button
              onClick={mergePDFs}
              disabled={isProcessing || pdfFiles.length < 2}
              className="inline-flex items-center px-8 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold rounded-full shadow-2xl hover:shadow-3xl hover:scale-105 transition-all duration-200 btn-hover-effect focus-ring backdrop-blur-sm"
            >
              {isProcessing ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Slår sammen...
                </>
              ) : (
                <>
                  <svg className="mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Slå sammen PDF ({pdfFiles.length} filer)
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Add padding to prevent content from being hidden behind floating button */}
      {pdfFiles.length > 0 && <div className="h-32" />}

    </div>
  );
}
import PDFMerger from '../components/PDFMerger';

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <main className="container mx-auto py-8">
        <PDFMerger />
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-16">
        <div className="container mx-auto px-6 py-8">
          <div className="text-center space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              PDF Slåsammen
            </h3>
            <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Et gratis, sikkert og enkelt verktøy for å slå sammen PDF-filer.
              Alle filer behandles lokalt i nettleseren din - ingen data sendes til servere.
            </p>
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-500 dark:text-gray-400">
              <span>✓ 100% gratis</span>
              <span>✓ Ingen registrering</span>
              <span>✓ Behandles lokalt</span>
              <span>✓ Sikker og privat</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
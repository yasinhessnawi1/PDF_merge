# Teknisk Arkitektur - PDF Slåsammen

## Oversikt

PDF Slåsammen er bygget som en moderne, klient-side webapplikasjon som benytter Next.js App Router og behandler alle PDF-operasjoner lokalt i brukerens nettleser.

## Arkitekturdiagram

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Brukerens     │    │   Next.js App   │    │   PDF-lib       │
│   Nettleser     │◄──►│   Frontend      │◄──►│   Engine        │
└─────────────────┘    └─────────────────┘    └─────────────────┘
        │                       │                       │
        │                       │                       │
        ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Lokalt        │    │   React         │    │   PDF Document  │
│   Filsystem     │    │   Komponenter   │    │   Manipulation  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Hovedkomponenter

### 1. Frontend Arkitektur

#### Next.js App Router
- **Layout**: `/src/app/layout.tsx` - Hovedelayout med norsk språkstøtte
- **Hovedside**: `/src/app/page.tsx` - Landing page med PDF merger
- **Metadata**: SEO-optimalisert med norske søkeord
- **Responsive**: Fullstendig responsiv design med Tailwind CSS

#### React Komponenter

```typescript
src/components/
├── PDFMerger.tsx          # Hovedkomponent for PDF-sammenslåing
├── MergeButton.tsx        # Sammenslåing-knapp med progress
├── Footer.tsx             # Informasjonsfooter
├── FileUpload.tsx         # Filopplastingskomponent
├── ProgressBar.tsx        # Fremdriftsviser
└── Layout.tsx             # Layout wrapper
```

### 2. PDF-behandling

#### PDF-lib Engine
```typescript
import { PDFDocument } from 'pdf-lib';

// Hovedsammenslåingslogikk
const mergePDFs = async () => {
  const mergedPdf = await PDFDocument.create();

  for (const pdfFile of pdfFiles) {
    const arrayBuffer = await pdfFile.file.arrayBuffer();
    const pdf = await PDFDocument.load(arrayBuffer);
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  return await mergedPdf.save();
};
```

#### Filbehandling
- **React-dropzone**: Drag-and-drop funksjonalitet
- **FileReader API**: Lokalt fillesing
- **Blob API**: PDF-generering og nedlasting
- **URL.createObjectURL**: Automatisk nedlasting

### 3. Tilstandshåndtering

#### Lokal React State
```typescript
interface PDFFile {
  file: File;
  id: string;
  name: string;
  size: number;
}

const [pdfFiles, setPdfFiles] = useState<PDFFile[]>([]);
const [isProcessing, setIsProcessing] = useState(false);
const [error, setError] = useState<string | null>(null);
```

#### Filvalidering
- MIME-type sjekk: `application/pdf`
- Filstørrelse validering
- Korrupsjonsjekk ved lasting

### 4. Brukergrensesnitt

#### Design System
- **Tailwind CSS 4**: Utility-first CSS framework
- **Responsiv**: Mobile-first tilnærming
- **Dark Mode**: Automatisk mørk/lys modus
- **Animasjoner**: Subtile overgangseffekter

#### Tilgjengelighet
- **ARIA-etiketter**: Skjermleser-vennlig
- **Tastaturnavigasjon**: Full tastaturstøtte
- **Kontrast**: WCAG 2.1 AA-kompatibel
- **Fokusindikatorer**: Tydelige fokusmarkører

## Sikkerheetsarkitektur

### Klient-side Sikkerhet

#### Ingen Server-kommunikasjon
```typescript
// Alle operasjoner skjer lokalt
const processFiles = async (files: File[]) => {
  // Ingen fetch() kall
  // Ingen XMLHttpRequest
  // Ingen server-side prosessering
  return await localPDFProcessing(files);
};
```

#### Input Validering
```typescript
const validateFile = (file: File): boolean => {
  // MIME-type validering
  if (file.type !== 'application/pdf') return false;

  // Filstørrelse begrensninger
  if (file.size > MAX_FILE_SIZE) return false;

  // Filnavn validering
  if (!isValidFileName(file.name)) return false;

  return true;
};
```

#### Memory Management
```typescript
// Automatisk opprydding av objekter
const cleanup = () => {
  URL.revokeObjectURL(downloadUrl);
  // Frigjør memory references
  setPdfFiles([]);
};
```

## Performance Optimalisering

### Lazy Loading
```typescript
// Dynamic imports for store biblioteker
const loadPDFLib = () => import('pdf-lib');
```

### Chunk Processing
```typescript
// Prosesser store filer i chunks
const processLargeFile = async (file: File) => {
  const CHUNK_SIZE = 1024 * 1024; // 1MB chunks
  // Implementer chunked prosessering
};
```

### Web Workers (Fremtidig)
```typescript
// Flytt tung prosessering til web worker
const worker = new Worker('/pdf-worker.js');
worker.postMessage({ files, action: 'merge' });
```

## Utvikling og Bygging

### Development Workflow
```bash
# Start utviklingsserver
npm run dev

# Type checking
npx tsc --noEmit

# Linting
npm run lint

# Building
npm run build
```

### Build Optimalisering
```typescript
// next.config.ts
const nextConfig = {
  experimental: {
    optimizeCss: true,
    webpackMemoryOptimizations: true,
  },
  swcMinify: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  }
};
```

## Deployment Arkitektur

### Static Generation
```typescript
// Alle sider er statisk generert
export default function Page() {
  return <StaticContent />;
}
```

### CDN Distribution
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Bruker        │    │   CDN/Edge      │    │   Origin        │
│   (Norge)       │◄──►│   (Europa)      │◄──►│   (Vercel)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Caching Strategy
```typescript
// Service Worker for offline caching
self.addEventListener('fetch', (event) => {
  if (event.request.destination === 'document') {
    event.respondWith(
      caches.match(event.request)
        .then(response => response || fetch(event.request))
    );
  }
});
```

## Testing Strategy

### Unit Testing
```typescript
// Component testing med React Testing Library
import { render, screen } from '@testing-library/react';
import PDFMerger from '../PDFMerger';

test('renders upload area', () => {
  render(<PDFMerger />);
  expect(screen.getByText(/dra og slipp/i)).toBeInTheDocument();
});
```

### Integration Testing
```typescript
// End-to-end testing med Playwright
test('complete PDF merge workflow', async ({ page }) => {
  await page.goto('/');
  await page.setInputFiles('input[type="file"]', ['test1.pdf', 'test2.pdf']);
  await page.click('button:has-text("Slå sammen")');
  // Verifiser nedlasting
});
```

## Skalering og Vedlikehold

### Bundle Analysis
```bash
# Analyser bundle størrelse
npm run build
npx @next/bundle-analyzer
```

### Performance Monitoring
```typescript
// Web Vitals tracking
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

getCLS(console.log);
getFID(console.log);
getFCP(console.log);
getLCP(console.log);
getTTFB(console.log);
```

### Error Handling
```typescript
// Global error boundary
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error uten å sende til server
    console.error('PDF Merger Error:', error, errorInfo);
  }
}
```

## Fremtidige Utvidelser

### Planlagte Forbedringer
1. **Web Workers**: For bedre ytelse ved store filer
2. **Service Worker**: For offline funksjonalitet
3. **PWA**: Progressive Web App capabilities
4. **Advanced PDF**: Støtte for passordbeskyttede PDF-er
5. **Batch Processing**: Behandle flere sett med filer samtidig

### Tekniske Forbedringer
1. **Virtualisering**: For lange fillister
2. **Compression**: PDF-komprimering etter sammenslåing
3. **Preview**: Forhåndsvisning av PDF-sider
4. **Reordering**: Drag-and-drop rekkefølge endring
5. **Split Mode**: Mulighet til å dele PDF-er også

---

*Denne arkitekturdokumentasjonen beskriver den nåværende implementasjonen og planlagte forbedringer for PDF Slåsammen-applikasjonen.*
# PDF Slåsammen - Norsk PDF Sammenslåingverktøy

![PDF Slåsammen](https://via.placeholder.com/800x400/3B82F6/FFFFFF?text=PDF+Sl%C3%A5sammen)

En gratis, sikker og enkel webapplikasjon for å slå sammen flere PDF-filer til ett dokument. Bygget med Next.js og TypeScript, med full norsk språkstøtte.

## 🚀 Hovedfunksjoner

- **100% Gratis**: Ingen kostnader eller skjulte avgifter
- **Sikker og Privat**: All behandling skjer lokalt i nettleseren din
- **Ingen Registrering**: Start å bruke verktøyet umiddelbart
- **Responsivt Design**: Fungerer perfekt på desktop, tablet og mobil
- **Norsk Språk**: Komplett norsk grensesnitt og brukeropplevelse
- **Drag-and-Drop**: Enkel filopplasting med dra-og-slipp-funksjonalitet
- **Ubegrenset Antall Filer**: Slå sammen så mange PDF-filer du vil

## 📋 Bruksanvisning

1. **Last opp filer**: Dra og slipp PDF-filer til opplastingsområdet eller klikk for å velge filer
2. **Organiser rekkefølge**: Filene slås sammen i den rekkefølgen de vises
3. **Slå sammen**: Klikk på "Slå sammen PDF-er" knappen
4. **Last ned**: Den sammenslåtte filen lastes automatisk ned til din enhet

## 🛠️ Teknisk Stack

- **Frontend**: Next.js 15.5.4 med React 19
- **Språk**: TypeScript
- **Styling**: Tailwind CSS 4
- **PDF-behandling**: PDF-lib for klient-side PDF-manipulasjon
- **Filopplasting**: React-dropzone for drag-and-drop funksjonalitet
- **Ikoner**: Lucide React for moderne ikoner

## 🚦 Kom i gang

### Forutsetninger

- Node.js 18+ installert på systemet ditt
- npm, yarn, pnpm eller bun som pakkebehandler

### Installasjon

1. Klon repositoriet:
```bash
git clone <repository-url>
cd eystein
```

2. Installer avhengigheter:
```bash
npm install
# eller
yarn install
# eller
pnpm install
```

3. Start utviklingsserveren:
```bash
npm run dev
# eller
yarn dev
# eller
pnpm dev
```

4. Åpne [http://localhost:3000](http://localhost:3000) i nettleseren din

## 🔧 Tilgjengelige Scripts

```bash
# Start utviklingsserveren
npm run dev

# Bygg for produksjon
npm run build

# Start produksjonsserveren
npm run start

# Kjør ESLint
npm run lint
```

## 📁 Prosjektstruktur

```
eystein/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── layout.tsx         # Hovedelayout med norsk språkstøtte
│   │   └── page.tsx           # Hovedside
│   ├── components/            # React-komponenter
│   │   └── PDFMerger.tsx      # Hovedkomponent for PDF-sammenslåing
│   └── globals.css            # Globale CSS-stiler
├── public/                    # Statiske filer
├── package.json              # Prosjektavhengigheter
├── tsconfig.json             # TypeScript-konfiguration
├── tailwind.config.js        # Tailwind CSS-konfiguration
└── next.config.ts            # Next.js-konfiguration
```

## 🔒 Sikkerhet og Personvern

- **Lokalt behandling**: Alle filer behandles utelukkende i din nettleser
- **Ingen opplasting**: Ingen filer sendes til servere eller tredjeparter
- **Ingen datalagrering**: Ingen brukerdata lagres permanent
- **HTTPS**: Anbefalt for produksjonsbruk
- **Ingen sporing**: Ingen brukeranalyse eller sporingsverktøy

## 🌐 Nettleserstøtte

- **Chrome**: 70+
- **Firefox**: 65+
- **Safari**: 12+
- **Edge**: 79+

## 📱 Responsiv Design

Applikasjonen er fullstendig responsiv og fungerer optimalt på:
- **Desktop**: Full funksjonalitet med stor skjerm
- **Tablet**: Tilpasset berøringsvennlig grensesnitt
- **Mobile**: Kompakt layout optimalisert for små skjermer

## 🚀 Deployment

### Vercel (Anbefalt)

1. Push koden til GitHub
2. Koble til Vercel
3. Deploy automatisk ved push til main branch

### Andre plattformer

```bash
# Bygg for produksjon
npm run build

# Start produksjonsserveren
npm run start
```

## 🤝 Bidrag

Bidrag er velkommen! For å bidra:

1. Fork repositoriet
2. Opprett en feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit endringene dine (`git commit -m 'Add some AmazingFeature'`)
4. Push til branchen (`git push origin feature/AmazingFeature`)
5. Åpne en Pull Request

## 📄 Lisens

Dette prosjektet er lisensiert under MIT-lisensen. Se [LICENSE](LICENSE) filen for detaljer.

## 🆘 Support

Hvis du opplever problemer eller har spørsmål:

1. Sjekk [FAQ](#-ofte-stilte-spørsmål) nedenfor
2. Opprett en issue på GitHub
3. Se dokumentasjonen for tekniske detaljer

## ❓ Ofte stilte spørsmål

**Q: Er mine filer sikre?**
A: Ja, alle filer behandles lokalt i nettleseren din. Ingen data sendes til servere.

**Q: Hvor mange filer kan jeg slå sammen?**
A: Det er ingen hard grense, men nettleserens ytelse kan påvirkes av svært store filer eller mange filer.

**Q: Hvilke filtyper støttes?**
A: Kun PDF-filer (.pdf) støttes for øyeblikket.

**Q: Fungerer det uten internett?**
A: Når siden er lastet, kan du bruke verktøyet offline.

**Q: Kan jeg endre rekkefølgen på filene?**
A: Ja, filene slås sammen i den rekkefølgen de vises i listen.

## 🔄 Versjonering

Vi bruker [SemVer](http://semver.org/) for versjonering. For tilgjengelige versjoner, se tags på dette repositoriet.

## 🏗️ Bygget med

- [Next.js](https://nextjs.org/) - React-rammeverket
- [TypeScript](https://www.typescriptlang.org/) - Typet JavaScript
- [Tailwind CSS](https://tailwindcss.com/) - CSS-rammeverk
- [PDF-lib](https://pdf-lib.js.org/) - PDF-manipulasjon
- [React-dropzone](https://react-dropzone.js.org/) - Fil drag-and-drop

## 🎯 Fremtidige funksjoner

- [ ] Støtte for passordbeskyttede PDF-er
- [ ] Forhåndsvisning av PDF-sider
- [ ] Mulighet til å reorganisere sider
- [ ] Batch-prosessering av mapper
- [ ] Mer avanserte sammenslåingsalternativer

---

**Laget med ❤️ i Norge** | **100% Gratis** | **Åpen kildekode**

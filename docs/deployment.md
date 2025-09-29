# Deployment Guide - PDF Slåsammen

## Deployment Oversikt

PDF Slåsammen er en statisk Next.js-applikasjon som kan deployes på en rekke plattformer. Denne guiden dekker de mest populære deployment-alternativene.

## 🚀 Anbefalt: Vercel Deployment

Vercel er den enkleste og mest optimaliserte måten å deploye Next.js-applikasjoner på.

### Automatisk Deployment

1. **Push til GitHub**:
```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

2. **Koble til Vercel**:
   - Gå til [vercel.com](https://vercel.com)
   - Logg inn med GitHub-kontoen din
   - Klikk "New Project"
   - Velg ditt repository
   - Konfigurer deployment

3. **Deployment Innstillinger**:
```json
{
  "name": "pdf-slasammen",
  "version": 2,
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "installCommand": "npm install",
  "devCommand": "npm run dev"
}
```

### Environment Variables (Vercel)
```bash
# I Vercel Dashboard -> Settings -> Environment Variables
NODE_ENV=production
NEXT_PUBLIC_APP_NAME=PDF Slåsammen
```

### Custom Domain Setup
```bash
# I Vercel Dashboard -> Settings -> Domains
# Legg til ditt domene:
pdf-slasammen.no
www.pdf-slasammen.no
```

## 🌐 Alternative Deployment Plattformer

### Netlify

1. **Build Innstillinger**:
```toml
# netlify.toml
[build]
  publish = ".next"
  command = "npm run build"

[build.environment]
  NODE_VERSION = "18"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

2. **Deploy Script**:
```bash
# Installer Netlify CLI
npm install -g netlify-cli

# Logg inn
netlify login

# Deploy
netlify deploy --prod --dir=.next
```

### GitHub Pages

1. **Workflow Setup** (`.github/workflows/deploy.yml`):
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v2

    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'

    - name: Install dependencies
      run: npm install

    - name: Build
      run: npm run build

    - name: Export
      run: npm run export

    - name: Deploy
      uses: peaceiris/actions-gh-pages@v3
      with:
        github_token: ${{ secrets.GITHUB_TOKEN }}
        publish_dir: ./out
```

2. **Next.js Config for Static Export**:
```typescript
// next.config.ts
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  }
};
```

### Digital Ocean App Platform

1. **App Spec** (`.do/app.yaml`):
```yaml
name: pdf-slasammen
services:
- name: web
  source_dir: /
  github:
    repo: your-username/eystein
    branch: main
  run_command: npm start
  environment_slug: node-js
  instance_count: 1
  instance_size_slug: basic-xxs
  routes:
  - path: /
  build_command: npm run build
```

### Cloudflare Pages

1. **Build Innstillinger**:
```bash
# Build command
npm run build

# Build output directory
.next

# Environment variables
NODE_VERSION=18
NODE_ENV=production
```

2. **wrangler.toml**:
```toml
name = "pdf-slasammen"
compatibility_date = "2024-01-01"

[site]
bucket = ".next"
```

## 🐳 Docker Deployment

### Dockerfile

```dockerfile
# Dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  pdf-slasammen:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    restart: unless-stopped
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.pdf-app.rule=Host(`pdf-slasammen.no`)"
```

### Build og Deploy

```bash
# Bygg Docker image
docker build -t pdf-slasammen .

# Kjør lokalt
docker run -p 3000:3000 pdf-slasammen

# Deploy til registry
docker tag pdf-slasammen your-registry/pdf-slasammen:latest
docker push your-registry/pdf-slasammen:latest
```

## ⚙️ Server Deployment (VPS/Dedicated)

### Nginx Configuration

```nginx
# /etc/nginx/sites-available/pdf-slasammen
server {
    listen 80;
    server_name pdf-slasammen.no www.pdf-slasammen.no;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name pdf-slasammen.no www.pdf-slasammen.no;

    ssl_certificate /etc/ssl/certs/pdf-slasammen.crt;
    ssl_certificate_key /etc/ssl/private/pdf-slasammen.key;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Cache static assets
    location /_next/static {
        proxy_pass http://localhost:3000;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
```

### PM2 Process Manager

```bash
# Installer PM2
npm install -g pm2

# Opprett ecosystem fil
```

```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'pdf-slasammen',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/pdf-slasammen',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    instances: 'max',
    exec_mode: 'cluster',
    watch: false,
    max_memory_restart: '1G',
    error_file: '/var/log/pm2/pdf-slasammen.error.log',
    out_file: '/var/log/pm2/pdf-slasammen.out.log',
    log_file: '/var/log/pm2/pdf-slasammen.log'
  }]
};
```

```bash
# Start applikasjon
pm2 start ecosystem.config.js

# Lagre PM2 konfigurasjon
pm2 save
pm2 startup
```

## 🔒 SSL/TLS Setup

### Let's Encrypt (Gratis SSL)

```bash
# Installer Certbot
sudo apt install certbot python3-certbot-nginx

# Få SSL-sertifikat
sudo certbot --nginx -d pdf-slasammen.no -d www.pdf-slasammen.no

# Automatisk fornyelse
sudo crontab -e
# Legg til:
0 12 * * * /usr/bin/certbot renew --quiet
```

### Cloudflare SSL

```bash
# Sett Cloudflare som proxy
# Aktiver "Full (Strict)" SSL mode
# Aktiver "Always Use HTTPS"
```

## 📊 Monitoring og Logging

### Health Check Endpoint

```typescript
// pages/api/health.ts
export default function handler(req, res) {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version
  });
}
```

### Uptime Monitoring

```bash
# UptimeRobot ping setup
curl -X POST "https://api.uptimerobot.com/v2/newMonitor" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "api_key=YOUR_API_KEY&format=json&type=1&url=https://pdf-slasammen.no/api/health&friendly_name=PDF Slåsammen"
```

## 🚀 Performance Optimalisering

### Next.js Production Config

```typescript
// next.config.ts
const nextConfig = {
  experimental: {
    optimizeCss: true,
    webpackMemoryOptimizations: true,
  },

  compress: true,

  poweredByHeader: false,

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
};
```

### CDN Setup

```typescript
// For statiske ressurser
const CDN_URL = 'https://cdn.pdf-slasammen.no';

const nextConfig = {
  assetPrefix: process.env.NODE_ENV === 'production' ? CDN_URL : '',
};
```

## 🔧 Deployment Checklist

### Pre-deployment
- [ ] Kjør `npm run build` lokalt uten feil
- [ ] Test alle hovedfunksjoner
- [ ] Valider Norwegian language content
- [ ] Sjekk responsive design på alle skjermstørrelser
- [ ] Verifiser at PDF-sammenslåing fungerer korrekt

### Security
- [ ] SSL/TLS-sertifikat installert og konfigurert
- [ ] Security headers konfigurert
- [ ] HTTPS redirect aktivert
- [ ] Content Security Policy definert

### Performance
- [ ] Gzip compression aktivert
- [ ] Static assets caching konfigurert
- [ ] CDN setup (hvis aktuelt)
- [ ] Image optimization aktivert

### Monitoring
- [ ] Health check endpoint aktivert
- [ ] Uptime monitoring konfigurert
- [ ] Error logging setup
- [ ] Performance monitoring aktivert

### SEO
- [ ] Meta tags konfigurert for norsk målgruppe
- [ ] sitemap.xml generert
- [ ] robots.txt konfigurert
- [ ] Google Search Console setup

### Post-deployment
- [ ] Verifiser at nettstedet er tilgjengelig
- [ ] Test alle hovedfunksjoner i produksjon
- [ ] Sjekk SSL-sertifikat status
- [ ] Verifiser at monitoring fungerer
- [ ] Test ytelse med reelle filer

## 🆘 Troubleshooting

### Vanlige Problemer

**Build Feil**:
```bash
# Rydd npm cache
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

**Memory Issues**:
```bash
# Øk Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=4096"
```

**Port Conflicts**:
```bash
# Sjekk hvilken prosess bruker port 3000
lsof -ti:3000
kill -9 <PID>
```

**SSL Issues**:
```bash
# Test SSL-sertifikat
openssl s_client -connect pdf-slasammen.no:443
```

### Rollback Strategy

```bash
# PM2 rollback
pm2 stop pdf-slasammen
git checkout previous-stable-commit
npm install
npm run build
pm2 restart pdf-slasammen

# Vercel rollback
# Gå til Vercel Dashboard -> Deployments -> Promote previous deployment
```

---

*Denne deployment-guiden dekker alle hovedscenarier for å få PDF Slåsammen i produksjon. Velg den metoden som passer best for dine behov og tekniske infrastruktur.*
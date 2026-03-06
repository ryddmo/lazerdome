# 🎯 Lazerdome Event Registration System

Ett enkelt anmälningssystem för klassens Lazerdome-event med bekräftelsemail och avbokningsformulär.

## Features ✨

- 📝 **Anmälningsformulär** - Enkel registrering med namn och email
- ✅ **Bekräftelsemail** - Deltagare får email när de anmäler sig
- ❌ **Avbokning** - Möjlighet att avboka med anledning
- 👨‍💼 **Admin Panel** - Överblick över alla anmälda och statistik
- 💰 **Betalningshandling** - Spåra förväntad intäkt (300 kr per deltagare)

## Krav 📋

- Node.js (v14 eller senare)
- npm
- Gmail-konto (för att skicka bekräftelsemail)

## Installation 🛠️

1. **Installera dependencies:**

```bash
npm install
```

2. **Konfigurera email** (Gmail):
   - Gå till ditt Google-konto och aktivera "2-Step Verification"
   - Generera en "App Password" för Gmail
   - Skapa en `.env`-fil (eller sätt environment variabler):

   ```
   EMAIL_USER=din-email@gmail.com
   EMAIL_PASS=din-app-password
   SWISH_BUSINESS_NUMBER=1234567890
   SWISH_PHONE_NUMBER=1234567890
   ```

3. **Konfigurera Swish** (valfritt för testning):
   - Få ett Swish-affärsprogram (e-handel) från Swish
   - Uppdatera `.env` med:
     - `SWISH_BUSINESS_NUMBER` - Ditt Swish-affärsnum
     - `SWISH_PHONE_NUMBER` - Swish-telefonnummer för betalningar
   - För testning kan du använda dummy-värden

4. **Starta servern:**

```bash
npm start
```

Servern körs på `http://localhost:3000`

## Sidor 🌐

- **Hem / Anmälan**: `http://localhost:3000/` - Registreringsformulär
- **Betalning**: `http://localhost:3000/payment.html` - Swish-betalning (dirigeras automatiskt)
- **Avboka**: `http://localhost:3000/avboka.html` - Avbokningsformulär
- **Admin Panel**: `http://localhost:3000/admin.html` - Överblick + statistik + betalningsstatus

## Filstruktur 📁

```
.
├── server.js           # Express-server med API
├── package.json        # Dependencies
├── public/
│   ├── index.html      # Anmälningsformulär
│   ├── avboka.html     # Avbokningsformulär
│   ├── admin.html      # Adminpanel
│   └── style.css       # Styling
└── data/
    └── participants.json # Data lagras här
```

## API Endpoints 🔌

### GET /api/participants

Hämta alla anmälda deltagare

**Svar:**

```json
[
  {
    "id": 123456,
    "name": "Anna",
    "email": "anna@example.com",
    "registeredAt": "2026-03-04T10:30:00Z",
    "cancelled": false,
    "cancellationReason": null
  }
]
```

### POST /api/register

Registrera en ny deltagare

**Payload:**

```json
{
  "name": "Anna",
  "email": "anna@example.com"
}
```

### POST /api/cancel

Avboka en anmälan

**Payload:**

```json
{
  "email": "anna@example.com",
  "reason": "Blev sjuk"
}
```

### GET /api/stats

Hämta statistik

**Svar:**

```json
{
  "totalRegistrations": 5,
  "activeParticipants": 4,
  "cancelledSignups": 1,
  "paidParticipants": 3,
  "expectedRevenue": "1200 kr",
  "collectedRevenue": "900 kr"
}
```

### POST /api/payment/generate

Generera Swish-betalningslänk och QR-kod

**Payload:**

```json
{
  "paymentId": "uuid-här",
  "email": "anna@example.com"
}
```

**Svar:**

```json
{
  "success": true,
  "paymentId": "uuid-här",
  "paymentLink": "swish://paymentrequest?phonenumber=1234567890&amount=300&message=...",
  "qrCode": "data:image/png;base64,...",
  "amount": 300,
  "message": "Lazerdome123456",
  "phoneNumber": "1234567890"
}
```

### POST /api/payment/confirm

Bekräfta att betalning är genomförd

**Payload:**

```json
{
  "paymentId": "uuid-här",
  "email": "anna@example.com"
}
```

## Betalningsflödet 💳

1. Användare anmäler sig → System genererar unik `paymentId`
2. Användare dirigeras till betalningssidan
3. Betalningssidan visar Swish QR-kod och betalningslänk
4. Användare skannar QR eller klickar länken, betalar 300 kr
5. Användare klickar "Bekräfta betalning" på sidan
6. Betalning bekräftas i systemet → Email skickas
7. Admin-panelen uppdateras med betalningsstatus

## Development 👨‍💻

För att använda nodemon (auto-reload på fil-ändringar):

```bash
npm run dev
```

## Swish-konfigurering 🎯

### För testning:

Systemet fungerar direkt utan Swish-konfigurering. QR-koderna genereras automatiskt baserat på de värden du sätter i `.env`.

### För faktisk Swish-integration:

1. Registrera dig för [Swish e-handel](https://www.swish.nu/)
2. Få ditt affärsnum och API-nyckel
3. Uppdatera `.env`:
   ```
   SWISH_BUSINESS_NUMBER=ditt_affärsnum
   SWISH_PHONE_NUMBER=det_telefonnummer_du_fär_av_swish
   ```
4. Betalningsflödet kommer då att fungera med faktiska Swish-transaktioner

### Nuvarande testnivå:

- ✅ QR-kod genereras och kan skannas (simulerat Swish)
- ✅ Betalning kan "bekräftas" manuellt
- ✅ Systemet spårar betalningsstatus
- ⏳ För live-system: Implementera Swish webhook för automatisk bekräftelse

## Nästa steg? 🚀

- [x] ✅ Swish-betalnings-integration
- [ ] Lägg till lösenord för adminpanelen
- [ ] Automatisk betalningsbekräftelse via Swish API webhook
- [ ] SMS-bekräftelse istället för email (valfritt)
- [ ] Bättre felhantering och validering
- [ ] Deploy till server (Heroku, DigitalOcean, etc.)
- [ ] Deploy till server (Heroku, DigitalOcean, etc.)

## Notering ⚠️

För nu är data sparad i en JSON-fil. Det räcker för ett klassproject, men för större applikationer bör man använda en databas (MongoDB, PostgreSQL, etc.).

---

Lycka till med eventen! 🎯🎮

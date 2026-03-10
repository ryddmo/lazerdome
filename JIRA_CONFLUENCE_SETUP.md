# 🔗 Jira & Confluence Integration

## Jira-integration ✅

Systemet är nu konfigurerat för att **automatiskt skapa Jira-issues** när någon registererar sig till Lazerdome-eventen!

### Vad händer?

1. Någon fyller i registreringsformuläret
2. En ny Jira-issue skapas automatiskt i DEV-projektet
3. Issuen innehåller deltagares namn, email och anmäldatum
4. Labeln "lazerdome" och "registration" läggs på automatiskt

### Steg för att sätta upp

#### 1. Generera Jira API-token

- Gå till: https://id.atlassian.com/manage-profile/security/api-tokens
- Klicka "Create API token"
- Kopiera token och spara säkert

#### 2. Kopiera och editera `.env`-filen

```bash
cp .env.example .env
```

Fyll sedan i:

```env
JIRA_URL=https://knowit-team-sr.atlassian.net/
JIRA_USER_EMAIL=ditt-atlassian-email@knowit.se
JIRA_API_TOKEN=din-api-token-här
JIRA_PROJECT_KEY=DEV
```

#### 3. Starta servern

```bash
npm start
```

#### 4. Testa registreringen

- Öppna http://localhost:3000
- Fyll i formuläret
- Kontrollera att en ny issue skapades i Jira DEV-projektet 🎯

---

## Confluence-integration (nästa steg)

Nästa kan vi dokumentera systemet direkt i Confluence:

- [ ] Skapa förklaring av hur systemet fungerar
- [ ] Automatisk synkronisering av registreringssiffror
- [ ] Länka mellan Jira-issues och Confluence-sida

Berätta när du vill sätta upp Confluence-delen! 📚

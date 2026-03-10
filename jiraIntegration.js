const { Version3Client } = require("jira.js");

// Initialisera Jira-klienten
const jira = new Version3Client({
  host: process.env.JIRA_URL,
  authentication: {
    basic: {
      email: process.env.JIRA_USER_EMAIL,
      apiToken: process.env.JIRA_API_TOKEN,
    },
  },
});

/**
 * Skapa en Jira-issue när någon registereras
 * @param {Object} registration - Registreringsobjekt {name, email, date}
 * @returns {Promise<Object>} Jira issue-objekt
 */
async function createJiraIssueFromRegistration(registration) {
  try {
    const issue = await jira.issues.createIssue({
      fields: {
        project: {
          key: process.env.JIRA_PROJECT_KEY,
        },
        summary: `📝 Ny anmälan: ${registration.name}`,
        description: {
          version: 1,
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: `Ny anmälan till Lazerdome-event\n\n`,
                },
                {
                  type: "text",
                  text: `Namn: ${registration.name}\n`,
                },
                {
                  type: "text",
                  text: `Email: ${registration.email}\n`,
                },
                {
                  type: "text",
                  text: `Anmäldatum: ${new Date(registration.date).toLocaleString("sv-SE")}\n`,
                },
              ],
            },
          ],
        },
        issuetype: {
          name: "Task",
        },
        labels: ["lazerdome", "registration"],
      },
    });

    console.log(`✅ Jira-issue skapad: ${issue.key}`);
    return issue;
  } catch (error) {
    console.error("❌ Fel vid skapande av Jira-issue:", error.message);
    throw error;
  }
}

/**
 * Uppdatera Jira-issue när någon avbokar
 * @param {string} registrationId - Registrerings-ID
 * @param {string} reason - Orsak till avbokning
 * @returns {Promise<void>}
 */
async function updateJiraIssueForCancellation(registrationId, reason) {
  try {
    // Denna funktion kan utökas senare för att uppdatera issues vid avbokning
    console.log(`📋 Registrering ${registrationId} avbokad: ${reason}`);
  } catch (error) {
    console.error("❌ Fel vid uppdatering av Jira-issue:", error.message);
    throw error;
  }
}

module.exports = {
  createJiraIssueFromRegistration,
  updateJiraIssueForCancellation,
};

export interface VendorDef {
  name: string;
  category: string;
  domain: string;
  /** Matched against the normalized (uppercased, punctuation-stripped) card descriptor. */
  match: RegExp;
}

// Categories where owning 2+ tools is usually redundant spend.
export const OVERLAP_CATEGORIES = new Set([
  "Project Management",
  "Video Conferencing",
  "Team Chat",
  "Docs & Wiki",
  "Design",
  "CRM",
  "File Storage",
  "E-signature",
  "Password Management",
  "Customer Support",
]);

export const VENDORS: VendorDef[] = [
  { name: "Zoom", category: "Video Conferencing", domain: "zoom.us", match: /\bZOOM\b/ },
  { name: "Google Meet", category: "Video Conferencing", domain: "meet.google.com", match: /GOOGLE\s*MEET/ },
  { name: "Loom", category: "Video Conferencing", domain: "loom.com", match: /\bLOOM\b/ },
  { name: "Webex", category: "Video Conferencing", domain: "webex.com", match: /WEBEX/ },
  { name: "Slack", category: "Team Chat", domain: "slack.com", match: /\bSLACK\b/ },
  { name: "Microsoft Teams", category: "Team Chat", domain: "microsoft.com", match: /MSFT\s*TEAMS|MICROSOFT\s*TEAMS/ },
  { name: "Figma", category: "Design", domain: "figma.com", match: /\bFIGMA\b/ },
  { name: "Canva", category: "Design", domain: "canva.com", match: /\bCANVA\b/ },
  { name: "Adobe Creative Cloud", category: "Design", domain: "adobe.com", match: /\bADOBE\b/ },
  { name: "Sketch", category: "Design", domain: "sketch.com", match: /\bSKETCH\b/ },
  { name: "Notion", category: "Docs & Wiki", domain: "notion.so", match: /\bNOTION\b/ },
  { name: "Confluence", category: "Docs & Wiki", domain: "atlassian.com", match: /CONFLUENCE/ },
  { name: "Coda", category: "Docs & Wiki", domain: "coda.io", match: /\bCODA\b/ },
  { name: "Asana", category: "Project Management", domain: "asana.com", match: /\bASANA\b/ },
  { name: "Monday.com", category: "Project Management", domain: "monday.com", match: /MONDAY\s*COM|\bMONDAY\b/ },
  { name: "ClickUp", category: "Project Management", domain: "clickup.com", match: /CLICKUP/ },
  { name: "Trello", category: "Project Management", domain: "trello.com", match: /TRELLO/ },
  { name: "Linear", category: "Project Management", domain: "linear.app", match: /\bLINEAR\b/ },
  { name: "Jira", category: "Project Management", domain: "atlassian.com", match: /\bJIRA\b|ATLASSIAN/ },
  { name: "HubSpot", category: "CRM", domain: "hubspot.com", match: /HUBSPOT/ },
  { name: "Salesforce", category: "CRM", domain: "salesforce.com", match: /SALESFORCE|\bSFDC\b/ },
  { name: "Pipedrive", category: "CRM", domain: "pipedrive.com", match: /PIPEDRIVE/ },
  { name: "AWS", category: "Cloud Infrastructure", domain: "aws.amazon.com", match: /\bAWS\b|AMAZON\s*WEB\s*SERVICES/ },
  { name: "Google Cloud", category: "Cloud Infrastructure", domain: "cloud.google.com", match: /GOOGLE\s*CLOUD|\bGCP\b/ },
  { name: "Vercel", category: "Cloud Infrastructure", domain: "vercel.com", match: /VERCEL/ },
  { name: "Heroku", category: "Cloud Infrastructure", domain: "heroku.com", match: /HEROKU/ },
  { name: "GitHub", category: "Developer Tools", domain: "github.com", match: /GITHUB/ },
  { name: "Datadog", category: "Developer Tools", domain: "datadoghq.com", match: /DATADOG/ },
  { name: "Sentry", category: "Developer Tools", domain: "sentry.io", match: /\bSENTRY\b/ },
  { name: "Google Workspace", category: "Productivity Suite", domain: "workspace.google.com", match: /GSUITE|G\s*SUITE|GOOGLE\s*WORKSPACE|GOOGLE\s*\*?\s*GSUITE/ },
  { name: "Microsoft 365", category: "Productivity Suite", domain: "microsoft.com", match: /MICROSOFT\s*365|OFFICE\s*365|MSFT\s*365/ },
  { name: "Dropbox", category: "File Storage", domain: "dropbox.com", match: /DROPBOX/ },
  { name: "Box", category: "File Storage", domain: "box.com", match: /\bBOX\s*COM\b|\bBOX\s*INC\b/ },
  { name: "DocuSign", category: "E-signature", domain: "docusign.com", match: /DOCUSIGN/ },
  { name: "PandaDoc", category: "E-signature", domain: "pandadoc.com", match: /PANDADOC/ },
  { name: "1Password", category: "Password Management", domain: "1password.com", match: /1PASSWORD/ },
  { name: "LastPass", category: "Password Management", domain: "lastpass.com", match: /LASTPASS/ },
  { name: "Zendesk", category: "Customer Support", domain: "zendesk.com", match: /ZENDESK/ },
  { name: "Intercom", category: "Customer Support", domain: "intercom.com", match: /INTERCOM/ },
  { name: "Mailchimp", category: "Marketing", domain: "mailchimp.com", match: /MAILCHIMP|INTUIT\s*MAILCHIMP/ },
  { name: "Calendly", category: "Scheduling", domain: "calendly.com", match: /CALENDLY/ },
  { name: "Grammarly", category: "Writing", domain: "grammarly.com", match: /GRAMMARLY/ },
  { name: "ChatGPT", category: "AI Assistants", domain: "openai.com", match: /OPENAI|CHATGPT/ },
  { name: "Claude", category: "AI Assistants", domain: "anthropic.com", match: /ANTHROPIC|CLAUDE\s*AI/ },
  { name: "Miro", category: "Whiteboard", domain: "miro.com", match: /\bMIRO\b/ },
  { name: "Gusto", category: "HR & Payroll", domain: "gusto.com", match: /GUSTO/ },
  { name: "Rippling", category: "HR & Payroll", domain: "rippling.com", match: /RIPPLING/ },
  { name: "QuickBooks", category: "Finance", domain: "quickbooks.intuit.com", match: /QUICKBOOKS|QBO/ },
];

// Descriptor hints that an unknown merchant is still software.
export const SAAS_HINTS = /\b(SAAS|SUBSCR\w*|SOFTWARE|CLOUD|APP|\.?IO|\.?COM|HQ|LABS|PRO|PLAN|SEATS?|LICENSE)\b/;

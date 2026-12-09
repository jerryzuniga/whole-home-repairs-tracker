// The Google Sheet the app reads. It must be shared as
// "Anyone with the link can view" (it is). Change only if the tracker moves.
export const SHEET_ID = "1A9fjDomlGKXJQcgGqt162FBYupwfcWcRBinry_PPLjA";

export const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`;

// Tab names in the Sheet. The daily update keeps these names fixed.
export const TABS = {
  updates: "Updates",
  questions: "Open Questions",
  dates: "Key Dates",
  baseline: "Baseline",
  watch: "Watch List",
  readiness: "Readiness",
  status: "Status",
};

// Tabs the page can do without: if one can't be read, its section is left
// empty instead of the whole page falling back to a saved copy.
export const OPTIONAL_TABS = ["readiness", "status"];

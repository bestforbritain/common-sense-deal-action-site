/**
 * Shared letter parts, copied word for word from inputs/letters.md
 * ("Draft · 26 November 2026 · Joshua Edwicker"). Draft awaiting sign-off.
 * Edit the wording here; no code changes are needed.
 *
 * Tokens: {mpAddressAs} {constituency} {sectorNoun} {senderName} {role} {businessName} {businessAddress}
 */

export const openings = {
  mp: ["Dear {mpAddressAs},", "I am writing to you as {role} of {businessName}, a {sectorNoun} business in {constituency}, to ask you to support the UK rejoining the European Union."],
  minister: ["Dear Minister,", "I am writing as {role} of {businessName}, a {sectorNoun} business in {constituency}, to urge the government to set the UK on a path back to EU membership."],
};

export const asks = {
  mp: ["Independent modelling by Frontier Economics for Best for Britain found that EU membership could boost the UK economy by at least £92bn and add £43bn a year in exports. For businesses like mine, it would mean fewer forms, lower costs and easier access to our biggest market.", "Please will you support the UK rejoining the EU, and press the government to signal that we intend to rejoin? I would be grateful to know what you will do."],
  minister: ["Independent modelling by Frontier Economics for Best for Britain found that EU membership could boost the UK economy by at least £92bn and add £43bn a year in exports. That is far more than any trade deal the UK has signed since leaving the EU.", "I urge the government to signal that the UK intends to rejoin the European Union. I would welcome a reply setting out what the government will do."],
};

/**
 * Added after the sector paragraph for businesses in Northern Ireland, where the Windsor
 * Framework already gives goods access to the EU single market. Some sector paragraphs
 * describe GB-to-EU trade, so this sets out what NI still lacks.
 * Joshua's steer (30 November 2026): recognise that the Windsor Framework doesn't go far
 * enough. Wording approved by Joshua, 30 November 2026.
 */
export const northernIrelandParagraph =
  "Here in Northern Ireland, the Windsor Framework lets us sell goods into the EU single market, but it does not go far enough. Goods coming from Great Britain still face checks and paperwork, services are not covered at all, and we follow many EU rules with little say over them. Only EU membership for the whole UK would remove these barriers for businesses like mine.";

export const signOff: string[] = ["Yours sincerely,", "{senderName}", "{role}, {businessName}", "{businessAddress}"];

export const personalParagraphPrompt = {
  // Feedback, 11 December 2026: make clear the story goes into the letter.
  label: "Add your story to the letter (optional)",
  hint: "We’ll add this to your letter as its own paragraph. Write it as you’d say it to your MP, for example: ‘Since 2021 we’ve lost two customers in France because of customs paperwork.’",
};

export const emailSubject = {
  default: "A {constituency} business asking you to back EU membership",
  alternative: "{businessName} on EU membership",
};

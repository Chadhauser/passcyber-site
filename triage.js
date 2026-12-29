/* PassCyber questionnaire triage. Runs in the visitor's browser; sends nothing.
   Also loads under Node for tests (tests/triage.test.js). */
(function (root) {
  'use strict';

  // Checked in this order: the first group with a match wins.
  var GROUPS = [
    { id: 'evidence', label: 'Needs outside evidence',
      note: 'A certificate, report or policy document from a third party.',
      re: /\biso\s?27001\b|\biso\b|penetration|pen[\s-]?test|\bsoc\s?2\b|insurance|insured|indemnity|cyber essentials plus|ce\+|external audit|independent(ly)? (audit|test)/i },
    { id: 'ce', label: 'Covered by Cyber Essentials',
      note: 'Answered straight from your Cyber Essentials answers.',
      re: /firewall|router|boundary|patch|update|malware|anti-?virus|virus|multi-?factor|two-?factor|2fa|\bmfa\b|two-?step|password|admin(istrator)?\b|privileged|access (rights|control|management)|user accounts?|leavers?|cyber essentials|unsupported|end of life|secure configuration|default (accounts?|passwords?)|auto-?run|screen ?lock/i },
    { id: 'policy', label: 'Needs a written policy or record',
      note: 'We draft it with you from how you already work.',
      re: /polic(y|ies)|incident|breach|back-?ups?|business continuity|disaster recovery|recovery plan|training|awareness|phishing|risk (assessment|register)|asset (register|inventory)|inventory|supplier|third[\s-]party|sub-?contractor|data protection|gdpr|retention|encrypt|logging|logs?\b|monitor|vulnerabilit|remote work|home work|mobile device|byod|physical security|clear desk|dpo|data processing/i }
  ];
  var OTHER = { id: 'ask', label: 'We will ask you', note: 'About your business rather than your IT.' };

  // Split pasted text into questions: one per line, numbering stripped, blanks and very short fragments dropped.
  function split(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map(function (l) { return l.replace(/^\s*(?:q(?:uestion)?\s*)?[\d.()\]a-z]{0,6}[.)\]:-]\s+/i, '').trim(); })
      .filter(function (l) { return l.length >= 8; });
  }

  function classify(q) {
    for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].re.test(q)) return GROUPS[i];
    return OTHER;
  }

  function triage(text) {
    var qs = split(text);
    var counts = { evidence: 0, ce: 0, policy: 0, ask: 0 };
    var items = qs.map(function (q) { var g = classify(q); counts[g.id]++; return { q: q, group: g.id, label: g.label }; });
    return { total: qs.length, counts: counts, items: items,
      summary: qs.length ? (qs.length + ' questions: ' + counts.ce + ' covered by Cyber Essentials, ' + counts.policy + ' need a policy or record, ' + counts.evidence + ' need outside evidence, ' + counts.ask + ' about the business') : '' };
  }

  var api = { triage: triage, split: split, classify: classify, GROUPS: GROUPS, OTHER: OTHER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PCTriage = api;
})(this);

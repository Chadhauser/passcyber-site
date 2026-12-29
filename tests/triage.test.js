// Run: node tests/triage.test.js  — invented questionnaire, no real customer.
const assert = require('assert');
const T = require('../triage.js');
let pass = 0;
const t = (n, f) => { f(); pass++; console.log('PASS', n); };

const sample = `1. Do you have a firewall protecting your network?
2) Is multi-factor authentication enforced for email?
Q3. Are security patches applied within 14 days?
4. Do you hold ISO 27001 certification?
5. Please provide your most recent penetration test report.
6. Do you have an information security policy?
7. How often are backups taken and tested?
8. Do staff receive security awareness training?
9. How many employees do you have?
10. Do you hold cyber insurance?
11. Is anti-virus installed on all devices?

12. Describe your incident response process.`;

const r = T.triage(sample);
t('1 splits 12 questions, numbering stripped, blank line ignored', () => {
  assert.strictEqual(r.total, 12);
  assert.strictEqual(r.items[0].q, 'Do you have a firewall protecting your network?');
  assert.strictEqual(r.items[2].q, 'Are security patches applied within 14 days?');
});
t('2 four covered by Cyber Essentials (firewall, MFA, patches, anti-virus)', () => assert.strictEqual(r.counts.ce, 4));
t('3 three need outside evidence (ISO, pen test, insurance)', () => assert.strictEqual(r.counts.evidence, 3));
t('4 four need a policy or record (policy, backups, training, incident)', () => assert.strictEqual(r.counts.policy, 4));
t('5 one about the business (employees)', () => assert.strictEqual(r.counts.ask, 1));
t('6 counts add up to the total', () => assert.strictEqual(r.counts.ce + r.counts.evidence + r.counts.policy + r.counts.ask, r.total));
t('7 "Cyber Essentials Plus" is outside evidence, not plain CE', () => assert.strictEqual(T.classify('Do you hold Cyber Essentials Plus?').id, 'evidence'));
t('8 summary line reads correctly', () => assert.strictEqual(r.summary, '12 questions: 4 covered by Cyber Essentials, 4 need a policy or record, 3 need outside evidence, 1 about the business'));
t('9 empty paste gives zero and no summary', () => { const e = T.triage('   \n  '); assert.strictEqual(e.total, 0); assert.strictEqual(e.summary, ''); });
console.log(`\n${pass} passed`);

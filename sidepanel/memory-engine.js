/**
 * BDRIS Memory Engine
 * Stores operator-approved workflow rules and privacy-safe issue patterns locally.
 * Applicant records and document content are never accepted by this module.
 */
class BDRISMemoryEngine {
  static STORAGE_KEY = 'bdrisMemoryV1';
  static MAX_ISSUES = 10;
  static VERSION = 2;

  static DEFAULT_RULES = [
    {
      id: 'person-nid-target',
      title: 'Applicant NID field mapping',
      instruction: "When an applicant's own NID is extracted, map it only to the BDRIS 'Person to be Registered' NID field in registration step 2. Never put it in contact/applicant or parent NID fields.",
      scope: 'new',
      status: 'verified',
      source: 'user-confirmed'
    },
    {
      id: 'dedupe-village-name',
      title: 'Do not duplicate village / para names',
      instruction: 'Normalize exact repeated village or para names so only one occurrence remains. Do not remove different words or similar-but-not-identical place names.',
      scope: 'all',
      status: 'verified',
      source: 'user-confirmed'
    },
    {
      id: 'parent-nationality-bangladesh',
      title: 'Parent nationality',
      instruction: 'Set father and mother nationality to Bangladesh when the visible BDRIS dropdown has one unambiguous Bangladesh option.',
      scope: 'new',
      status: 'verified',
      source: 'user-confirmed'
    },
    {
      id: 'birth-order-second-child',
      title: 'Birth order default',
      instruction: 'For new birth registration, select the second-child (২য়) option from the BDRIS birth-order dropdown. This is an explicit operator preference and overrides extracted birth-order guesses.',
      scope: 'new',
      status: 'verified',
      source: 'user-confirmed'
    },
    {
      id: 'human-checkpoints',
      title: 'Keep official checkpoints under operator control',
      instruction: 'Never bypass CAPTCHA or SMS OTP. Never perform final submission. Keep the operator in control of official declarations and final review.',
      scope: 'all',
      status: 'verified',
      source: 'user-confirmed'
    },
    {
      id: 'review-before-fill',
      title: 'Review extracted data',
      instruction: 'Treat document extraction as candidate data. Preserve a human review step and never invent missing official values.',
      scope: 'all',
      status: 'verified',
      source: 'user-confirmed'
    }
  ];

  static FEEDBACK_RULES = {
    'Person NID not autofilled in Person to Register section': 'person-nid-target',
    'NID filled into wrong BDRIS section': 'person-nid-target',
    'Village or para name duplicated': 'dedupe-village-name',
    'Parent nationality not set to Bangladesh': 'parent-nationality-bangladesh'
  };

  constructor(storage) {
    this.storage = storage || globalThis.chrome?.storage?.local;
    this.state = null;
  }

  sanitizeCategory(value) {
    return String(value || '')
      .replace(/(?:[0-9০-৯](?:[\s-]*[0-9০-৯]){6,})/g, '[REDACTED]')
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED]')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100);
  }

  async read() {
    if (!this.storage?.get) return {};
    return new Promise((resolve) => {
      this.storage.get(BDRISMemoryEngine.STORAGE_KEY, (result) => {
        resolve(result?.[BDRISMemoryEngine.STORAGE_KEY] || {});
      });
    });
  }

  async write(state) {
    if (!this.storage?.set) return;
    return new Promise((resolve) => {
      this.storage.set({ [BDRISMemoryEngine.STORAGE_KEY]: state }, resolve);
    });
  }

  async load() {
    if (!this.state) {
      const stored = await this.read();
      const existingRules = Array.isArray(stored.rules)
        ? stored.rules.map((rule) => ({ ...rule }))
        : [];
      // One-time migration adds newly introduced defaults without resurrecting
      // rules the operator intentionally removed in a current-version profile.
      if (Number(stored.version || 0) < BDRISMemoryEngine.VERSION) {
        for (const rule of BDRISMemoryEngine.DEFAULT_RULES) {
          if (!existingRules.some((item) => item.id === rule.id)) existingRules.push({ ...rule });
        }
      }
      this.state = {
        version: BDRISMemoryEngine.VERSION,
        rules: Array.isArray(stored.rules) ? existingRules : BDRISMemoryEngine.DEFAULT_RULES.map((rule) => ({ ...rule })),
        issues: Array.isArray(stored.issues) ? stored.issues.slice(-BDRISMemoryEngine.MAX_ISSUES) : []
      };
      if (!Array.isArray(stored.rules) || Number(stored.version || 0) < BDRISMemoryEngine.VERSION) {
        await this.write(this.state);
      }
    }
    return this.snapshot();
  }

  snapshot() {
    return {
      version: BDRISMemoryEngine.VERSION,
      rules: this.state.rules.map((rule) => ({ ...rule })),
      issues: this.state.issues.map((issue) => ({ ...issue }))
    };
  }

  async recordIssue(category) {
    await this.load();
    const safeCategory = this.sanitizeCategory(category);
    if (!safeCategory) return null;
    this.state.issues.push({ category: safeCategory, at: new Date().toISOString() });
    this.state.issues = this.state.issues.slice(-BDRISMemoryEngine.MAX_ISSUES);
    await this.write(this.state);
    return { category: safeCategory };
  }

  async rememberFeedback(categories) {
    await this.load();
    const remembered = [];
    for (const category of Array.isArray(categories) ? categories : []) {
      const ruleId = BDRISMemoryEngine.FEEDBACK_RULES[category];
      if (ruleId) {
        const rule = BDRISMemoryEngine.DEFAULT_RULES.find((item) => item.id === ruleId);
        if (rule && !this.state.rules.some((item) => item.id === ruleId)) {
          this.state.rules.push({ ...rule });
        }
        remembered.push(ruleId);
      } else {
        await this.recordIssue(category);
      }
    }
    await this.write(this.state);
    return { remembered: [...new Set(remembered)], state: this.snapshot() };
  }

  async remove(id) {
    await this.load();
    this.state.rules = this.state.rules.filter((rule) => rule.id !== id);
    await this.write(this.state);
    return this.snapshot();
  }

  buildPromptContext(mode = 'new') {
    if (!this.state) return '';
    const rules = this.state.rules.filter((rule) =>
      rule.status === 'verified' && (rule.scope === 'all' || rule.scope === mode)
    );
    const issues = this.state.issues.slice(-5);
    if (!rules.length && !issues.length) return '';

    const lines = [
      'OPERATOR MEMORY (local, operator-approved; apply only when relevant):',
      ...rules.map((rule) => '- ' + rule.instruction)
    ];
    if (issues.length) {
      lines.push(
        'Observed issue patterns are warnings only, NOT verified rules. Do not invent values or make assumptions from them:',
        ...issues.map((issue) => '- ' + issue.category)
      );
    }
    lines.push('These memories must never override visible source documents or the operator review.');
    return lines.join('\n');
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = BDRISMemoryEngine;

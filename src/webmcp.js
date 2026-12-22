// WebMCP tools for browser agents. The API has shipped under a few names
// (window.toolManager, document.modelContext, navigator.modelContext), so the
// tools are registered with whichever one exposes registerTool().

const FALLBACK_ORIGIN = 'https://joshuanwachinemere.dev';

export const ASK_TOOL_NAME = 'ask_portfolio';
export const OPEN_TOOL_NAME = 'open_portfolio_page';

const PAGES = [
  { path: '/', label: 'Homepage' },
  { path: '/#work', label: 'Selected work' },
  { path: '/#contributions', label: 'Open-source contributions' },
  { path: '/writing/', label: 'Writing' },
  { path: '/#writing', label: 'Writing section on the homepage' },
  { path: '/about/', label: 'About Joshua' },
  { path: '/#background', label: 'Background section on the homepage' },
  { path: '/#contact', label: 'Contact' },
  { path: '/evaluation/', label: 'Local Review Intelligence evaluation report' },
  { path: '/writing/counting-people-not-just-fitting-models/', label: 'Essay: Counting People, Not Just Fitting Models' },
  { path: '/writing/a-search-the-mathematics-behind-intelligent-pathfinding/', label: 'Essay: A* Search, the mathematics behind intelligent pathfinding' },
  { path: '/writing/from-expert-systems-to-agentic-ai/', label: 'Essay: From Expert Systems to Agentic AI' },
  { path: '/writing/how-neural-networks-learned-to-change-the-world/', label: 'Essay: How neural networks learned to change the world' },
  { path: '/privacy', label: 'Privacy' },
  { path: '/Joshua_Nwachinemere_CV.pdf', label: 'CV (PDF)' },
];

const PAGE_PATHS = new Set(PAGES.map(({ path }) => path));
const PATH_LIST = PAGES.map(({ path, label }) => `${path} (${label})`).join(', ');

const QUESTION_SCHEMA = {
  type: 'object',
  properties: {
    question: {
      type: 'string',
      minLength: 1,
      maxLength: 500,
      description: 'Question about Joshua Nwachinemere’s work, projects, background, writing or availability.',
    },
  },
  required: ['question'],
  additionalProperties: false,
};

const ANSWER_SCHEMA = {
  type: 'object',
  required: ['outcome', 'answer'],
  properties: {
    outcome: { type: 'string' },
    answer: { type: 'string' },
    citations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          href: { type: 'string' },
        },
        required: ['id', 'title', 'href'],
      },
    },
    evidenceIds: { type: 'array', items: { type: 'string' } },
    suggestedQuestions: { type: 'array', items: { type: 'string' } },
    mode: { type: 'string' },
  },
};

const OPEN_SCHEMA = {
  type: 'object',
  properties: {
    path: {
      type: 'string',
      enum: [...PAGE_PATHS],
      description: `Portfolio page or section: ${PATH_LIST}`,
    },
  },
  required: ['path'],
  additionalProperties: false,
};

const OPEN_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    url: { type: 'string' },
  },
  required: ['url'],
};

export function createPortfolioTools({
  fetchImpl = (...args) => fetch(...args),
  navigate = (url) => window.location.assign(url),
  origin = () => FALLBACK_ORIGIN,
} = {}) {
  const askTool = {
    name: ASK_TOOL_NAME,
    description:
      'Answer a question about Joshua Nwachinemere using the portfolio’s reviewed evidence. Returns an answer with citations, or an explicit abstention when the portfolio does not cover the question. Questions are limited to 500 characters.',
    inputSchema: QUESTION_SCHEMA,
    outputSchema: ANSWER_SCHEMA,
    annotations: { readOnlyHint: true },
    naturalLanguageProperties: {
      title: 'Ask about Joshua',
      description:
        'Answer a question about Joshua Nwachinemere using the portfolio’s reviewed evidence. Returns an answer with citations, or an explicit abstention when the portfolio does not cover the question. Questions are limited to 500 characters.',
      inputSchema: QUESTION_SCHEMA,
      outputSchema: ANSWER_SCHEMA,
      annotations: { readOnlyHint: true },
    },
    async execute(input, options = {}) {
      const question = typeof input?.question === 'string' ? input.question.trim() : '';
      if (!question) throw new TypeError('question must be a non-empty string');
      if (question.length > 500) throw new RangeError('question must be 500 characters or fewer');
      const response = await fetchImpl('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ question }),
        signal: options.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message = data && typeof data.error === 'string'
          ? data.error
          : `The portfolio assistant returned HTTP ${response.status}.`;
        throw new Error(message);
      }
      if (!data || typeof data !== 'object') {
        throw new Error('The portfolio assistant returned an unreadable response.');
      }
      return data;
    },
  };

  const openTool = {
    name: OPEN_TOOL_NAME,
    description:
      'Navigate the browser to a page or section of Joshua Nwachinemere’s portfolio. Use ask_portfolio for questions; use this when the user wants to open a page.',
    inputSchema: OPEN_SCHEMA,
    outputSchema: OPEN_OUTPUT_SCHEMA,
    naturalLanguageProperties: {
      title: 'Open a portfolio page',
      description:
        'Navigate the browser to a page or section of Joshua Nwachinemere’s portfolio. Use ask_portfolio for questions; use this when the user wants to open a page.',
      inputSchema: OPEN_SCHEMA,
      outputSchema: OPEN_OUTPUT_SCHEMA,
    },
    async execute(input) {
      const path = typeof input?.path === 'string' ? input.path : '';
      if (!PAGE_PATHS.has(path)) throw new RangeError(`Unknown portfolio page: ${path}`);
      const url = new URL(path, origin()).href;
      navigate(url);
      return { url };
    },
  };

  return [askTool, openTool];
}

export function findToolManager(scope = globalThis) {
  const candidates = [
    scope?.document?.modelContext,
    scope?.navigator?.modelContext,
    scope?.toolManager,
  ];
  return candidates.find((candidate) => candidate && typeof candidate.registerTool === 'function') ?? null;
}

export function registerPortfolioTools(manager, { signal, ...dependencies } = {}) {
  const controller = signal ? null : new AbortController();
  const registrationSignal = signal ?? controller.signal;
  const tools = createPortfolioTools(dependencies);
  const registrations = tools.map((tool) => {
    try {
      return Promise.resolve(manager.registerTool(tool, { signal: registrationSignal })).catch(() => {});
    } catch {
      return Promise.resolve();
    }
  });
  return { controller, signal: registrationSignal, tools, registrations };
}

export function initWebMCP(scope = globalThis) {
  if (!scope?.document) return null;
  const manager = findToolManager(scope);
  if (!manager) return null;

  const registration = registerPortfolioTools(manager, {
    origin: () => scope.location?.origin || FALLBACK_ORIGIN,
    fetchImpl: (...args) => scope.fetch(...args),
    navigate: (url) => scope.location.assign(url),
  });

  // The tools are only useful while this document is alive. Aborting the
  // signal unregisters them when the page is hidden or unloaded.
  scope.addEventListener?.('pagehide', () => registration.controller?.abort(), { once: true });
  return registration;
}

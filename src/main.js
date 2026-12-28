import './styles.css';
import './pipeline.js';
import './hero-words.js';
import './reveal.js';
import { answerQuestion, normaliseAssistantResult } from './assistant/core.js';
import { initWebMCP } from './webmcp.js';

initWebMCP();

document.documentElement.dataset.enhanced = 'true';

const header = document.querySelector('[data-header]');
const menuButton = header?.querySelector('.menu-button');
const nav = header?.querySelector('#primary-nav');
const desktop = window.matchMedia('(min-width: 901px)');

function syncHeader() {
  header?.classList.toggle('is-scrolled', window.scrollY > 8);
}
if (header) {
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });
}

function setMenu(open, { restoreFocus = false } = {}) {
  if (!header || !menuButton || !nav) return;
  header.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  const accessibleLabel = menuButton.querySelector('.sr-only');
  if (accessibleLabel) accessibleLabel.textContent = open ? 'Close navigation' : 'Open navigation';
  if (open) window.requestAnimationFrame(() => nav.querySelector('a')?.focus());
  else if (restoreFocus) menuButton.focus();
}

menuButton?.addEventListener('click', () => {
  setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
});

nav?.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});

desktop.addEventListener('change', () => setMenu(false));

// Close the mobile menu when a header action or the page outside it is used.
document.addEventListener('pointerdown', (event) => {
  if (!header?.classList.contains('is-open')) return;
  if (!event.target.closest('[data-header]')) {
    setMenu(false);
    return;
  }
  if (event.target.closest('.brand, .header-actions a')) setMenu(false);
});

// Mark the section currently in view so the navigation reports where you are.
const navLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
const navSections = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

if (navSections.length && typeof IntersectionObserver === 'function') {
  const setCurrentSection = (id) => {
    for (const link of navLinks) {
      if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting);
    if (!visible.length) {
      for (const link of navLinks) link.removeAttribute('aria-current');
      return;
    }
    visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    setCurrentSection(visible[0].target.id);
  }, { rootMargin: '-45% 0px -50% 0px', threshold: [0, 0.25, 0.5] });
  for (const section of navSections) observer.observe(section);
}

const assistant = document.querySelector('[data-assistant]');
const assistantLauncher = assistant?.querySelector('.assistant-launcher');
const assistantPanel = assistant?.querySelector('.assistant-panel');
const assistantClose = assistant?.querySelector('.assistant-close');
const assistantForm = document.querySelector('#assistant-form');
const assistantInput = document.querySelector('#assistant-question');
const assistantConversation = document.querySelector('#assistant-conversation');
const assistantSubmit = assistantForm?.querySelector('button[type="submit"]');

// Keep the floating launcher off the hero buttons and the pipeline's own controls when
// they share the bottom of the viewport: the hero actions on short phones, and the
// pipeline's play/pause button and evaluation link on short desktop windows. Hidden
// launchers must not leave a dead hit area over the control beneath them.
const heroActions = document.querySelector('.hero-actions');
const pipeToggle = document.querySelector('[data-pipe-toggle]');
const pipeEvalLink = document.querySelector('.pipe-eval a');

// Returns the control the launcher is sitting on, so it can be hidden and can take
// focus back when the panel closes, or null when nothing underneath it is a control.
function launcherOverlapTarget() {
  if (!assistantLauncher) return null;
  const launcher = assistantLauncher.getBoundingClientRect();
  const overlaps = (node, margin = 0) => {
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0
      && rect.left - margin < launcher.right && rect.right + margin > launcher.left
      && rect.top - margin < launcher.bottom && rect.bottom + margin > launcher.top;
  };
  const heroControl = [...(heroActions?.querySelectorAll('a, button') ?? [])].find((control) => overlaps(control));
  if (heroControl) return heroControl;
  // The play/pause button carries a 7px invisible hit halo (.pipe-toggle::after).
  if (pipeToggle && overlaps(pipeToggle, 7)) return pipeToggle;
  if (pipeEvalLink && overlaps(pipeEvalLink)) return pipeEvalLink;
  return null;
}

function syncAssistantLauncher() {
  if (!assistant) return;
  // The hide class also stays on while the panel is open: the panel keeps its own
  // pointer events, and the launcher must not reappear on top of the control it was
  // covering if the window is resized or scrolled while the panel is showing.
  const overlapTarget = launcherOverlapTarget();
  // If the launcher is about to disappear while it holds focus, hand focus to the
  // control underneath instead of letting it fall back to <body>.
  if (overlapTarget && document.activeElement === assistantLauncher) overlapTarget.focus();
  assistant.classList.toggle('assistant-widget--over-actions', Boolean(overlapTarget));
}

let launcherSyncFrame = 0;
function queueLauncherSync() {
  if (launcherSyncFrame) return;
  launcherSyncFrame = window.requestAnimationFrame(() => {
    launcherSyncFrame = 0;
    syncAssistantLauncher();
  });
}

if (assistant && assistantLauncher && heroActions) {
  syncAssistantLauncher();
  window.addEventListener('scroll', queueLauncherSync, { passive: true });
  window.addEventListener('resize', queueLauncherSync);
  window.addEventListener('load', queueLauncherSync, { once: true });
  document.fonts?.ready?.then(queueLauncherSync);
  if (typeof ResizeObserver === 'function') {
    const heroObserver = new ResizeObserver(queueLauncherSync);
    heroObserver.observe(heroActions.closest('.hero') ?? heroActions);
    heroObserver.observe(heroActions);
  }
}

// On touch screens, focusing the question box opens the keyboard over the panel
// before anyone has chosen to type, so focus goes to the panel's heading instead.
const touchScreen = window.matchMedia('(hover: none) and (pointer: coarse)');
const assistantTitle = document.querySelector('#assistant-title');

// The robot that hosts the guide. Its mood is one attribute on the widget, and the
// stylesheet does the rest: idle, reading (someone is typing), thinking, happy, sorry.
const guideRobot = assistantLauncher?.querySelector('.guide');
if (guideRobot) document.querySelector('[data-guide-seat]')?.append(guideRobot.cloneNode(true));
let moodTimer = 0;
function setMood(mood, lastsFor = 0) {
  if (!assistant) return;
  window.clearTimeout(moodTimer);
  assistant.dataset.mood = mood;
  if (lastsFor) moodTimer = window.setTimeout(() => setMood('idle'), lastsFor);
}
setMood('idle');
assistantInput?.addEventListener('input', () => {
  if (assistantForm?.dataset.busy === 'true') return;
  if (!assistantInput.value) { setMood('idle'); return; }
  // Its eyes follow the words along the line, then start the next one.
  assistant.style.setProperty('--reading', String((assistantInput.value.length % 32) / 32));
  setMood('reading', 2500);
});

function setAssistantOpen(open, { restoreFocus = false } = {}) {
  if (!assistantLauncher || !assistantPanel) return;
  assistantLauncher.setAttribute('aria-expanded', String(open));
  assistantPanel.hidden = !open;
  if (open) {
    if (assistantForm?.dataset.busy !== 'true') setMood('happy', 1800);
    window.requestAnimationFrame(() => {
      if (touchScreen.matches && assistantTitle) assistantTitle.focus({ preventScroll: true });
      else assistantInput?.focus();
    });
  } else if (restoreFocus) {
    const target = launcherOverlapTarget();
    if (target) target.focus();
    else assistantLauncher.focus();
  }
  syncAssistantLauncher();
}

assistantLauncher?.addEventListener('click', () => {
  // Closing from the launcher still restores focus, because the launcher may hide
  // immediately afterwards if it is sitting on a hero control.
  setAssistantOpen(assistantLauncher.getAttribute('aria-expanded') !== 'true', { restoreFocus: true });
});
assistantClose?.addEventListener('click', () => setAssistantOpen(false, { restoreFocus: true }));

// The panel is non-modal; a click elsewhere should dismiss it without trapping focus.
document.addEventListener('pointerdown', (event) => {
  if (assistantLauncher?.getAttribute('aria-expanded') !== 'true') return;
  if (!event.target.closest('[data-assistant]')) setAssistantOpen(false);
});

function createMessage(className, speaker, text) {
  const message = document.createElement('article');
  message.className = `assistant-message ${className}`;
  const label = document.createElement('p');
  label.className = 'assistant-speaker';
  label.textContent = speaker;
  const copy = document.createElement('div');
  copy.className = 'assistant-copy';
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  copy.append(paragraph);
  message.append(label, copy);
  return message;
}

function addSuggestions(message, questions) {
  if (!questions?.length) return;
  const suggestions = document.createElement('div');
  suggestions.className = 'assistant-suggestions';
  suggestions.setAttribute('role', 'group');
  suggestions.setAttribute('aria-label', 'Follow-up questions');
  for (const question of questions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.question = question;
    button.textContent = question;
    suggestions.append(button);
  }
  message.append(suggestions);
}

function addCitations(message, citations) {
  if (!citations?.length) return;
  const sources = document.createElement('div');
  sources.className = 'assistant-citations';
  const label = document.createElement('span');
  label.textContent = 'Sources';
  sources.append(label);
  for (const [index, citation] of citations.entries()) {
    const link = document.createElement('a');
    link.href = citation.href;
    link.textContent = `${index + 1}. ${citation.title}`;
    sources.append(link);
  }
  message.append(sources);
}

async function requestAnswer(question) {
  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (!isLocal) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6_000);
    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question }),
        signal: controller.signal,
      });
      if (response.ok) {
        const payload = normaliseAssistantResult(await response.json());
        if (payload) return payload;
      }
    } catch {
      // The local evidence path keeps the portfolio useful if the Pages Function is unavailable.
    } finally {
      window.clearTimeout(timeout);
    }
  }
  return answerQuestion(question);
}

function setAssistantBusy(busy) {
  if (assistantForm) {
    assistantForm.dataset.busy = String(busy);
    assistantForm.setAttribute('aria-busy', String(busy));
  }
  if (assistantSubmit) {
    assistantSubmit.disabled = busy;
    assistantSubmit.textContent = busy ? 'Checking…' : 'Send';
  }
}

function appendMessage(message) {
  if (!assistantConversation) return;
  assistantConversation.append(message);
  const logRect = assistantConversation.getBoundingClientRect();
  const messageRect = message.getBoundingClientRect();
  if (messageRect.height > logRect.height - 24) {
    assistantConversation.scrollTop += messageRect.top - logRect.top - 8;
  } else {
    assistantConversation.scrollTop = assistantConversation.scrollHeight;
  }
}

async function askAssistant(question, { fromInput = false } = {}) {
  const value = question.trim();
  if (!value || assistantForm?.dataset.busy === 'true') return;
  // A question typed into the box moves out of it as soon as it is sent, so the next
  // draft is never joined onto it or wiped by an answer to a suggested question.
  const submittedText = fromInput && assistantInput ? assistantInput.value : '';
  if (fromInput && assistantInput) assistantInput.value = '';
  appendMessage(createMessage('assistant-message--question', 'You', value));
  setAssistantBusy(true);
  setMood('thinking');
  const thinking = createMessage('assistant-message--thinking', 'Portfolio assistant', 'Looking through Joshua’s work');
  appendMessage(thinking);

  try {
    const response = await requestAnswer(value);
    thinking.remove();
    if (!response?.answer) throw new Error('Empty assistant response');
    const answerMessage = createMessage('assistant-message--answer', 'Portfolio assistant', response.answer);
    addCitations(answerMessage, response.citations);
    addSuggestions(answerMessage, response.suggestedQuestions?.slice(0, 2));
    appendMessage(answerMessage);
    setMood('happy', 2600);
  } catch {
    thinking.remove();
    setMood('sorry', 5000);
    // Give the unsent question back so "Try again" means pressing Enter or Send.
    if (fromInput && assistantInput && !assistantInput.value) assistantInput.value = submittedText;
    const failure = createMessage(
      'assistant-message--error',
      'Portfolio assistant',
      'That answer did not come back. Try again, or email Joshua directly.',
    );
    addSuggestions(failure, ['Who is Joshua?', 'Which project best demonstrates RAG and evaluation?']);
    appendMessage(failure);
  } finally {
    setAssistantBusy(false);
    // Keep typing flowing on a keyboard; on touch screens close the keyboard so the answer is visible.
    if (touchScreen.matches) assistantInput?.blur();
    else assistantInput?.focus();
  }
}

assistantForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  askAssistant(assistantInput.value, { fromInput: true });
});

assistantInput?.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.shiftKey) return;
  // Enter that commits an IME composition (Chinese, Japanese, Korean, …) is not a send.
  if (event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  assistantForm.requestSubmit();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const menuOpen = menuButton?.getAttribute('aria-expanded') === 'true';
  const assistantOpen = assistantLauncher?.getAttribute('aria-expanded') === 'true';
  if (!menuOpen && !assistantOpen) return;
  event.preventDefault();
  if (menuOpen) setMenu(false, { restoreFocus: true });
  if (assistantOpen) setAssistantOpen(false, { restoreFocus: true });
});

assistant?.addEventListener('click', (event) => {
  const citation = event.target.closest('.assistant-citations a');
  if (citation) setAssistantOpen(false, { restoreFocus: true });
  const suggestion = event.target.closest('[data-question]');
  if (!suggestion) return;
  askAssistant(suggestion.dataset.question);
});

// A mailto click is silent when the machine has no default mail handler: the
// browser hands off and nothing happens. If the page is still in front of the
// visitor a moment later, show the address with a copy button instead.
const emailLink = document.querySelector('.closing-actions a[href^="mailto:"]');
const emailFallback = document.querySelector('[data-email-fallback]');
const emailCopy = emailFallback?.querySelector('.email-copy');
let emailCopyReset = 0;

emailLink?.addEventListener('click', () => {
  window.setTimeout(() => {
    if (document.visibilityState !== 'visible' || !emailFallback) return;
    emailFallback.hidden = false;
    // The reveal can land below the fold when the button sat near the bottom of the
    // screen; bring it just into view (a no-op when it is already visible).
    emailFallback.scrollIntoView({ block: 'nearest' });
  }, 1200);
});

emailCopy?.addEventListener('click', async (event) => {
  if (!emailLink) return;
  const button = event.currentTarget;
  const address = emailLink.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
  window.clearTimeout(emailCopyReset);
  try {
    await navigator.clipboard.writeText(address);
    button.textContent = 'Copied';
  } catch {
    // No clipboard permission: put the address on screen, selected, so it can
    // still be copied by hand.
    window.clearTimeout(emailCopyReset);
    const span = document.createElement('span');
    span.className = 'email-address';
    span.textContent = address;
    button.replaceWith(span);
    const range = document.createRange();
    range.selectNodeContents(span);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return;
  }
  // Clear again after the write: an earlier click's write may have resolved late.
  window.clearTimeout(emailCopyReset);
  emailCopyReset = window.setTimeout(() => { button.textContent = 'Copy email address'; }, 2000);
});

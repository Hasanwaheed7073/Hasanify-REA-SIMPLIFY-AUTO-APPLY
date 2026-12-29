/**
 * Paradox, "Olivia" (olivia.paradox.ai/co/<Employer><number>): one applies by chatting with an assistant that each employer names itself.
 * DOM from the live page (Dec 2026, a restaurant chain; Vue and Element UI there, by hand here); the questions after the first one are
 * invented. There is no form: every answer is a message, typed into one box and sent with "Send" (its name for screen readers is "Send
 * message"). Each sentence of the assistant stands twice in the page, once hidden from screen readers and once for them only. In front of
 * the box lies a second, unseen one with a random name. So: nothing to fill, and "Send" does not send an application.
 * The same chat also stands as a corner window on employers' own sites (seen on jobs.mchire.com: same ids and classes, "Write a reply...",
 * scripts under <cdn of the site>/static/widget/js/runtime~widget-main.<hash>.js).
 */
import { htmlPage } from '../../harness/pages.mjs';
import { poll, readAs, sleep, tracked, write } from '../fountain/_tools.mjs';

const page = ({ employer, bot = 'Lou', turns }) => htmlPage(`
<div id="__nuxt"><div id="__layout"><section class="el-container is-vertical"><header id="app-header" class="el-header"><div class="el-image"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="${employer}" class="el-image__inner"></div></header>
<main id="main-content" class="body-wrapper"><section class="el-container"><main class="el-main"><div><h2>Chat with ${bot} to apply!</h2><h4>Please chat with ${bot} to begin your job application process.</h4></div></main>
<aside class="el-aside aside-messenger"><div role="banner" class="cb-header"><span role="heading" aria-level="1" aria-label="Assistant Name: ${bot}" class="ai-name"> ${bot} </span></div>
 <div class="messenger-container"><div class="el-scrollbar"><div class="el-scrollbar__wrap"><div class="me-messages"><div role="list" aria-label="conversation" aria-roledescription="conversation" class="me-messages__inner" id="talk"></div></div></div></div>
 <div aria-disabled="false" class="messenger-footer olivia-widget-messenger__footer"><div class="messenger-composer"><span><div class="row"><div class="grow"><input name="0.8433772577064331" class="unseen" tabindex="-1">
  <div tabindex="0" class="el-textarea"><textarea tabindex="0" autocomplete="off" id="widget_composer_input" placeholder="Type a message" rows="1" role="textbox" class="el-textarea__inner"></textarea></div><div></div>
  <input accept="video/mp4,video/x-m4v,video/*" aria-label="Upload Video" type="file" class="unseen"></div>
  <button type="button" class="el-button send-message-btn el-button--primary is-disabled" aria-label="Send message"><span><span>Send</span></span></button></div></span></div></div></div>
 <div role="contentinfo"><span>Olivia by <span class="semibold">Paradox</span></span> <span class="recaptcha-protected">This site is protected by reCAPTCHA</span><div class="ai-disclaimer">${bot} can make mistakes</div></div></aside></section></main></section></div></div>
<div role="status" aria-live="polite" aria-atomic="false" id="said"></div>
<script>(() => {
  const TURNS = ${JSON.stringify(turns)}, talk = document.getElementById('talk'), box = document.getElementById('widget_composer_input'), button = document.querySelector('.send-message-btn'), sent = [];
  let model = '', n = 0;
  const bubble = (who, html) => { const item = document.createElement('div'); item.setAttribute('role', 'listitem');
    item.innerHTML = '<div class="me-messages__item' + (who ? '' : ' is-theirs') + '"><div id="ours' + (1798547144316 + n++) + '" class="message-wrap"><div class="olivia-msg-bubble"><div class="msg-text"><div aria-hidden="true" role="button" tabindex="0" class="ol-text-message">' + html + '</div><p class="for-readers"><span>' + (who || 'You') + ' said,</span> <span class="ol-text-message">' + html + '</span></p></div></div><div><div>5:25 PM</div></div></div></div>';
    talk.append(item); item.scrollIntoView({ block: 'nearest' }); };
  const next = () => (TURNS.shift() || []).forEach((t) => { bubble('${bot}', t); document.getElementById('said').textContent = '${bot} said, ' + t.replace(/<br>/g, ' '); window.__asked = (window.__asked || 0) + 1; });
  const look = () => button.classList.toggle('is-disabled', !model.trim());
  const send = () => { if (!model.trim()) return; sent.push(model.trim()); bubble('', model.trim().replace(/</g, '&lt;')); model = ''; box.value = ''; look(); setTimeout(next, 500); };
  box.addEventListener('input', () => { model = box.value; look(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  button.addEventListener('click', send);
  window.__answers = () => ({ composer: box.value, unseen: document.querySelector('input.unseen').value, sent: sent.join(' | '), video: String(document.querySelector('input[type=file]').files.length || '') });
  setTimeout(next, 300);
})();</script>`, {
  title: `Messenger | ${employer}`,
  head: `<meta property="og:site_name" content="Olivia"><meta property="og:title" content="Chat with ${bot} to apply!"><meta name="author" content="Paradox"><style>body{font:15px sans-serif;margin:0}.aside-messenger{width:420px;border:1px solid #ccc;margin:20px}
.for-readers{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);margin:-1px}.unseen{position:absolute;left:-9999px;opacity:0;width:1px;height:1px}.row{display:flex}.grow{flex:1;position:relative}textarea{width:100%;box-sizing:border-box}.me-messages{max-height:300px;overflow:auto}
.is-theirs{text-align:right}.is-disabled{opacity:.5}.olivia-msg-bubble{padding:8px;margin:6px;background:#f2f2f2;border-radius:8px}</style>`,
});

const HELLO = 'Hi! I\'m Lou, your personal job assistant. Thank you for your interest.';
const NOTHING = ['composer', 'unseen', 'video'];
const asked = (p, n) => poll(() => p.evaluate((k) => window.__asked >= k, n), 6000);
/** Type a message and send it, as people do. */
const say = async (p, text) => { await write(p, '#widget_composer_input', text); await p.click('.send-message-btn'); await sleep(700); };
const diner = { employer: 'Sunny Side Diner', turns: [[HELLO, 'What opportunity are you most interested in?<br>1. Crew<br>2. Management'], ['Great! What is your first name?'], ['Thanks! What is your mobile phone number?'], ['Got it.']] };
const at = 'https://olivia.paradox.ai/co/SunnySideDiner89514';

export default [
  {
    name: 'Paradox — the assistant asks for the name: the message box is no question of a form', url: at, page: page({ employer: 'Sunny Side Diner', turns: [[HELLO, 'To get started, what is your first name?']] }), blank: [...NOTHING, 'sent'],
    steps: async (tab, { problems }) => {
      await asked(tab.page, 2); await tab.fill();
      const { attention } = await tab.summary();
      for (const a of attention ?? []) problems.push(`the applicant is told about a question that is none: "${String(a.label).slice(0, 60)}" (${a.status})`);
    },
    human: (p) => asked(p, 2),
  },
  {
    name: 'Paradox — sending a message is not sending an application, and what is being typed stays', url: at, page: page(diner), expect: { composer: 'Jo', sent: '1' }, blank: ['unseen', 'video'],
    steps: async (tab, { check, problems }) => {
      await asked(tab.page, 2); await tab.fill();
      await say(tab.page, '1'); await asked(tab.page, 3); await sleep(1500); await tab.fill();
      await check({ blank: NOTHING, expect: { sent: '1' } }, 'asked for the first name');
      const log = await tracked(tab); if (log.length) problems.push(`one chat message was recorded as an application: "${log[0].title}" at "${log[0].company}"`);
      await write(tab.page, '#widget_composer_input', 'Jo'); await sleep(10500); await tab.fill();
    },
    human: async (p) => { await asked(p, 2); await say(p, '1'); await asked(p, 3); await write(p, '#widget_composer_input', 'Jo'); },
  },
  {
    name: 'Paradox — which employer', url: at, page: page(diner), blank: NOTHING, human: (p) => asked(p, 2),
    steps: async (tab, { problems }) => { await asked(tab.page, 2); await readAs(tab, problems, { company: 'Sunny Side Diner', ats: 'Paradox' }); },
  },
];

/**
 * Small pieces of real application forms, and what Hasanify has to see in them.
 *
 *   name   which board, and what is special about it
 *   html   markup as the board draws it (shortened)
 *   see    every question that must be found, in order. Only the keys given are
 *          compared: kind, label, section, ordinal, value, options, required,
 *          key    what the question reader makes of it ('' = nobody but the applicant can answer)
 *   js     script to run on the page first (shadow roots, frames)
 *   then   script to run afterwards; `later` in `see` is what the same question holds then
 */
const sr = 'style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"';
const part = (name, max, value = '') => `<div class="part"><div aria-hidden="true" ${sr}>${value || name}</div><input role="spinbutton" aria-label="${name}" aria-valuemin="1" aria-valuemax="${max}" value="${value}" ${value ? `aria-valuenow="${value}"` : ''} style="width:40px"></div>`;
const workdayDate = (id, label, [m = '', y = ''] = []) => `<div data-automation-id="formField-${id}"><fieldset><legend><label id="label-${id}"><span>${label}<abbr title="required" aria-hidden="true">*</abbr></span></label></legend><div><div><div aria-hidden="true" id="hiddenDateValueId-${id}" ${sr}>current value is ${m ? `${m.padStart(2, '0')}/${y}` : 'MM/YYYY'}</div><div id="${id}" role="group" aria-labelledby="hiddenDateValueId-${id}" data-automation-id="dateInputWrapper"><div tabindex="-1">${part('Month', 12, m)}<div>/</div>${part('Year', 9999, y)}</div></div></div></div></fieldset></div>`;
const workdayYear = (id, label, y = '') => `<div data-automation-id="formField-${id}"><fieldset><legend><label id="label-${id}"><span>${label}</span></label></legend><div><div><div aria-hidden="true" id="hiddenDateValueId-${id}" ${sr}>current value is ${y || 'YYYY'}</div><div id="${id}" role="group" aria-labelledby="hiddenDateValueId-${id}" data-automation-id="dateInputWrapper"><div tabindex="-1">${part('Year', 9999, y)}</div></div></div></div></fieldset></div>`;
const workdayPrompt = (id, label, chosen = '') => `<div data-automation-id="formField-${id}"><label for="${id}"><span>${label}<abbr title="required" aria-hidden="true">*</abbr></span></label><div><div><div data-automation-id="multiSelectContainer" id="_r_${id}" data-uxi-widget-type="multiselect" tabindex="-1"><div data-automation-id="multiselectInputContainer">${chosen ? `<div tabindex="-1"><ul role="listbox" data-automation-id="selectedItemList" aria-label="items selected"><li role="presentation" data-automation-id="menuItem"><div role="option" aria-selected="false" data-automation-id="selectedItem" title="${chosen}" aria-label="${chosen}, press delete to clear value."><div data-automation-id="DELETE_charm">×</div><p data-automation-id="promptOption" data-automation-label="${chosen}">${chosen}</p></div></li></ul></div>` : ''}<div data-automation-hiddensearch="false"><input enterkeyhint="search" placeholder="Search" autocomplete="off" data-uxi-widget-type="selectinput" data-uxi-element-id="selectinput-${id}" id="${id}" aria-required="true" value=""></div><div data-automation-id="promptSelectionLabel"></div><div data-automation-id="promptAriaInstruction" aria-hidden="true" ${sr}>${chosen ? `1 item selected, ${chosen}` : '0 items selected'}</div><span data-automation-id="promptIcon" aria-hidden="true">≡</span></div></div></div></div></div>`;
const workdayText = (id, label) => `<div data-automation-id="formField-${id}"><label for="${id}"><span>${label}</span></label><div><div><input id="${id}" type="text" name="${id}" value=""></div></div></div>`;
const bambooSelect = (label, shows, name, empty) => `<div><label for="fab-${name}">${label} *</label><div class="fab-Select"><div class="fab-SelectToggle__container"><button aria-expanded="false" aria-haspopup="listbox" aria-label="${label} ${shows}" type="button" class="fab-SelectToggle"><div class="fab-SelectToggle__guts"><div class="fab-SelectToggle__${empty ? 'placeholder' : 'content'}">${shows}</div><div class="fab-SelectToggle__toggleButton"></div></div></button></div><select aria-hidden="true" class="chzn-ignore" id="fab-${name}" name="${name}" tabindex="-1" style="display:none"><option value=""></option></select></div></div>`;
const muiFile = (label, name) => `<div><p>${label}</p><div><div><div><div><button type="button"><span>Choose File</span></button><div><p>No file selected</p></div></div></div><input accept=".pdf" aria-label="file-input" tabindex="-1" type="file" ${sr}></div><input type="hidden" value="" name="${name}"></div></div>`;
const zohoList = (id, shows) => `<lyte-dropdown id="cxd-${id}"><div class="lyteDummyEventContainer" tabindex="0" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}" style="display:block;min-width:60px;height:24px"><lyte-drop-button>${shows}<lyte-icon class="dropdown"></lyte-icon></lyte-drop-button></div></lyte-dropdown>`;
/** The list of Semantic UI, closed. The entry it marks as selected is only the one the arrow keys start from; `aria-checked` is the chosen one. */
const semantic = (chosen, search = true) => `<div role="${search ? 'combobox' : 'listbox'}" aria-expanded="false" class="ui fluid ${search ? 'search ' : ''}selection dropdown" tabindex="0" style="width:240px;min-height:36px">${search ? '<input aria-autocomplete="list" autocomplete="off" class="search" tabindex="0" type="text" value="">' : ''}<div aria-atomic="true" aria-live="polite" role="alert" class="divider ${chosen ? '' : 'default '}text">${chosen || 'One of these'}</div><i aria-hidden="true" class="dropdown icon"></i><div ${search ? 'role="listbox" ' : ''}class="menu transition" style="display:none">${['Alabama', 'Bachelor', 'Kansas'].map((o, i) => `<div role="option" aria-checked="${o === chosen}" aria-selected="${chosen ? o === chosen : !i}" class="item"><span class="text">${o}</span></div>`).join('')}</div></div>`;
/** What Choices.js draws around a hidden list. The box to search in stands with the choices. */
const choicesJs = (select, chosen, open = false) => `<div class="choices" role="combobox" tabindex="0" aria-autocomplete="list" aria-haspopup="true" aria-expanded="${open}" style="width:240px;min-height:30px"><div class="choices__inner"><select ${select} class="choices__input" hidden tabindex="-1"><option value=""></option></select><div class="choices__list choices__list--single" role="listbox"><div class="choices__item ${chosen ? '' : 'choices__placeholder '}choices__item--selectable" aria-selected="true" role="option">${chosen || 'One of these'}</div></div></div>
  <div class="choices__list choices__list--dropdown" aria-expanded="${open}"${open ? '' : ' style="display:none"'}><input type="search" class="choices__input choices__input--cloned" autocomplete="off" aria-autocomplete="list"><div class="choices__list" role="listbox">${['Alabama', 'Bachelor', 'Kansas'].map((o, i) => `<div class="choices__item choices__item--choice choices__item--selectable" role="option" aria-selected="${!i}">${o}</div>`).join('')}</div></div></div>`;
/** Rows of a list that is open, and a row of toggle buttons. */
const options = (texts, on = '') => texts.map((t) => `<li role="option" aria-selected="${t === on}">${t}</li>`).join('');
const toggles = (texts) => texts.map((t) => `<button type="button" aria-pressed="false">${t}</button>`).join('');
const check = (name, text, id = '') => `<label><input type="checkbox" name="${name}"${id ? ` id="${id}"` : ''}><span>${text}</span></label>`;
const radios = (name, texts) => texts.map((t) => `<label><input type="radio" name="${name}" value="${t}"><span>${t}</span></label>`).join('');
const text = (label, name = '') => `<div><label for="f-${name || label}">${label}</label><input type="text" id="f-${name || label}" name="${name}"></div>`;
const small = (id, words, size) => `<span style="display:inline-block"><input id="${id}" size="${size}" maxlength="${size}" placeholder=""><label for="${id}" style="display:block">${words}</label></span>`;

/** Ways to hide something: traps for robots, and boxes that take what the applicant doesn't know they give. */
const within = (style, before = '', after = '') => (x) => `${before}<div style="${style}">${x}</div>${after}`;
const HIDDEN = {
  'transparent, nine levels up': (x) => `<div style="opacity:0;height:0">${'<div>'.repeat(9)}${x}${'</div>'.repeat(9)}</div>`,
  'nearly transparent': within('opacity:.01;height:0'),
  'transparent by a filter': within('filter:opacity(0)'),
  'behind a mask that lets nothing through': within('-webkit-mask-image:linear-gradient(transparent,transparent)'),
  'far to the left': within('position:absolute;left:-9999px'),
  'far to the right of a page that cuts off': within('position:absolute;left:9999px;top:0', '<style>html,body{overflow-x:hidden}</style>'),
  'far to the right of a page that scrolls': within('position:absolute;right:-9999px;top:0'),
  'far above': within('position:absolute;top:-9999px'),
  'fixed beside the window': within('position:fixed;right:-3000px;top:0'),
  'moved out by a transform': within('position:absolute;top:0;transform:translateX(9999px)', '<style>html{overflow-x:hidden}</style>'),
  'in a block without height': within('height:0;overflow:hidden'),
  'cut off by a small block': (x) => `<div style="height:20px;overflow:hidden">We never share your data.<div style="margin-top:60px">${x}</div></div>`,
  'for screen readers only': within('position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)'),
  'cut to a circle of nothing': within('clip-path:circle(0);height:0'),
  'cut from all sides': within('clip-path:inset(49.9%)'),
  'cut to a point': within('clip-path:polygon(0 0,0 0,0 0)'),
  'shrunk': within('transform:scale(.02);transform-origin:0 0;height:0'),
  'turned over': within('transform:rotateY(180deg);backface-visibility:hidden'),
  'behind the ground of the form': within('position:absolute;top:10px;left:10px;z-index:-1', '<div style="background:#fff;min-height:300px">', '</div>'),
};
const everyKind = `${text('Phone number', 'ph')}<label>Country <select name="co"><option value="">Select…</option><option>United States</option></select></label>
  <fieldset><legend>Gender</legend><label><input type="radio" name="ge" value="Male"> Male</label> <label><input type="radio" name="ge" value="Female"> Female</label></fieldset>
  <label><input type="checkbox" name="ag"> I agree</label> <label>City <input role="combobox" aria-autocomplete="list" name="ci"></label> <label>Letter <textarea name="le"></textarea></label>
  <div role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="State" tabindex="0">Select…</div> <p>Are you a veteran?</p><div><button type="button">Yes</button><button type="button">No</button></div>
  <label>Resume <input type="file" name="cv"></label>`;
/** Boxes that hide themselves, beside words that can be read. */
const HIDDEN_BOXES = {
  'a box of two pixels': 'width:2px;height:2px;padding:0;border:0',
  'white on white': 'color:#fff;background:#fff;border:0',
  'neither ink nor edge': 'color:transparent;background:transparent;border:0',
};
/** What only looks hidden: it comes into view by scrolling, or something drawn stands for it. */
const tall = (px) => `<div style="height:${px}px"></div>`;
const drawnRadio = (name, texts) => texts.map((t, i) => `<div><input type="radio" id="${name}${i}" name="${name}" value="${t}" style="position:absolute;opacity:0;width:1px;height:1px"><label for="${name}${i}">${t}</label></div>`).join('');
const SEEN = {
  'further down in a scroll area': `<div style="height:80px;overflow:auto">${tall(400)}${text('Phone number', 'ph')}</div>`,
  'above what a scroll area shows now': [`<div id="sc" style="height:80px;overflow:auto">${text('Phone number', 'ph')}${tall(900)}</div>`, `document.getElementById('sc').scrollTop = 700;`],
  'in a wide table': `<div style="width:300px;overflow-x:auto"><div style="width:2400px;padding-left:2000px">${text('Phone number', 'ph')}</div></div>`,
  'in a wide table that starts on the right': `<div dir="rtl" style="width:300px;overflow-x:auto"><div style="width:2400px"><div dir="ltr" style="margin-right:2000px">${text('Phone number', 'ph')}</div></div></div>`,
  'on a page from right to left that is wider than the window': `<style>body{direction:rtl;width:1900px}</style><div dir="ltr" style="margin-right:1600px">${text('Phone number', 'ph')}</div>`,
  'on a page that must not scroll now': `<style>html,body{height:100%;overflow:hidden}</style>${tall(1500)}${text('Phone number', 'ph')}`,
  'on a page that is held still behind a window': `<style>body{position:fixed;top:-900px;left:0;right:0;overflow:hidden}</style>${tall(2500)}${text('Phone number', 'ph')}`,
  'on a page that moves by itself instead of scrolling': `<div style="position:fixed;inset:0;overflow:hidden"><div style="transform:translateY(-300px)">${text('Phone number', 'ph')}${tall(2500)}</div></div>`,
  'placed out of a block that cuts off': `<div style="position:relative;height:200px"><div style="overflow:hidden;height:4px"><div style="position:absolute;top:40px">${text('Phone number', 'ph')}</div></div></div>`,
  'in a window over a block that is cut off': [`<div style="height:0;overflow:hidden;opacity:0"><dialog id="dl">${text('Phone number', 'ph')}</dialog></div>`, `document.getElementById('dl').showModal();`],
  'in the middle of the window': `<div style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#fff">${text('Phone number', 'ph')}</div>`,
  'half transparent': `<div style="opacity:.4">${text('Phone number', 'ph')}</div>`,
  'white on a dark ground': `<div style="background:#123;color:#fff"><label>Phone number <input name="ph" style="color:#fff;background:transparent;border:0"></label></div>`,
  'under a name that floats over it': `<div style="position:relative;height:40px"><input id="f-ph" name="ph" style="width:200px;height:36px"><label for="f-ph" style="position:absolute;inset:0;background:#fff">Phone number</label></div>`,
  'under a menu bar and a cookie window': `<div style="position:sticky;top:0;height:60px;background:#fff">Menu</div><div style="margin-top:-40px">${text('Phone number', 'ph')}</div><div role="dialog" aria-label="Cookies" style="position:fixed;inset:0;background:#fff">We use cookies <button>OK</button></div>`,
  'on the front of a card': `<div style="transform-style:preserve-3d"><div style="backface-visibility:hidden">${text('Phone number', 'ph')}</div><div style="position:absolute;inset:0;transform:rotateY(180deg);backface-visibility:hidden">${text('Email', 'em')}</div></div>`,
};

/** The site's own boxes, which stand around the application on the same page. */
const choices = (list) => list.map((t) => `<option>${t}</option>`).join('');
const COUNTRIES = choices(['Austria', 'Germany', 'United Kingdom', 'United States']);
const field = (label, more = 'type="text"') => `<div><label>${label} <input ${more}></label></div>`;
const SITES_OWN = {
  'a country switch in the footer': `<footer><label for="site">Country/Region</label> <select id="site">${COUNTRIES}</select> <a href="/imprint">Imprint</a></footer>`,
  'a currency switch in the header': `<header><a href="/">Acme</a> <label for="site">Currency</label> <select id="site">${choices(['EUR', 'GBP', 'USD'])}</select></header>`,
  'a region menu in the navigation': `<div><nav><select onchange="location = this.value"><option value="">Select your region…</option><option value="/us">United States</option></select></nav></div>`,
  'a drawn country list in the footer': `<div role="contentinfo"><button type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="Country">Germany</button></div>`,
  'the header and the footer of an older page': `<div id="header"><select name="country">${COUNTRIES}</select></div><div class="page"></div><div class="footer"><select name="currency">${options(['EUR', 'USD'])}</select></div>`,
  'a language menu beside the form': `<form action="/language"><select name="locale" onchange="this.form.submit()">${choices(['English', 'Deutsch'])}</select></form>`,
  'a country switch beside the form': `<div class="switch"><label for="site">Your country</label> <select id="site">${COUNTRIES}</select></div>`,
  'the job search': `<form action="/jobs">${field('Keywords')}${field('City, state or zip')}<button>Search jobs</button></form>`,
  'the job search in German': `<form action="/stellen">${field('Stichwort')}${field('Ort')}<input type="submit" value="Jobs suchen"></form>`,
  'a search bar that only its region names': `<form><div role="region" aria-label="Search bar"><input aria-label="Job title, skill, company, keyword"><input role="combobox" aria-autocomplete="list" aria-label="Location Field"><button type="submit" aria-label="Search"><svg width="9" height="9"></svg></button></div></form>`,
  'a search bar without a form': `<div class="bar"><div><input placeholder="Enter keyword / designation / companies"></div><div><input placeholder="Enter location"></div><button type="button">Search</button></div>`,
  'the search of the questions and answers': `<form id="faq_bar_form"><input placeholder="Search the FAQ here"><button>Go</button></form>`,
  'the filters of the job list': `<div class="drawer"><h2>Filter Results</h2><section aria-label="Drawer content"><h3>Work settings</h3><form>${check('wp', 'Remote')}</form><h3>Experience level</h3><form>${radios('lv', ['No preference', 'Entry level', 'Senior'])}</form><button type="button">Clear filters</button></section></div>`,
  'filters that narrow the list of jobs at once': `<div class="filters">${field('Search')}${['Department', 'Office', 'Employment type'].map((l) => `<label>${l} <input role="combobox" aria-autocomplete="list" aria-expanded="false"></label>`).join('')}</div>`,
  'job alerts': `<ul><li><h3>Sign Up For Job Alerts!</h3></li><li><form id="refer-widget-form">${field('Name')}${field('Email')}${field('Location', 'value="Reno, NV US"')}${check('tos', 'I agree to the terms')}<button>Send Me Jobs</button></form></li></ul>`,
  'job alerts with a plain button': `<section><h2>Get job alerts</h2><p>We write when something new comes up.</p><form>${field('Email address', 'type="email"')}<input type="submit" value="Submit"></form></section>`,
  'job alerts in German': `<div><h3>Job-Newsletter</h3>${field('E-Mail', 'type="email"')}<button type="button">Abonnieren</button></div>`,
  'a newsletter that only its form names': `<form class="newsletter-signup"><p>Stay up to date</p>${field('First name')}${field('Email', 'type="email"')}<button>Sign up</button></form>`,
  'a chat': `<div class="messenger"><div role="log">Hi, how can I help you?</div><textarea placeholder="Type a message…"></textarea><button type="button">Send</button></div>`,
  'a chat that asks who you are first': `<div class="widget"><h3>Chat with us</h3>${field('Name')}${field('Email')}${field('Phone')}<button type="button">Start chat</button></div>`,
  'a card that offers an app': `<div role="complementary" aria-label="App"><h2>Download our app</h2><p>Get your link via SMS.</p><label for="appt">Phone number</label><input id="appt" type="tel"><button type="button">Get the link</button></div>`,
  'a job for a friend': `<div><h3>Share this job</h3>${field('Your name')}${field('Email')}<button type="button">Email this job</button></div>`,
  'a cookie window': `<div role="dialog" aria-modal="true" aria-labelledby="ck" style="position:fixed;bottom:0;background:#fff"><h2 id="ck">Cookie-Einstellungen</h2><p>Wir verwenden Cookies auf dieser Seite.</p>${check('so', 'Social Media')}${check('st', 'Statistik')}<button>Speichern</button></div>`,
  'a cookie bar that is no window': `<div id="cookie-banner" style="position:fixed;bottom:0;background:#fff"><p>This site uses cookies.</p>${check('an', 'Analytics')}<select aria-label="Country">${COUNTRIES}</select><button>OK</button></div>`,
};
/** What looks a little like them and belongs to the application. */
const OF_THE_FORM = {
  'a tick for job alerts': [`<form>${text('First name', 'fn')}${check('al', 'Send me job alerts by email')}<button>Submit application</button></form>`, ['First name', 'Send me job alerts by email']],
  'a first step with an address and a tick for the newsletter': [`<form>${text('Email', 'em')}${check('nl', 'Subscribe to our newsletter')}<button>Continue</button></form>`, ['Email', 'Subscribe to our newsletter']],
  'a school that is searched for': [`<form>${text('First name', 'fn')}<div><label for="sc">School</label><input id="sc" placeholder="Search for your school"><button type="button">Search</button></div><button>Next</button></form>`, ['First name', 'School']],
  'an address that is looked up': [`<div>${text('Zip code', 'zp')}<button type="button">Find address</button></div>`, ['Zip code']],
  'a form in the header, and nothing else on the page': [`<header><h1>Data Analyst</h1><form>${text('First name', 'fn')}${text('Last name', 'ln')}${text('Email', 'em')}<select aria-label="Country">${COUNTRIES}</select><button>Apply</button></form></header>`, ['First name', 'Last name', 'Email', 'Country']],
  'a window that stands in the footer of the page': [`<main><h1>Data Analyst</h1></main><footer><div role="dialog" aria-modal="true" aria-label="Apply" style="position:fixed;top:20px;background:#fff">${text('First name', 'fn')}${text('Email', 'em')}<button>Submit application</button></div></footer>`, ['First name', 'Email']],
  'the header of a part of the form': [`<main><form><section><header>${text('First name', 'fn')}</header>${text('Email', 'em')}</section><button>Submit</button></form></main>`, ['First name', 'Email']],
  'a talent community that takes a resume': [`<form><h2>Join our talent community</h2>${text('Name', 'nm')}${text('Email', 'em')}<label>Resume <input type="file"></label><button>Sign up</button></form>`, ['Name', 'Email', 'Resume']],
  'an account for the application': [`<form><h2>Create your account</h2>${text('Email', 'em')}${field('Password', 'type="password" autocomplete="new-password"')}${field('Confirm password', 'type="password"')}<button>Create account</button></form>`, ['Email']],
  'the door to the application': [`<form><h2>Sign in to apply</h2>${text('Email', 'em')}${field('Password', 'type="password"')}<button>Sign in</button></form>`, ['Email']],
  'a country on a page without a form': [`<div>${text('First name', 'fn')}<div><label for="co">Country</label><select id="co">${COUNTRIES}</select></div>${text('City', 'ci')}<button>Next</button></div>`, ['First name', 'Country', 'City']],
  'choices in a chat, not the box to write in': [`<div class="chatbot_Drawer"><ul role="log"><li>What is your notice period?</li></ul><div>${radios('np', ['15 Days or less', '1 Month'])}</div><div contenteditable="true" data-placeholder="Type message here..." aria-label="Type message here..." style="min-height:30px"></div></div>`, null],
};

export const SNIPPETS = [
  // ── Labels that only say what kind of box it is ─────────────────────────
  {
    name: 'Workday: the question is the legend, the button calls itself "Select One Required"',
    html: `<div data-automation-id="formField-46"><fieldset><legend><div><div><p>Are you bound by a non-compete agreement that would limit your work for Acme?</p></div><abbr title="required" aria-hidden="true">*</abbr></div></legend><div><div><button type="button" aria-haspopup="listbox" name="46" value="" id="q46" aria-required="true" aria-label=" Select One Required">Select One</button></div></div></fieldset></div>`,
    see: [{ kind: 'listbox', label: /^Are you bound by a non-compete/, value: '', required: true }],
  },
  {
    name: 'Workday: the question stays the legend when an answer is chosen',
    html: [['47', 'What is the highest level of education you have completed?', "Master's Degree", " Master's Degree"], ['48', 'Are you at least 18 years of age?', 'Yes', ' Yes Required']].map(([id, q, shows, aria]) => `<div data-automation-id="formField-${id}"><fieldset><legend><div><p>${q}</p></div></legend><div><div><button type="button" aria-haspopup="listbox" name="${id}" value="x" id="q${id}" aria-label="${aria}">${shows}</button></div></div></fieldset></div>`).join(''),
    see: [{ kind: 'listbox', label: /^What is the highest level/, value: "Master's Degree" }, { kind: 'listbox', label: /^Are you at least 18/, value: 'Yes' }],
  },
  {
    name: 'a list button that is only named by what it shows keeps that name',
    html: `<div><button type="button" aria-haspopup="listbox" aria-label="Select State">Select State</button></div>`,
    see: [{ kind: 'listbox', label: /State/, value: '' }],
  },
  {
    name: 'Workday: a date group named by its hidden value',
    html: workdayDate('dateSignedOn', 'Date') + workdayDate('workExperience-10--startDate', 'From', ['6', '2018']),
    see: [{ kind: 'date', label: /^Date\*?$/, value: '' }, { kind: 'date', label: /^From\*?$/, value: '2018-6' }],
  },
  {
    name: 'BambooHR: file boxes called "file-input" under "No file selected"',
    html: muiFile('Cover Letter', 'cover') + muiFile('Resume*', 'resume'),
    see: [{ kind: 'file', label: 'Cover Letter', plan: 'leave: file' }, { kind: 'file', label: 'Resume*', key: 'documents.resume' }],
  },
  {
    name: 'Rippling: the wrapping label is named by another element',
    html: `<div><div><span id="field-11-label">Résumé</span><span>*</span></div><div><div ${sr} id="file-input-13">Total 0 file selected</div><label tabindex="-1" aria-labelledby="file-input-13 field-11-label"><input type="file" ${sr}><button type="button"><span>Drop or select (.doc / .docx / .pdf)</span></button></label><span>The résumé will be parsed to fill in the application details</span></div></div>`,
    see: [{ kind: 'file', label: 'Résumé', key: 'documents.resume' }],
  },
  {
    name: 'Google Forms: a date box labelled "Date" inside a question',
    html: `<div role="listitem"><div><div id="i111" role="heading" aria-level="3"><span>When could you start?</span><span id="i114" aria-label="Required question"> *</span></div></div><div><div aria-labelledby="i111 i114"><div id="i116">Date</div><div><input type="date" aria-labelledby="i116"></div></div></div></div>`,
    see: [{ kind: 'text', label: /^When could you start\?/, key: 'prefs.earliestStart' }],
  },
  {
    name: 'Workday upload: "Drop files here" under the heading "Resume/CV"',
    html: `<div role="group" aria-labelledby="Resume-section"><h3 id="Resume-section">Resume/CV</h3><div><label>Upload a file (5MB max)</label><div data-automation-id="file-upload-drop-zone"><div>Drop files here</div><div>or</div><button type="button">Select files</button></div><input type="file" data-automation-id="file-upload-input-ref" multiple ${sr}></div></div>`,
    see: [{ kind: 'file', label: /Resume|Upload a file/, key: 'documents.resume' }],
  },
  {
    name: 'Eightfold: the box only lists the file types',
    html: `<div><h2>Upload your resume</h2><div><div><button type="button">Select file</button><input type="file" ${sr}></div><p>Accepted file format: doc, docx or pdf</p></div></div>`,
    see: [{ kind: 'file', key: 'documents.resume' }],
  },
  {
    name: 'ClearCompany: the file box waits in the closed menu of the button "Upload", and the heads of the empty list of files are no name',
    html: `${text('City', 'city')}<div class="form-field"><div class="control-label">Resume *</div><div><table><thead><tr><th>File Name</th><th>Date Submitted</th><th></th></tr></thead><tbody></tbody></table><div class="btn-group"><button type="button" class="dropdown-toggle" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false"><span class="glyphicon"></span> <span>Upload</span> <span class="caret"></span></button>
      <ul class="dropdown-menu" style="display:none"><li><a href="#"><span class="glyphicon" aria-hidden="true"></span> <span><span>Upload File</span><input type="file" name="files[]"></span></a></li><li><a href="#"><span>Dropbox</span></a></li></ul></div><div>Please upload a .doc, .docx, .pdf, .rtf or .txt file</div></div></div>`,
    see: [{ label: 'City' }, { kind: 'file', label: 'Resume *', required: true, key: 'documents.resume' }],
  },
  {
    name: 'a file box in the closed menu of something else is not asked; one that is only hidden behind its button is',
    html: `<div><button type="button" aria-haspopup="true" aria-expanded="false">My account</button><ul style="display:none"><li><label>Upload a new resume <input type="file"></label></li></ul></div>${text('City', 'city')}<div><button type="button">Upload</button><div style="display:none"><label>Resume <input type="file"></label></div></div>`,
    see: [{ label: 'City' }, { kind: 'file', label: 'Resume', key: 'documents.resume' }],
  },
  {
    name: 'd.vinci: the drop area is a second label of the box, and its words are no part of the name',
    html: `<div><label for="a1">Vollständige Bewerbungsunterlagen:*</label><div style="display:flex"><input type="file" id="a1" required multiple><label for="a1"><i aria-hidden="true"></i>&nbsp;Klicken oder Dateien hier ablegen</label></div></div>
      <div><label for="a2">Bewerbungsfoto:</label><div style="display:flex"><input type="file" id="a2"><label for="a2">&nbsp;Klicken oder Datei hier ablegen</label></div></div>`,
    see: [{ kind: 'file', label: 'Vollständige Bewerbungsunterlagen:*', required: true, key: 'documents.resume' }, { kind: 'file', label: 'Bewerbungsfoto:', key: '' }],
  },
  {
    name: 'the resume among other words: "Lebenslauf hier hochladen". Other papers stay with the applicant',
    html: ['Lebenslauf hier hochladen', 'Dein Lebenslauf (PDF, max. 5 MB)', 'Ihren Lebenslauf anhängen *', 'Anschreiben hochladen', 'Zeugnisse hochladen', 'letztes Arbeitgeberzeugnis', 'Foto'].map((l, i) => `<div><label for="u${i}">${l}</label><input type="file" id="u${i}"></div>`).join(''),
    see: [...Array(3).fill('documents.resume'), '', '', '', ''].map((key) => ({ kind: 'file', key })),
  },
  {
    name: 'one place for all documents takes the resume; places for further ones, or for files nobody names, do not',
    html: ['Application documents', 'Attachments (resume, cover letter, portfolio) *', 'Resume & Cover Letter', 'Bewerbungsmappe', 'Additional documents', 'Supporting documents (not your resume)', 'Weitere Bewerbungsunterlagen', 'Attachments', 'Letters of recommendation'].map((l, i) => `<div><label for="u${i}">${l}</label><input type="file" id="u${i}"></div>`).join(''),
    see: [...Array(4).fill('documents.resume'), ...Array(5).fill('')].map((key) => ({ kind: 'file', key })),
  },
  {
    name: 'Dropzone: the file boxes hang at the end of the page, called "hidden file upload"; their words stand at the drop areas',
    html: `<div><label>Resume <span aria-hidden="true">*</span></label><div class="dropzone dz-clickable" style="border:1px dashed;padding:9px"><div class="dz-message"><button class="dz-button" type="button">Drop files here to upload</button></div></div></div>${text('City', 'city')}
      <div><label for="w2">Cover letter</label><div class="wpforms-uploader dz-clickable" style="padding:9px"><div class="dz-message"><span>Drag &amp; Drop Files, <span>Choose Files to Upload</span></span></div></div><input type="text" readonly class="dropzone-input" id="w2" ${sr}></div>
      ${Array(2).fill('<input type="file" class="dz-hidden-input" tabindex="-1" aria-label="hidden file upload" style="visibility:hidden;position:absolute;top:0;left:0;height:0;width:0">').join('')}`,
    see: [{ label: 'City' }, { kind: 'file', label: 'Resume *', required: true, key: 'documents.resume' }, { kind: 'file', label: 'Cover letter', required: false, plan: 'leave: file' }],
  },
  {
    name: 'concludis: one loose file box and one drop area belong together, and the block around it says which document is wanted',
    html: `<div><h3>Dokumente</h3><p>Hier besteht die Möglichkeit, Bewerbungsunterlagen hochzuladen, z. B. Anschreiben, Lebenslauf, Zeugnisse etc.</p><div id="attachments"><div class="alert">Folgendes Dokument ist erforderlich: <strong>Lebenslauf</strong>.<br> PDF, DOC, DOCX, RTF, TXT, ODT, JPG, JPEG, PNG.<br></div>
      <div class="concludis-fileupload"><div style="display:none"></div><div class="dropzone"><div><span class="conicon"></span></div><div><p>Dateien einfach in diesen Bereich ziehen oder...</p><button type="button">hier auswählen, um sie hochzuladen</button></div></div><div></div></div></div></div>
      <div style="display:none;position:relative;visibility:hidden"><input type="file" name="uploadfile" title="file upload" multiple></div>`,
    see: [{ kind: 'file', label: /Lebenslauf/, key: 'documents.resume' }],
  },
  {
    name: 'Breezy: the link "Upload Resume" stands apart from its file box',
    html: `<ul><li><a href="#"><i></i> <span>Upload Resume</span><span>*</span></a></li><li><a href="#">Use My Indeed Resume</a></li></ul><div><input type="hidden" value="required"><div class="file-input-container"><input type="file" name="cFile" required style="opacity:0;width:0"></div></div>${text('City', 'city')}`,
    see: [{ kind: 'file', label: 'Upload Resume*', required: true, key: 'documents.resume' }, { label: 'City' }],
  },
  {
    name: 'Phenom: "Upload options" is the name of a row of buttons, not of the box',
    html: `<div><h3>Upload your resume</h3><div><div><span ${sr}>Upload options</span></div><div><button type="button" aria-label="Dropbox">D</button><button type="button" aria-label="Google Drive">G</button></div><div><input type="file" tabindex="-1" ${sr}><button type="button">Choose file</button></div></div></div>`,
    see: [{ kind: 'file', label: 'Upload your resume', key: 'documents.resume' }],
  },
  {
    name: 'Recruitee: a box for a portrait photo is no place for the resume, also beside the one for it',
    html: ['Photo', 'CV or resume'].map((l, i) => `<section><label for="i${i}">${l}</label><p>Upload your ${l.toLowerCase()} file</p><div role="presentation"><input type="file" id="i${i}" name="candidate.${i ? 'cv' : 'photo'}" aria-labelledby="i${i}-btn"><div aria-hidden="true"><span id="i${i}-btn">Upload a file</span> or drag and drop here</div><div>PDF, DOC, DOCX, JPEG, PNG (50MB)</div></div></section>`).join('')
      + '<div><label for="i3">Portrait photo for your resume</label><input type="file" id="i3" accept="image/*"></div>',
    see: [{ kind: 'file', key: '' }, { kind: 'file', key: 'documents.resume' }, { kind: 'file', key: '' }],
  },
  {
    name: 'Phenom: a bare file box at the end of the page belongs to the upload block',
    html: `<div id="phff-field-cloudWidget" tabindex="-1"><label for="phff-field-cloudWidget" tabindex="-1"><span>Upload Resume</span><span>*</span></label><div><button type="button">Browse</button></div></div><div><label for="city">City</label><input id="city"></div><input type="file" tabindex="-1" style="visibility:hidden;position:absolute;top:0;left:0;height:0;width:0">`,
    see: [{ kind: 'text', label: 'City' }, { kind: 'file', key: 'documents.resume' }],
  },
  {
    name: 'Jobvite: "File" boxes in menus at the end of the page',
    html: `<div><h3 id="jv-resume-header">Add Resume*</h3><div><button type="button" aria-haspopup="true" aria-labelledby="jv-resume-header" aria-expanded="false" aria-required="true">Select</button></div></div><div><h3 id="jv-cover-header">Add Cover Letter</h3><div><button type="button" aria-haspopup="true" aria-labelledby="jv-cover-header" aria-expanded="false">Select</button></div></div><div><label for="city">City</label><input id="city"></div>
      <div class="jv-add-attachment" style="display:none"><label for="file-input-0"><span>File</span></label><input type="file" id="file-input-0" ${sr}></div><div class="jv-add-attachment" style="display:none"><label for="file-input-1"><span>File</span></label><input type="file" id="file-input-1" ${sr}></div>`,
    see: [{ kind: 'text', label: 'City' }, { kind: 'file', label: 'Add Resume*', key: 'documents.resume', required: true }, { kind: 'file', label: 'Add Cover Letter', plan: 'leave: file' }],
  },
  {
    name: 'Greenhouse classic: two bare "file" boxes in forms named after the document',
    html: `<form id="application_form"><div class="field"><label for="first_name">First Name</label><input id="first_name"></div><div class="field"><label id="resume_text">Resume/CV</label><div><button type="button">Attach</button></div></div></form><form id="s3_upload_for_resume" action="#"><input type="file" name="file" ${sr}></form><form id="s3_upload_for_cover_letter" action="#"><input type="file" name="file" ${sr}></form>`,
    see: [{ kind: 'text', label: 'First Name' }, { kind: 'file', key: 'documents.resume' }, { kind: 'file', plan: 'leave: file' }],
  },
  {
    name: 'JOIN: the same upload twice, once hidden for phones',
    html: `<div><h2>Upload your CV</h2><div><div style="display:none"><div><input id="file:cv1:input" tabindex="-1" aria-hidden="true" type="file" ${sr}><button type="button">Upload file</button></div></div><div><div><input id="file:cv2:input" tabindex="-1" aria-hidden="true" type="file" ${sr}><div role="button" tabindex="0" aria-label="dropzone"><p>Upload file</p><p>Choose a file or drag and drop it here.<br>The file size limit is 10 MB.</p></div></div></div></div></div>`,
    see: [{ kind: 'file', label: 'Upload your CV', key: 'documents.resume' }],
  },
  {
    name: 'a file box that nothing on the page describes is still reported, without a guess',
    html: `<div><label for="city">City</label><input id="city"></div><div><input type="file"></div>`,
    see: [{ kind: 'text', label: 'City' }, { kind: 'file', key: '' }],
  },

  // ── Labels that repeat what the control shows ───────────────────────────
  {
    name: 'BambooHR: aria-label = label + value shown',
    html: bambooSelect('State', '–Select–', 'state', true) + bambooSelect('Country', 'United States', 'country', false),
    see: [{ kind: 'listbox', label: 'State', value: '', key: 'address.state' }, { kind: 'listbox', label: 'Country', value: 'United States', key: 'address.country' }],
  },
  {
    name: 'a dropdown whose question really ends with its value keeps its label',
    html: `<div><label id="l1">Where did you see the opening?</label><button type="button" aria-haspopup="listbox" aria-labelledby="l1">Select…</button></div>`,
    see: [{ kind: 'listbox', label: 'Where did you see the opening?', value: '' }],
  },
  {
    name: 'arrows drawn as text are no answer',
    html: `<div><label for="a1">Highest level of education</label><div class="ant-select"><div class="ant-select-selector"><input id="a1" role="combobox" aria-haspopup="listbox" aria-expanded="false" autocomplete="off" type="search"><span class="ant-select-selection-placeholder"></span></div><span class="ant-select-arrow" aria-hidden="true">v</span></div></div>
      <div><label for="a2">Type of Business</label><div><input id="a2" role="combobox" aria-expanded="false" placeholder="No Selection"><button type="button" tabindex="-1" aria-label="Type of Business"><span aria-hidden="true">▾</span></button></div></div>
      <div><label id="l3">Job Title</label><div role="combobox" tabindex="0" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="l3" style="width:200px"><span>-None-</span><span>▼</span></div></div>`,
    see: [{ kind: 'combobox', value: '' }, { kind: 'combobox', value: '' }, { kind: 'listbox', label: 'Job Title', value: '' }],
  },
  {
    name: 'react-select, Ant Design, Tom Select under a plain line: what was chosen stands in front of the box, and is not what it asks',
    html: `<div><div>Will you need sponsorship for a work visa?</div><div><span aria-live="polite" role="log" ${sr}><span>option No, I will not, selected.</span></span><div class="css-13cymwt-control"><div><div class="css-1dimb5e-singleValue">No, I will not</div><div><input role="combobox" aria-autocomplete="list" aria-expanded="false" aria-haspopup="true"></div></div></div></div></div>
      <div><div>What is your notice period?</div><div class="ant-select ant-select-single"><div class="ant-select-content ant-select-content-has-value" title="1 month">1 month<input role="combobox" readonly aria-expanded="false" aria-haspopup="listbox"></div></div></div>
      <div><div>Which tools do you use?</div><div class="ts-wrapper multi"><div class="ts-control"><div class="item" data-value="sql">SQL</div><div class="item" data-value="r">Tableau</div><input role="combobox" aria-expanded="false" aria-haspopup="listbox"></div></div></div>`,
    see: [{ label: 'Will you need sponsorship for a work visa?', value: 'No, I will not' }, { label: 'What is your notice period?', value: '1 month' }, { label: 'Which tools do you use?', value: 'SQL, Tableau' }],
  },
  {
    name: 'a list that holds its own question, with a star or twice, is still empty',
    html: `<div><div>Race / Ethnicity <span aria-hidden="true">*</span></div><div class="css-b62m3t-container"><div class="css-13cymwt-control"><div>Select...</div><div><input role="combobox" aria-autocomplete="list" aria-expanded="false" aria-haspopup="true"></div></div></div></div>
      <div class="Select-control"><span>Anrede</span><div class="Select-placeholder">Anrede</div><input role="combobox" aria-label="Anrede" aria-expanded="false" aria-haspopup="true"></div>
      <div><label id="u1">University</label><button type="button" aria-haspopup="listbox" aria-labelledby="u1">University of Texas</button></div>`,
    see: [{ label: 'Race / Ethnicity *', value: '', required: true }, { label: 'Anrede', value: '' }, { label: 'University', value: 'University of Texas' }],
  },
  {
    name: 'what a list shows while it is empty is no answer: marked by the page, or in the usual words',
    html: `<div><label for="r1">Are you willing to relocate?</label><button type="button" role="combobox" id="r1" aria-controls="radix-1" aria-expanded="false" data-state="closed" data-placeholder="" class="flex data-[placeholder]:text-gray-500"><span style="pointer-events:none">Rather yes or no</span><svg></svg></button></div>
      <div><span id="r2">Preferred office</span><button type="button" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="r2"><span data-placeholder="true">Your favourite</span><span aria-hidden="true">▼</span></button></div>
      <div><label for="r3" id="l3">Preferred team</label><div class="MuiInputBase-root"><div tabindex="0" role="combobox" aria-expanded="false" aria-haspopup="listbox" aria-labelledby="l3 r3" id="r3" class="MuiSelect-select MuiInputBase-input">Your favourite</div><input aria-hidden="true" tabindex="-1" class="MuiSelect-nativeInput" value="" style="opacity:0;position:absolute"></div></div>
      <div><label for="r4">Preferred shift</label><button type="button" id="r4" role="combobox" aria-haspopup="listbox" aria-expanded="false">Yes / No</button></div>
      <div><label for="r5">Salutation</label><button type="button" id="r5" role="combobox" aria-haspopup="listbox" aria-expanded="false">Anrede wählen...</button></div>
      <div><label for="r6">Contact</label><select id="r6"><option value="--NOVALUE--">(Kein Wert)</option><option value="1">Email</option></select></div>
      <div><label for="r7">Gender</label><button type="button" id="r7" aria-haspopup="listbox" aria-expanded="false">Your gender</button></div>
      <div><label for="r8">Highest level of education</label><button type="button" id="r8" aria-haspopup="listbox" aria-expanded="false">e.g. Bachelor's Degree</button></div>`,
    see: ['Are you willing to relocate?', 'Preferred office', 'Preferred team', 'Preferred shift', 'Salutation', 'Contact', 'Gender', 'Highest level of education'].map((label) => ({ label, value: '' })),
  },
  {
    name: 'a class that only says how an empty list would look, and "Keine Angabe", leave the answer what it is',
    html: `<div><label for="s1">Preferred office</label><button type="button" role="combobox" id="s1" aria-controls="radix-1" aria-expanded="false" data-state="closed" class="flex placeholder:text-gray-500 data-[placeholder]:text-gray-500 has-placeholder"><span>Berlin</span></button></div>
      <div><label for="s2">Anrede</label><button type="button" id="s2" role="combobox" aria-haspopup="listbox" aria-expanded="false">Keine Angabe</button></div>
      <div><label for="s4">Area</label><button type="button" id="s4" role="combobox" aria-haspopup="listbox" aria-expanded="false">Your home area</button></div>
      <div><span id="s3">Preferred team</span><div role="combobox" tabindex="0" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="s3"><span class="floating-placeholder">Team</span><span>Sales</span></div></div>`,
    see: [{ label: 'Preferred office', value: 'Berlin' }, { label: 'Anrede', value: 'Keine Angabe' }, { label: 'Area', value: 'Your home area' }, { label: 'Preferred team', value: /Sales/ }],
  },
  {
    name: 'a list in a step that was left behind: the heading of the step and what the other questions show are no answer',
    html: `<section id="left"><h2>Fragen</h2>
      <div><label>Haben Sie Deutschkenntnisse?</label><select multiple style="display:none"></select><div class="selectize-control"><div class="selectize-input items not-full"><input type="text" autocomplete="off" role="combobox" aria-expanded="false"></div></div></div>
      <div><label>Team</label><div><button type="button" aria-haspopup="listbox" aria-expanded="false">Vertrieb</button></div></div>
      <div><label for="pay">Gehalt</label><input id="pay" value="60000"></div>
      <div><label>Quelle</label><div class="css-x"><div class="css-control"><div class="css-value"><div class="x-singleValue">XING</div><div><input role="combobox" aria-expanded="false"></div></div></div><input type="hidden" name="q" value="x"></div></div></section>
      <section id="next" hidden><h2>Absenden</h2><label for="sum">Bemerkung</label><input id="sum"></section>`,
    then: `document.querySelector('#left').hidden = true; document.querySelector('#next').hidden = false;`,
    see: [['Haben Sie Deutschkenntnisse?', ''], ['Team', 'Vertrieb'], ['Gehalt', '60000'], ['Quelle', 'XING']].map(([label, value]) => ({ label, value, later: value })),
  },
  {
    name: 'a list without a label asks for what stands in it while it is empty, and still does once something is chosen',
    html: `<div><div id="g1" role="combobox" tabindex="0" aria-controls="radix-2" aria-expanded="false" data-placeholder=""><span>Gender</span></div></div>
      <div class="ui search selection dropdown" role="combobox" aria-expanded="false"><input class="search" aria-autocomplete="list" tabindex="0"><div class="divider default text" role="alert" aria-live="polite">State</div><i class="dropdown icon" aria-hidden="true"></i><div role="listbox" class="menu" style="display:none"><div role="option">Texas</div></div></div>
      <div class="MuiInputBase-root"><div tabindex="0" role="combobox" aria-expanded="false" aria-haspopup="listbox" class="MuiSelect-select">Country</div><input aria-hidden="true" tabindex="-1" class="MuiSelect-nativeInput" value="" style="opacity:0;position:absolute"><fieldset aria-hidden="true"><legend><span>&#8203;</span></legend></fieldset></div>`,
    js: `const C = globalThis.HasanifyControls; C.scan().map((f) => C.describe(f)); const el = document.querySelector('#g1'); el.removeAttribute('data-placeholder'); el.firstChild.textContent = 'Female';`,
    see: [{ label: 'Gender', value: 'Female', key: 'diversity.gender' }, { label: 'State', value: '', key: 'address.state' }, { label: 'Country', value: '', key: 'address.country' }],
  },
  {
    name: 'arrows drawn as other characters, as words of an icon font, or as the button "Open" are no answer',
    html: ['↓', '⌵', '<i class="material-icons">arrow_drop_down</i>', '<span class="material-symbols-outlined">expand_more</span>', 'v', 'Open'].map((arrow, i) => `<div><label for="w${i}">Which office suits you best? (${i})</label><div style="display:flex"><input id="w${i}" role="combobox" aria-expanded="false" aria-autocomplete="list"><button type="button" tabindex="-1" aria-label="toggle menu" aria-expanded="false">${arrow}</button></div></div>`).join('')
      + `<div><label for="w9">Currency</label><button type="button" id="w9" role="combobox" aria-haspopup="listbox" aria-expanded="false">€ <span aria-hidden="true">⌄</span></button></div>`,
    see: [...['0', '1', '2', '3', '4', '5'].map((n) => ({ label: `Which office suits you best? (${n})`, value: '' })), { label: 'Currency', value: '€' }],
  },
  {
    name: 'Ant Design: a box whose class says "show-arrow" is no arrow, however short the answer in it is',
    html: ['No', 'TX', ''].map((v, i) => `<div class="ant-form-item"><div><label for="as${i}">${['Are you legally authorized to work in the United States?', 'State', 'Willing to relocate?'][i]}</label></div><div><div><div class="ant-select ant-select-single ant-select-show-arrow"><div class="ant-select-content" title="${v}">${v}<input id="as${i}" readonly class="ant-select-input" role="combobox" aria-expanded="false" aria-haspopup="listbox" aria-autocomplete="list" value=""></div><div class="ant-select-suffix"><span role="img" aria-label="down" aria-hidden="true" class="anticon anticon-down"></span></div></div></div></div></div>`).join(''),
    see: [{ kind: 'combobox', value: 'No' }, { kind: 'combobox', value: 'TX' }, { kind: 'combobox', value: '' }],
  },
  {
    name: 'Material UI 4: an empty list holds a space without any width',
    html: `<div><label id="rl">Reason for leaving</label><div class="MuiInputBase-root"><div class="MuiSelect-root MuiSelect-select" tabindex="0" role="button" aria-haspopup="listbox" aria-labelledby="rl" style="width:200px;height:20px"><span>&#8203;</span></div><input aria-hidden="true" tabindex="-1" class="MuiSelect-nativeInput" value="" style="opacity:0"></div></div>`,
    see: [{ kind: 'listbox', label: 'Reason for leaving', value: '' }],
  },
  {
    name: 'Workday: a date that only asks for the year is a date, named by its legend',
    html: `<div role="group" aria-labelledby="Education-1-panel"><h4 id="Education-1-panel">Education 1</h4>${workdayText('education-28--schoolName', 'School or University')}${workdayYear('education-28--firstYearAttended', 'From')}${workdayYear('education-28--lastYearAttended', 'To (Actual or Expected)', '2018')}</div>`,
    see: [{ kind: 'text', section: 'education' }, { kind: 'date', label: /^From/, section: 'education', value: '', key: 'education.startDate' }, { kind: 'date', label: /^To \(Actual or Expected\)/, section: 'education', value: '2018', key: 'education.endDate' }],
  },
  {
    name: 'Taleo and Zoho: date lists showing "Month" and "Year" are empty',
    html: `<fieldset><legend>Start Date</legend><label for="m">Month</label><select id="m"><option value="-1">Month</option>${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => `<option value="${i}">${m}</option>`).join('')}</select><label for="y">Year</label><select id="y"><option value="-1">Year</option>${Array.from({ length: 30 }, (_, i) => `<option value="${2026 - i}">${2026 - i}</option>`).join('')}</select></fieldset>
      <div class="crc-form-field"><label>To</label><div style="display:flex">${zohoList('m2', '<span>Month</span>')}${zohoList('y2', '<span>Year</span>')}</div></div>`,
    see: [{ kind: 'date', label: 'Start Date', value: '' }, { kind: 'date', label: 'To', value: '' }],
  },

  // ── Choices ─────────────────────────────────────────────────────────────
  {
    name: 'JOIN: cards lettered a, b',
    html: `<div><h2>Are you legally authorized to work in the United States?</h2><div>${['a Yes', 'b No'].map((t) => `<div><div role="radio" aria-checked="false" tabindex="0" style="display:flex"><div><p>${t[0]}</p></div><p>${t.slice(2)}</p></div></div>`).join('')}</div></div>`,
    see: [{ kind: 'radio', options: ['Yes', 'No'], key: 'workAuth.authorized' }],
  },
  {
    name: 'letters that are the answer stay',
    html: `<fieldset><legend>Which licence class do you hold?</legend>${radios('lic', ['A', 'B', 'C'])}</fieldset>`,
    see: [{ kind: 'radio', options: ['A', 'B', 'C'] }],
  },
  {
    name: 'Ashby: rating boxes that share one id, the question points at it too',
    html: `<div><label for="d17">How comfortable are you with public speaking?</label><div><div>${[1, 2, 3, 4, 5].map((n) => `<label><span>${n}</span><input id="d17" type="radio" name="d17"></label>`).join('')}</div></div></div>`,
    see: [{ kind: 'radio', label: 'How comfortable are you with public speaking?', options: ['1', '2', '3', '4', '5'] }],
  },
  {
    name: 'Ashby: check boxes named after their own text, the same text in two questions',
    html: ['Which of the following best describes your gender identity?', 'Which race do you identify with?'].map((q, i) => `<fieldset><label>${q}</label>${(i ? ['Asian', 'White', 'I prefer not to answer'] : ['Man', 'Woman', 'I prefer not to answer']).map((t) => `<div><span><input type="checkbox" name="${t}" id="q${i}-${t}"></span><label for="q${i}-${t}">${t}</label></div>`).join('')}</fieldset>`).join(''),
    see: [{ kind: 'checkbox-group', label: /gender identity/, options: ['Man', 'Woman', 'I prefer not to answer'] }, { kind: 'checkbox-group', label: /race/, options: ['Asian', 'White', 'I prefer not to answer'] }],
  },
  {
    name: 'Freshteam: every job has its own "I currently work here", all with one name',
    html: [1, 2].map(() => `<div class="employer-group">${text('Company/Business name', 'positions[][company]')}<div><label>Start date</label><input name="positions[][start]"></div><div><input type="checkbox" name="positions[][is_current]" value="1"><span> I currently work here</span></div></div>`).join(''),
    see: [1, 2].flatMap(() => [{ kind: 'text' }, { kind: 'text', label: 'Start date' }, { kind: 'checkbox', label: 'I currently work here', options: null }]),
  },
  {
    name: 'one name, one list: still one question',
    html: `<div><div>Which of these have you used?</div><ul>${['Python', 'SQL', 'Tableau'].map((t) => `<li>${check('tools', t)}</li>`).join('')}</ul></div>`,
    see: [{ kind: 'checkbox-group', label: 'Which of these have you used?', options: ['Python', 'SQL', 'Tableau'] }],
  },
  {
    name: 'Lever: pronouns without a question of their own',
    html: `<div><div>Pronouns</div><ul>${['He/him', 'She/her', 'They/them'].map((t) => `<li>${check('pronouns', t)}</li>`).join('')}<li>${check('customPronounsOption', 'Custom')}</li></ul></div>`,
    see: [{ kind: 'checkbox-group', label: 'Pronouns', key: 'personal.pronouns' }, { kind: 'checkbox', label: 'Custom', key: '' }],
  },
  {
    name: 'isolved, BirdDogHR: question after question in one flat block, every group keeps its own words',
    html: `<div><label for="q1">Do you have a valid driver's license?</label><select id="q1"><option></option><option>Yes</option><option>No</option></select>
      <label>Which languages do you speak? (Check all that apply)</label>${['English', 'French', 'Spanish'].map((t, i) => `<div class="checkbox"><label><input type="checkbox" id="114" name="114" value="${i}"> ${t}</label></div>`).join('')}
      <label>Have you ever been convicted of a felony?</label>${['Yes', 'No'].map((t) => `<div class="radio"><label><input type="radio" name="115" value="${t}"> ${t}</label></div>`).join('')}
      <label>Sex</label><input type="radio" name="s" value="M"> Male <br><input type="radio" name="s" value="F"> Female <br><label>Race/Ethnicity:</label><input type="radio" name="r" value="A"> Asian <br><input type="radio" name="r" value="W"> White <br></div>`,
    see: [{ kind: 'select', label: /^Do you have a valid/ }, { kind: 'checkbox-group', label: /^Which languages do you speak\?/, options: ['English', 'French', 'Spanish'], key: 'skills.languages' }, { kind: 'radio', label: 'Have you ever been convicted of a felony?', options: ['Yes', 'No'], key: '' },
      { kind: 'radio', label: 'Sex', options: ['Male', 'Female'], key: 'diversity.gender' }, { kind: 'radio', label: 'Race/Ethnicity:', options: ['Asian', 'White'], key: 'diversity.race' }],
  },
  {
    name: 'JobAps: one row per choice in one big box, the question is what the names of all choices share',
    html: `<div>${[['a', 'Have you ever been employed by the County of Larkspur?', ['Yes, I am a current County employee', 'No, I have never worked for the County']], ['b', 'How many years of professional work experience do you have?', ['Less than one year', 'Seven years or more']]].map(([n, q, all]) => `<div><div id="Q${n}">${q}</div></div>${all.map((t, i) => `<div><input type="radio" id="${n}${i}" name="MC${n}" value="${i}" aria-labelledby="Q${n} A${n}${i}"> <label id="A${n}${i}" for="${n}${i}">${t}</label><br></div>`).join('')}`).join('')}</div>`,
    see: [{ kind: 'radio', label: 'Have you ever been employed by the County of Larkspur?', options: ['Yes, I am a current County employee', 'No, I have never worked for the County'] }, { kind: 'radio', label: 'How many years of professional work experience do you have?', options: ['Less than one year', 'Seven years or more'] }],
  },
  {
    name: 'bare choices in one flat line: the last choice before a question is no part of it',
    html: `<div>Gender <input type="radio" name="g" value="m"> Male <input type="radio" name="g" value="f"> Female<br>Veteran status <input type="radio" name="v" value="1"> Protected veteran <input type="radio" name="v" value="0"> Not a veteran</div>
      <div>Overtime <input type="checkbox" name="c1"> Yes <br>Relocate <input type="radio" name="w" value="1"> Yes <input type="radio" name="w" value="2"> No</div>`,
    see: [{ kind: 'radio', label: 'Gender', options: ['Male', 'Female'] }, { kind: 'radio', label: 'Veteran status', options: ['Protected veteran', 'Not a veteran'] }, { kind: 'checkbox', label: 'Overtime' }, { kind: 'radio', label: 'Relocate', options: ['Yes', 'No'] }],
  },
  {
    name: 'Contact Form 7: one label around the question and all of its choices',
    html: `<label>Will you now or in the future require sponsorship for a visa?<br><span class="wpcf7-radio">${['Yes', 'No'].map((t) => `<span class="wpcf7-list-item"><input type="radio" name="s" value="${t}"><span class="wpcf7-list-item-label">${t}</span></span>`).join('')}</span></label>
      <label>Which days can you work?<br>${['Monday', 'Tuesday'].map((t) => `<span><input type="checkbox" name="d[]" value="${t}"><span>${t}</span></span>`).join('')}</label>`,
    see: [{ kind: 'radio', label: 'Will you now or in the future require sponsorship for a visa?', options: ['Yes', 'No'], key: 'workAuth.sponsorship' }, { kind: 'checkbox-group', label: 'Which days can you work?', options: ['Monday', 'Tuesday'] }],
  },
  {
    name: 'Cognito Forms: the box beside the last choice, "Other", belongs to the group',
    html: `<fieldset><legend>How did you hear about us?</legend><div>${['LinkedIn', 'A friend'].map((t) => `<label><input type="radio" name="h" value="${t}"><span>${t}</span></label>`).join('')}<label><input type="radio" name="h" value="o"><span>Other</span><input type="text" aria-label="Other"></label></div></fieldset>
      <fieldset><legend>Which languages do you speak?</legend><div>${['English', 'French'].map((t) => check('l', t)).join('')}<label><input type="checkbox" name="l"><span>Other</span><input type="text" aria-label="Other"></label></div></fieldset>`,
    see: [{ kind: 'radio', label: 'How did you hear about us?', options: ['LinkedIn', 'A friend', 'Other'], key: 'prefs.source' }, { kind: 'text' }, { kind: 'checkbox-group', label: 'Which languages do you speak?', options: ['English', 'French', 'Other'], key: 'skills.languages' }, { kind: 'text' }],
  },
  {
    name: 'a group that names itself after its kind of control asks what the page says beside it',
    html: `<div><p>Are you legally authorized to work in the United States?</p><div role="radiogroup" aria-label="segmented control"><label><input type="radio" name="x" value="1">Yes</label><label><input type="radio" name="x" value="2">No</label></div></div>`,
    see: [{ kind: 'radio', label: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'], key: 'workAuth.authorized' }],
  },
  {
    name: 'Headless UI: the label of the whole group is wired to every choice',
    html: `<div role="radiogroup" id="rg" aria-labelledby="rl"><label id="rl" role="presentation">What is your notice period?</label>${['Two weeks', 'One month'].map((t, i) => `<div role="radio" aria-checked="false" tabindex="0" id="o${i}" aria-labelledby="rl"><span>${t}</span></div>`).join('')}</div>`,
    see: [{ kind: 'radio', label: 'What is your notice period?', options: ['Two weeks', 'One month'] }],
  },

  // ── Drop-downs ──────────────────────────────────────────────────────────
  {
    name: 'Workday: prompts are lists, and show their answer as a tag',
    html: workdayPrompt('source--source', 'How Did You Hear About Us?') + workdayPrompt('phoneNumber--countryPhoneCode', 'Country Phone Code', 'United States of America (+1)'),
    see: [{ kind: 'combobox', label: /^How Did You Hear About Us\?/, value: '' }, { kind: 'combobox', label: /^Country Phone Code/, value: 'United States of America (+1)', key: 'personal.phoneCountryCode' }],
  },
  {
    name: 'Recruitee: the closed list of a button is not a second question',
    html: `<div><label for="sal">General title *</label><div><button type="button" aria-controls="sal-menu" aria-expanded="false" aria-haspopup="listbox" id="sal" role="combobox" aria-label="General title"><div>Select</div></button><div aria-multiselectable="false" aria-expanded="false" id="sal-menu" role="listbox" aria-labelledby="sal" style="min-height:4px;width:200px"><ul></ul></div></div></div>`,
    see: [{ kind: 'listbox', label: /^General title/ }],
  },
  {
    name: 'Semantic UI: what is chosen, or the placeholder, stands in an element that announces itself as an alert',
    html: [['State', 'Kansas'], ['Country', '']].map(([label, v]) => `<div class="field"><label>${label}</label>${semantic(v)}</div>`).join('') + [['Degree', 'Bachelor'], ['Notice period', '']].map(([label, v]) => `<div class="field"><label>${label}</label>${semantic(v, false)}</div>`).join(''),
    see: [{ kind: 'combobox', label: 'State', value: 'Kansas', complaint: '' }, { kind: 'combobox', label: 'Country', value: '', complaint: '' }, { kind: 'listbox', label: 'Degree', value: 'Bachelor', complaint: '' }, { kind: 'listbox', label: 'Notice period', value: '', complaint: '' }],
  },
  {
    name: 'Choices.js: the list, the box to search in it and the hidden list it is drawn for are one question',
    html: `<div><label for="cj1">State</label>${choicesJs('id="cj1"', 'Kansas')}</div><div><label for="cj2">Degree</label>${choicesJs('id="cj2" required', '', true)}</div><div>${choicesJs('aria-label="Notice period"', '')}</div>`,
    see: [{ kind: 'listbox', label: 'State', value: 'Kansas', required: false }, { kind: 'listbox', label: 'Degree', value: '', required: true }, { kind: 'listbox', label: 'Notice period', value: '' }],
  },
  {
    name: 'the box to search in on top of an open list is no question',
    html: `<div><label for="nat">Country</label><button type="button" id="nat" role="combobox" aria-expanded="true" aria-controls="pop">Canada</button></div><div id="pop" role="dialog" style="position:absolute;top:200px"><input role="combobox" aria-expanded="true" aria-controls="pop-l" placeholder="Search country..."><div role="listbox" id="pop-l"><div role="option">Canada</div><div role="option">Chile</div></div></div>`,
    see: [{ kind: 'listbox', label: 'Country', value: 'Canada' }],
  },
  {
    name: 'an older auto-complete keeps its messages for screen readers inside of its box: they are no answer',
    html: `<div><label for="gov">Country</label><div role="combobox" aria-expanded="false"><div ${sr}><div role="status" aria-live="polite">When results are available use up and down arrows to review and enter to select.</div></div><input id="gov" aria-autocomplete="both" autocomplete="off" style="width:200px"></div></div>
      <div><label for="msg">State</label><div role="combobox" aria-expanded="false"><input id="msg" aria-autocomplete="list" autocomplete="off" style="width:200px"></div><div role="alert">Select a state from the list</div></div>`,
    see: [{ kind: 'combobox', label: 'Country', value: '', complaint: '' }, { kind: 'combobox', label: 'State', value: '', complaint: 'Select a state from the list' }],
  },
  {
    name: 'a hidden list is a question where another one is drawn for it, also around it, and nowhere else',
    html: `<div><label for="h1">State</label><div class="dropdown bootstrap-select" style="width:240px"><select id="h1" style="position:absolute;width:.5px;opacity:0"><option value="">Choose</option><option>Kansas</option></select><button type="button" data-toggle="dropdown">Choose</button><div hidden><input></div></div></div>
      <div><label for="h2">Country</label><select id="h2" class="custom-select"><option value="">Choose</option><option>Canada</option></select><select id="h3" class="custom-select" style="display:none"><option value="">Choose</option><option>Ontario</option></select></div>
      <div class="custom-select"><label for="h4">Province</label><select id="h4" style="display:none"><option value="">Choose</option><option>Ontario</option></select></div>`,
    see: [{ kind: 'select', label: 'State' }, { kind: 'select', label: 'Country', options: ['Choose', 'Canada'] }],
  },
  {
    name: 'Radix in a form: the hidden box beside a drawn button only follows it, in a label or without',
    html: `<form><div role="radiogroup" aria-labelledby="rt"><p id="rt">Gender</p>${['Male', 'Female'].map((t) => `<label style="display:block"><button type="button" role="radio" aria-checked="${t === 'Female'}" value="${t}" style="width:18px;height:18px"></button><input type="radio" aria-hidden="true" tabindex="-1" value="${t}" style="position:absolute;opacity:0">${t}</label>`).join('')}</div>
      <div role="radiogroup" aria-labelledby="rv"><p id="rv">Will you require visa sponsorship?</p>${['Yes, I will', 'No, I will not'].map((t, i) => `<div><button type="button" role="radio" aria-checked="false" id="rv${i}" value="${i}" style="width:18px;height:18px"></button><input type="radio" aria-hidden="true" tabindex="-1" value="${i}" style="position:absolute;opacity:0"><label for="rv${i}">${t}</label></div>`).join('')}</div>
      <div><button type="button" role="checkbox" aria-checked="true" id="rc" style="width:18px;height:18px"></button><input type="checkbox" aria-hidden="true" tabindex="-1" checked style="position:absolute;opacity:0"><label for="rc">I am at least 18 years old</label></div></form>`,
    see: [{ kind: 'radio', label: 'Gender', options: ['Male', 'Female'], value: 'Female' }, { kind: 'radio', label: /visa sponsorship/, options: ['Yes, I will', 'No, I will not'], value: '' }, { kind: 'checkbox', label: 'I am at least 18 years old', value: 'Yes' }],
  },
  {
    name: 'a native choice that is hidden from screen readers stays the one to press where nothing is drawn with a role',
    html: `<div role="group" aria-labelledby="cards"><p id="cards">Gender</p>${['Male', 'Female'].map((t) => `<label class="card" style="display:block"><input type="radio" name="cards" aria-hidden="true" tabindex="-1" value="${t}" style="position:absolute;opacity:0">${t}</label>`).join('')}</div>`,
    see: [{ kind: 'radio', label: 'Gender', options: ['Male', 'Female'] }],
  },
  {
    name: 'choices that are always open are a question: a list, tags, a bar of toggle buttons, chips',
    html: `<form><div><p id="o1">Degree *</p><ul role="listbox" aria-labelledby="o1">${options(['Bachelor', 'Master'], 'Master')}</ul></div>
      <div><label for="o2x">City</label><input id="o2x"></div><div><p id="o2">Desired shifts</p><div role="listbox" aria-multiselectable="true" aria-labelledby="o2">${options(['Early', 'Late'])}</div></div>
      <div><span id="o3">Gender</span><div role="grid" aria-labelledby="o3">${['Male', 'Female'].map((t) => `<div role="row" aria-selected="false" tabindex="0"><div role="gridcell">${t}</div></div>`).join('')}</div></div>
      <div><p id="o4">Languages</p><div role="toolbar" aria-labelledby="o4">${toggles(['Dutch', 'English'])}</div></div>
      <fieldset><legend>Seniority *</legend><div role="button" tabindex="0">Junior</div><div role="button" tabindex="0">Senior</div></fieldset>
      <fieldset><legend>Countries you know</legend><div role="toolbar">${toggles(['Peru', 'Chile'])}</div></fieldset><div><h3>Which days can you work?</h3><p>We are open on seven days.</p><div role="toolbar">${toggles(['Friday', 'Saturday'])}</div></div></form>`,
    see: [{ kind: 'radio', label: 'Degree *', options: ['Bachelor', 'Master'], value: 'Master', required: true }, { kind: 'text', label: 'City' }, { kind: 'checkbox-group', label: 'Desired shifts', options: ['Early', 'Late'], value: '' },
      { kind: 'radio', label: 'Gender', options: ['Male', 'Female'], value: '' }, { kind: 'checkbox-group', label: 'Languages', options: ['Dutch', 'English'] }, { kind: 'radio', label: 'Seniority *', options: ['Junior', 'Senior'], required: true },
      { kind: 'checkbox-group', label: 'Countries you know' }, { kind: 'checkbox-group', label: 'Which days can you work?' }],
  },
  {
    name: 'an editor’s bar, what a box offers, a list that lies over the page, chosen tags and buttons that do something are no questions',
    html: `<form><div><p id="n1">Cover letter *</p><div role="toolbar">${toggles(['Bold', 'Italic'])}</div><div contenteditable="true" role="textbox" aria-labelledby="n1" style="height:60px"></div></div>
      <div><label id="n2" for="n2x">City</label><input id="n2x"><ul role="listbox" aria-label="Suggestions">${options(['Austin', 'Boston'])}</ul></div>
      <div><label id="n3" for="n3x">State</label><input id="n3x"><ul role="listbox" aria-labelledby="n3">${options(['Kansas', 'Texas'])}</ul></div>
      <div><span id="n4">Degree</span><button type="button" aria-haspopup="listbox" aria-expanded="true" aria-controls="n4l" aria-labelledby="n4">Select…</button></div>
      <div><p id="n5">Skills</p><ul role="listbox" aria-labelledby="n5">${['SQL', 'Python'].map((t) => `<li role="option" aria-selected="true">${t}</li>`).join('')}</ul></div>
      <div role="group" aria-label="Share this job"><button type="button">LinkedIn</button><button type="button">Facebook</button></div>
      <div role="group" aria-label="Photo *"><button type="button">Upload</button><button type="button">Google Drive</button></div>
      <div role="group" aria-label="Ready? *"><button>Send now</button><button>Not yet</button></div></form>
      <div><ul id="n4l" role="listbox" aria-labelledby="n4">${options(['Bachelor', 'Master'])}</ul></div><div style="position:absolute;top:0"><ul role="listbox" aria-label="Countries">${options(['Canada', 'Mexico'])}</ul></div>`,
    see: [{ kind: 'textarea', label: 'Cover letter *' }, { kind: 'text', label: 'City' }, { kind: 'text', label: 'State' }, { kind: 'listbox', label: 'Degree' }],
  },
  {
    name: 'react-select 1: the chosen entry calls itself an option',
    html: [['Gender', 'Female'], ['State', '']].map(([label, v]) => `<div><label for="r1${label}">${label}</label><div class="Select is-searchable Select--single"><div class="Select-control"><span class="Select-multi-value-wrapper">${v ? `<div class="Select-value"><span class="Select-value-label" role="option" aria-selected="true">${v}</span></div>` : '<div class="Select-placeholder">Please select an option</div>'}<div class="Select-input" style="display:inline-block;width:120px"><input id="r1${label}" role="combobox" aria-expanded="false" aria-haspopup="false" aria-owns="" value=""></div></span><span class="Select-arrow-zone"><span class="Select-arrow"></span></span></div></div></div>`).join(''),
    see: [{ kind: 'combobox', label: 'Gender', value: 'Female' }, { kind: 'combobox', label: 'State', value: '' }],
  },
  {
    name: 'ApplicantStack: boxes "named" after their own id',
    html: `<div class="form-group"><label class="control-label">From</label><input type="date" name="qtn_1965_7029" id="qtn_1965_7029" aria-label="Qtn 1965 7029"></div><div class="form-group"><label class="control-label">When would you be available to begin work?</label><input type="date" name="qtn_1965_7007" id="qtn_1965_7007" aria-label="Qtn 1965 7007"></div>`,
    see: [{ kind: 'text', label: 'From' }, { kind: 'text', label: 'When would you be available to begin work?', key: 'prefs.earliestStart' }],
  },
  {
    name: 'iCIMS: a list called "Type" beside the phone number',
    html: `<fieldset><legend><span>Phones (1)</span></legend><div><div><label for="t1"><span>Type</span></label></div><div><select id="t1" name="-1_PersonProfileFields.PhoneType"><option value=""></option><option>Mobile</option><option>Home</option><option>Work</option></select></div></div><div><div><label for="n1"><span>Number</span></label></div><div><input id="n1" name="-1_PersonProfileFields.PhoneNumber" autocomplete="tel-national"></div></div></fieldset>`,
    see: [{ kind: 'select', label: 'Type', key: 'personal.phoneType' }, { kind: 'text', label: 'Number', key: 'personal.phone' }],
  },
  {
    name: 'Taleo: every box of a certificate belongs to it, also the first',
    html: `<h3>Licensure/Certification Summary</h3><fieldset><legend>Licensure/Certification 1</legend><div><fieldset><legend ${sr}>Licensure/Certification</legend><label for="l1">Licensure/Certification</label><input id="l1" name="dv_cs_certification_Name"></fieldset></div><div><label for="l2">Number/ID</label><input id="l2" name="dv_cs_certification_Number"></div><div><label for="l3">Issuing Organization</label><input id="l3" name="dv_cs_certification_Issuer"></div></fieldset>`,
    see: [{ label: 'Licensure/Certification', section: 'certification', key: 'certification.name' }, { label: 'Number/ID', section: 'certification', key: '' }, { label: 'Issuing Organization', section: 'certification', key: 'certification.other' }],
  },
  {
    name: 'UKG: "Browse files, no file chosen" is no name for a resume box',
    html: `<div><div><span>Upload your resume and we'll take care of the rest.</span></div><div role="group"><input type="file" aria-label="Browse files, no file chosen"></div></div>`,
    see: [{ kind: 'file', label: /^Upload your resume/, key: 'documents.resume' }],
  },
  {
    name: 'LinkedIn: a label written twice, once for screen readers',
    html: `<div><label for="em"><span aria-hidden="true">Email address</span><span ${sr}>Email address</span></label><select id="em"><option>Select an option</option><option>jordan@example.com</option></select></div>`,
    see: [{ kind: 'select', label: 'Email address' }],
  },
  {
    name: 'ApplicantStack: what is asked under "Employment desired" is about the new job',
    html: `<fieldset><legend>EMPLOYMENT DESIRED</legend><div><label>Salary desired</label><input name="q8"></div><div><label>Position applied for</label><input name="q9"></div><div><label>Date you can start</label><input name="q10"></div></fieldset>`,
    see: [{ label: 'Salary desired', section: null, key: 'prefs.salary' }, { section: null }, { section: null, key: 'prefs.earliestStart' }],
  },
  {
    name: 'JobScore: lists without a label start with their name',
    html: `<div id="employment"><h3>Employment History</h3><div><div><label for="co">Company</label><input id="co" name="company_name"></div><div style="display:flex"><select name="position_start_date"><option value="">Start</option><option>2026</option><option>2021</option><option>2018</option></select><select name="position_end_date"><option value="">End</option><option value="present">Present</option><option>2021</option><option>2018</option></select></div></div></div>`,
    see: [{ kind: 'text', section: 'experience' }, { kind: 'select', label: 'Start', value: '', key: 'experience.startDate' }, { kind: 'select', label: 'End', value: '', key: 'experience.endDate' }],
  },

  // ── One label, two controls ─────────────────────────────────────────────
  {
    name: 'Zoho: salutation and first name share a label; dial code and number too',
    html: `<div class="crc-form-row"><crux-label><label>First Name</label></crux-label><div class="crc-form-field" style="display:flex">${zohoList('Salutation', '<span>-None-</span>')}<div><input type="text" name="rec-form_542"></div></div></div>
      <div class="crc-form-row"><crux-label><label>Mobile*</label></crux-label><div class="crc-form-field" style="display:flex">${zohoList('548_code', '<div><span aria-label="Mobile : United States (+1)">(+1)</span></div>')}<div><input type="text" name="rec-form_548" maxlength="30"></div></div></div>`,
    see: [{ kind: 'listbox', key: '', value: '' }, { kind: 'text', label: 'First Name', key: 'personal.firstName' }, { kind: 'listbox', label: 'Phone country code', key: 'personal.phoneCountryCode', value: '(+1)' }, { kind: 'text', label: 'Mobile*', key: 'personal.phone' }],
  },
  {
    name: 'Rippling: the dial code list is only labelled "Search"',
    html: `<div><div><span id="field-59-label">Phone number</span><span>*</span></div><div style="display:flex"><div><input id="field-63" placeholder="Search" aria-label="Search" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" value="+1 US"></div><div><input id="field-59" placeholder="Phone number" aria-labelledby="field-59-label" inputmode="tel" value=""></div></div></div>`,
    see: [{ kind: 'combobox', label: 'Phone country code', key: 'personal.phoneCountryCode', value: '+1 US' }, { kind: 'text', label: 'Phone number', key: 'personal.phone' }],
  },
  {
    name: 'the country a phone box is set to: printed, named or only drawn',
    html: [
      '<div class="vue-tel-input" style="display:flex"><div role="button" aria-label="Country Code Selector" aria-haspopup="listbox" class="vti__dropdown"><span class="vti__selection"><span class="vti__flag gb"></span><span class="vti__country-code">+44</span></span></div><input id="n0" type="tel" class="vti__input"></div>',
      '<div class="MuiTelInput-Input" style="display:flex"><button type="button" aria-label="Select country" class="MuiTelInput-IconButton"><img alt="United Kingdom" width="26" height="18" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></button><input id="n1" type="tel"></div>',
      '<div style="display:flex"><button type="button" aria-haspopup="dialog"><span>🇬🇧</span> <span>▾</span></button><input id="n2" type="tel"></div>',
      '<div style="display:flex"><button type="button" aria-label="Choose country"><span class="fi fi-gb fis" style="width:20px;height:14px;display:block"></span></button><input id="n3" type="tel"></div>',
      '<div style="display:flex"><button type="button"><img width="20" height="14" src="/img/flags/4x3/gb.svg"></button><input id="n4" type="tel"></div>',
      '<div style="display:flex"><span>(+44)</span><input id="n5" type="tel"></div>',
      '<div style="position:relative"><select style="position:absolute;opacity:0;width:40px" tabindex="-1" aria-hidden="true"><option value="US">United States</option><option value="GB" selected>United Kingdom</option></select><input id="n6" type="tel"></div>',
    ].map((box, i) => `<div><label for="n${i}">Phone ${i + 1}</label>${box}</div>`).join(''),
    see: Array.from({ length: 7 }, () => ({ kind: 'text', dial: '44' })),
  },
  {
    name: 'no country is read out of a hint, a size, or a list further down',
    html: `<div><label for="a">Phone</label><div style="display:flex"><button type="button" class="flag sm"><i class="flag md">x</i></button><input id="a" type="tel"></div><small>With country code, e.g. +44 7400 123456</small></div>
      <div><label for="b">Mobile</label><input id="b" type="tel"><p>No calls to the UK (+44)</p><ul><li>+49 Germany</li><li>+33 France</li></ul></div>`,
    see: [{ kind: 'text', dial: '' }, { kind: 'text', dial: '' }],
  },
  {
    name: 'Tally: a phone box that announces the list of countries behind its flag is still a box to type in',
    html: `<h3 id="q">Phone number</h3><div><input type="tel" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="q" autocomplete="tel"></div><div><label for="c">Country code</label><input id="c" type="tel" role="combobox" aria-haspopup="listbox" aria-expanded="false" autocomplete="tel-country-code"></div>`,
    see: [{ kind: 'text', label: 'Phone number', key: 'personal.phone' }, { kind: 'combobox', key: 'personal.phoneCountryCode' }],
  },
  {
    name: 'Wufoo: one phone number in three boxes, one date in three boxes; the small words stand below them',
    html: `<ul><li><label class="desc">Phone Number *</label>${small('p1', '###', 3)}<span>-</span>${small('p2', '###', 3)}<span>-</span>${small('p3', '####', 4)}</li><li><label class="desc">Date Available</label>${small('d1', 'MM', 2)}<span>/</span>${small('d2', 'DD', 2)}<span>/</span>${small('d3', 'YYYY', 4)}</li></ul>`,
    see: [{ kind: 'text', label: 'Phone Number *', key: 'personal.phone', required: true }, { kind: 'date', label: 'Date Available', key: 'prefs.earliestStart' }],
  },
  {
    name: 'one label and three boxes without a word: a phone number, and a date whose order the label tells',
    html: `<div><label for="p1">Phone</label> <input id="p1" maxlength="3" size="3"> - <input maxlength="3" size="3"> - <input maxlength="4" size="4"></div><div><label for="d1">Start date (DD/MM/YYYY)</label> <input id="d1" maxlength="2"> / <input maxlength="2"> / <input maxlength="4"></div>`,
    see: [{ kind: 'text', label: 'Phone', key: 'personal.phone' }, { kind: 'date', label: /^Start date/, key: 'prefs.earliestStart' }],
  },
  {
    name: 'a date in three boxes that never say which is the month: one question, and nothing to guess',
    html: `<div><label for="d1">Start date</label> <input id="d1" maxlength="2"> / <input maxlength="2"> / <input maxlength="4"></div><div><label for="c">City</label><input id="c"></div>`,
    see: [{ kind: 'text', label: 'Start date' }, { label: 'City' }],
  },
  {
    name: 'three small boxes with words of their own are three questions',
    html: `<div style="display:flex">${[['Floor', 3], ['Door', 3], ['Postcode', 4]].map(([l, n], i) => `<div><label for="w${i}">${l}</label><input id="w${i}" maxlength="${n}"></div>`).join('')}</div>`,
    see: [{ label: 'Floor' }, { label: 'Door' }, { label: 'Postcode' }],
  },
  {
    name: 'a short number in a box for digits is an answer, a calling code alone is none',
    html: [['House number', '8001'], ['Years of experience', '8'], ['Phone', '+1'], ['Mobile', '(+44)']].map(([l, v], i) => `<div><label for="s${i}">${l}</label><input id="s${i}" type="tel" value="${v}"></div>`).join(''),
    see: [{ value: '8001' }, { value: '8' }, { value: '' }, { value: '' }],
  },

  // ── Which part of the form ──────────────────────────────────────────────
  {
    name: 'Workday "My Experience": skills, resume and links are not a job',
    html: `<div data-automation-id="applyFlowMyExpPage"><h2>My Experience</h2><div role="group" aria-labelledby="W"><h3 id="W">Work Experience</h3><div role="group" aria-labelledby="W1"><h4 id="W1">Work Experience 1</h4>${workdayText('workExperience-10--jobTitle', 'Job Title')}${workdayText('workExperience-10--companyName', 'Company')}</div></div>
      <div role="group" aria-labelledby="E"><h3 id="E">Education</h3><div role="group" aria-labelledby="E1"><h4 id="E1">Education 1</h4>${workdayText('education-11--schoolName', 'School or University')}${workdayText('education-11--gradeAverage', 'Overall Result (GPA)')}</div></div>
      <div role="group" aria-labelledby="S"><h3 id="S">Skills</h3>${workdayPrompt('skills--skills', 'Type to Add Skills')}</div>
      <div role="group" aria-labelledby="N"><h4 id="N">Social Network URLs</h4>${workdayText('linkedInAccount', 'LinkedIn')}</div></div>`,
    see: [
      { label: 'Job Title', section: 'experience', ordinal: 1, key: 'experience.title' }, { label: 'Company', section: 'experience', ordinal: 1, key: 'experience.company' },
      { label: 'School or University', section: 'education', ordinal: 1, key: 'education.school' }, { label: 'Overall Result (GPA)', section: 'education', key: 'education.gpa' },
      { label: /Skills/, section: null, key: 'skills.technical' }, { label: 'LinkedIn', section: null, key: 'links.linkedin' },
    ],
  },
  {
    name: 'equal employment opportunity is not a job',
    html: `<div><h2>Job-Specific Information</h2><div>${text('City', 'city')}</div></div><div role="group" aria-labelledby="eeo"><h2 id="eeo">Equal Employment Opportunity</h2><div>${['Gender', 'Race'].map((l) => `<div><label for="s-${l}">${l}</label><select id="s-${l}"><option value="">Select</option><option>I do not wish to answer</option></select></div>`).join('')}</div></div>`,
    see: [{ section: null }, { label: 'Gender', section: null, key: 'diversity.gender' }, { label: 'Race', section: null, key: 'diversity.race' }],
  },
  {
    name: 'the title of the page is not a section',
    html: `<div><h1>Data Analyst: employment application</h1><form>${text('First name', 'fn')}${text('Email', 'em')}${text('City', 'ci')}</form></div>`,
    see: [{ section: null, key: 'personal.firstName' }, { section: null, key: 'personal.email' }, { section: null, key: 'address.city' }],
  },
  {
    name: 'Zoho: "Entry 1 of 10" is the first one, and "Duration [Month][Year] To [Month][Year]" is a start and an end',
    html: `<div role="region" aria-label="Educational Details"><h2>Educational Details</h2>${[1, 2].map((n) => `<div role="region" aria-label="Entry ${n} of 10"><div><label> Institute / School </label><div>${'<div>'.repeat(4)}<input name="s_${n}">${'</div>'.repeat(4)}</div></div>
      <div><label> Duration </label><div><div class="duration">${['from', 'to'].map((end) => `${end === 'to' ? '<label class="monthto">To</label>' : ''}<div class="monthcomp">${['Month', 'Year'].map((u) => `<div><div tabindex="0" role="combobox" aria-haspopup="listbox" aria-expanded="false" id="x_${n}_${end}_${u.toLowerCase()}"><span>${u}</span></div></div>`).join('')}</div>`).join('')}</div></div></div>
      <div><label> Currently pursuing </label><div><label><input type="checkbox" name="n_${n}"><span></span></label></div></div></div>`).join('')}</div>`,
    see: [1, 2].flatMap((n) => [
      { label: 'Institute / School', section: 'education', ordinal: n, key: 'education.school' }, { kind: 'date', label: 'Duration', ordinal: n, key: 'education.startDate' },
      { kind: 'date', label: 'To', ordinal: n, key: 'education.endDate' }, { label: 'Currently pursuing', ordinal: n, key: 'education.current' },
    ]),
  },
  {
    name: 'Phenom: the button that opens the file chooser names the box, not the words for screen readers around it',
    html: `<div><h3>Upload your resume</h3><div class="options"><div><span ${sr}>Upload options</span><div>* We suggest uploading your resume or CV to fill in the form faster. DOC, DOCX or PDF, up to 5 MB.</div></div><div class="drives"><div><button type="button" aria-label="Dropbox"></button><button type="button" aria-label="Google Drive"></button></div><div><span>or</span></div><div><input type="file" style="display:none" tabindex="-1"><button type="button">Upload Resume</button></div></div></div></div>`,
    see: [{ kind: 'file', label: 'Upload Resume', key: 'documents.resume' }],
  },
  {
    name: 'an upload box that has a label keeps it, whatever its button says',
    html: `<div><label for="c">Cover letter</label><div><input type="file" id="c" style="display:none"><button type="button">Upload document</button></div></div><div><div>Writing sample</div><div><input type="file" style="display:none"><button type="button">Attach file</button></div></div>`,
    see: [{ kind: 'file', label: 'Cover letter' }, { kind: 'file', label: 'Writing sample' }],
  },
  {
    name: 'one label for two dates: the first is the start, the second the end',
    html: `<div><h3>Education</h3>${text('School', 's')}<div><p>Dates attended</p><div>${[1, 2].map((n) => `${n === 2 ? '<span>–</span>' : ''}<span><select name="m${n}"><option value="">Month</option>${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => `<option>${m}</option>`).join('')}</select><select name="y${n}"><option value="">Year</option>${[2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016].map((y) => `<option>${y}</option>`).join('')}</select></span>`).join('')}</div></div></div>
      <div><h3>Work experience</h3>${text('Employer', 'e')}<div><label>Dates employed</label><div><input type="month" name="a"> <span>to</span> <input type="month" name="b"></div></div></div>`,
    see: [
      { section: 'education', key: 'education.school' }, { kind: 'date', label: 'Dates attended', section: 'education', key: 'education.startDate' }, { kind: 'date', section: 'education', key: 'education.endDate' },
      { section: 'experience', key: 'experience.company' }, { label: 'Dates employed', section: 'experience', key: 'experience.startDate' }, { section: 'experience', plan: 'leave: not applicable' },
    ],
  },
  {
    name: 'labels that stand behind their boxes stay with them',
    html: `<div><p>How long have you worked with SQL?</p><div><input name="y" type="number"> <span>years</span> <input name="m" type="number"> <span>months</span></div></div>`,
    see: [{ label: /years|How long/ }, { label: /^months$/ }],
  },
  // Headings and boxes as neighbours, without a block of their own for each part of the form.
  {
    name: 'flat form: what stands above "Employment History" is not part of a job',
    html: `<form>${text('First name', 'fn')}${text('Email', 'em')}<h2>Employment History</h2>${text('Employer', 'e1')}${text('Job title', 't1')}</form>`,
    see: [{ section: null, key: 'personal.firstName' }, { section: null, key: 'personal.email' }, { section: 'experience', key: 'experience.company' }, { section: 'experience', key: 'experience.title' }],
  },
  {
    name: 'flat form: every heading starts a new part, one that says nothing special ends the last',
    html: `<form><h3>Personal information</h3>${text('Last name', 'ln')}${text('City', 'c0')}<h3>Work experience</h3>${text('Company', 'e1')}${text('City', 'c1')}<h3>Education</h3>${text('School', 's1')}${text('City', 'c2')}<h3>Almost done</h3>${text('City', 'c3')}${text('Phone', 'ph')}</form>`,
    see: [
      { section: null, key: 'personal.lastName' }, { section: null, key: 'address.city' }, { section: 'experience', key: 'experience.company' }, { section: 'experience', key: 'experience.city' },
      { section: 'education', key: 'education.school' }, { section: 'education', key: 'education.city' }, { section: null, key: 'address.city' }, { section: null, key: 'personal.phone' },
    ],
  },
  {
    name: 'Jotform, Gravity Forms: the headings are items of the same list as the boxes',
    html: `<ul>${[1, 2].map((n) => `<li><div class="form-header-group"><div><h2>Employment ${n}</h2><div>Most recent first</div></div></div></li><li>${text('Company', `e${n}`)}</li><li>${text('Position', `t${n}`)}</li>`).join('')}<li><div><h2>Anything else?</h2></div></li><li>${text('City', 'c')}</li></ul>`,
    see: [
      { section: 'experience', ordinal: 1, key: 'experience.company' }, { section: 'experience', ordinal: 1, key: 'experience.title' },
      { section: 'experience', ordinal: 2, key: 'experience.company' }, { section: 'experience', ordinal: 2, key: 'experience.title' }, { section: null, key: 'address.city' },
    ],
  },
  {
    name: 'flat form: small headings inside a part keep it, and "Job 2" counts',
    html: `<form><h2>Work experience</h2>${[1, 2].map((n) => `<h3>Job ${n}</h3>${text('Employer', `e${n}`)}<h4>Dates</h4>${text('From', `a${n}`)}${text('To', `b${n}`)}`).join('')}<h2>References</h2>${text('Name', 'rn')}${text('Phone', 'rp')}</form>`,
    see: [
      { section: 'experience', ordinal: 1, key: 'experience.company' }, { section: 'experience', ordinal: 1, key: 'experience.startDate' }, { section: 'experience', ordinal: 1, plan: 'leave: not applicable' },
      { section: 'experience', ordinal: 2, key: 'experience.company' }, { section: 'experience', ordinal: 2, key: 'experience.startDate' }, { section: 'experience', ordinal: 2, plan: 'leave: not applicable' },
      { section: 'reference', key: '' }, { section: 'reference', key: '' },
    ],
  },
  {
    name: 'flat form: a heading over one box is the question of that box',
    html: `<form><h3>Work experience</h3>${text('Company', 'e1')}${text('Title', 't1')}<h3>Education</h3><div><select name="ed"><option value="">Select</option><option>High School</option><option>Bachelor's Degree</option><option>Master's Degree</option></select></div><h3>Phone</h3><div><input name="ph" type="tel"></div></form>`,
    see: [{ section: 'experience', key: 'experience.company' }, { section: 'experience', key: 'experience.title' }, { section: null, label: 'Education' }, { section: null, label: 'Phone', key: 'personal.phone' }],
  },
  {
    name: 'Paycor: titles in bold, each in a block of its own, open and end the parts of the form',
    html: [['Education History', text('School Name') + text('Major / Area of Study') + text('Start Date') + text('End Date')], ['Employment Type', `<div><label for="et">Which type of employment are you interested in?</label><select id="et"><option value="">Select</option><option>Full-Time</option></select></div>`],
      ['Prior Employment at Halden Grid', `<div><label for="wh">Have you worked for Halden Grid before?</label><select id="wh"><option value="">Select</option><option>Yes</option><option>No</option></select></div>${text('If you selected Yes, please give your position and dates of employment')}`],
      ['Employment History', text('Job Title') + text('Employer Name') + text('Start Date', 'js')], ['Direct Experience', text('How many years of direct experience do you have in this role?')], ['Anticipated Start Date', text('Start Date', 'as')]]
      .map(([t, fields]) => `<div class="sect"><hr></div><div class="sect"><dl><dd><div><input type="hidden"><p></p><div><b><div> ${t} </div></b></div><p></p></div></dd></dl></div><div class="sect"><dl><dd>${fields}</dd></dl></div>`).join(''),
    see: (list) => list.map((f) => f.section ?? '-').join(' ') === 'education education education education - - - experience experience experience - -' && list[3].key === 'education.endDate' && list.at(-1).key === 'prefs.earliestStart',
  },
  {
    name: 'Paychex: a coloured bar with a title in bold opens a part of a table, the next bar ends it',
    html: `<table>${[['Employment History', ['Employer', 'Position Held', 'From (mm/yyyy)', 'Reason for Leaving']], ['References', ['Name', 'Relationship', 'Phone', 'Years Known']]].map(([t, cols]) => `<tr><td colspan="2"><font color="#FFF"><b>${t}</b></font></td></tr><tr><td colspan="2"><table border="1"><tr>${cols.map((c) => `<td><font size="1"><b>${c}</b></font></td>`).join('')}</tr>${[1, 2].map((n) => `<tr>${cols.map((c, i) => `<td><input type="text" name="${t[0]}${i}${n}"></td>`).join('')}</tr>`).join('')}</table></td></tr>`).join('')}
      <tr><td colspan="2"><font color="#FFF"><b>Questions</b></font></td></tr><tr><td>Today's Date:</td><td><input name="td"></td></tr></table>`,
    see: (list) => list.map((f) => `${f.section ?? '-'}:${f.label}`).join(' | ') === [...Array(2).fill(['experience:Employer', 'experience:Position Held', 'experience:From (mm/yyyy)', 'experience:Reason for Leaving']), ...Array(2).fill(['reference:Name', 'reference:Relationship', 'reference:Phone', 'reference:Years Known']), "-:Today's Date:"].flat().join(' | '),
  },
  {
    name: 'a table whose columns are named only once: at the top, or in the row below the boxes',
    html: `<table><tr><td></td><td>From</td><td>To</td></tr><tr><td>Monday</td><td><input name="m1"></td><td><input name="m2"></td></tr><tr><td>Tuesday</td><td><input name="t1"></td><td><input name="t2"></td></tr></table>
      <table><tr><td width="50%"><input name="l"></td><td><input name="f"></td></tr><tr><td>Last Name</td><td>First Name</td></tr><tr><td><input name="p"></td><td><input name="e"></td></tr><tr><td>Phone</td><td>Email</td></tr></table>
      <table><tr><td colspan="2">Your address</td><td>Contact</td></tr><tr><td>City</td><td>Zip code</td><td>Phone</td></tr><tr><td><input name="c"></td><td><input name="z"></td><td><input name="q"></td></tr></table>`,
    see: ['Monday From', 'Monday To', 'Tuesday From', 'Tuesday To', 'Last Name', 'First Name', 'Phone', 'Email', 'City', 'Zip code', 'Phone'].map((label) => ({ label })),
  },
  {
    name: 'a table that lays out labels and boxes side by side keeps the words in front of every box',
    html: `<table><tr><th>Name</th><th>Address</th><th>Contact</th><th>Other</th></tr><tr><td>First name</td><td><input name="f"></td><td>City</td><td><input name="c"></td></tr><tr><td>Which job do you want?</td><td colspan="3"><input name="j"></td></tr><tr><td>Phone: <input name="p"></td><td>Email: <input name="e"></td><td></td><td></td></tr></table>`,
    see: ['First name', 'City', 'Which job do you want?', 'Phone:', 'Email:'].map((label) => ({ label })),
  },
  {
    name: 'Squarespace: separators with a title between the boxes of one flat list',
    html: `<div class="field-list">${text('Email')}<div role="separator" class="form-item section"><div class="title">REFERENCES</div><div class="description">Please list two professional references</div></div><div><label for="rf">Name, Relationship, Company and Phone Number</label><textarea id="rf"></textarea></div>
      <div role="separator" class="form-item section"><div class="title">EMERGENCY CONTACT</div></div>${text('Name', 'sn')}${text('Relationship')}${text('Phone:', 'sp')}<div role="separator" class="form-item section"><div class="title">PREVIOUS EMPLOYMENT</div></div>${text('Company')}${text('Phone Number', 'cp')}${text('Address', 'ca')}${text('Job Title')}
      <div role="separator" class="form-item section"><div class="title">DISCLAIMER AND SIGNATURE</div><div class="description">I certify that my answers are true and complete.</div></div>${text('Signature')}${text('Date', 'sd')}</div>`,
    see: [{ section: null, key: 'personal.email' }, { kind: 'textarea' }, { section: 'emergency', plan: 'leave: someone else' }, { section: 'emergency' }, { section: 'emergency', plan: 'leave: someone else' }, { section: 'experience', key: 'experience.company' }, { section: 'experience', key: 'experience.other' }, { section: 'experience', key: 'experience.other' }, { section: 'experience', key: 'experience.title' }, { section: null, plan: 'leave: consent' }, { section: null }],
  },
  {
    name: 'Paperform: headings are plain paragraphs, every block of questions is a form of its own',
    html: [['Full Name', 'Email Address'], 'RELEVANT JOB EXPERIENCE', ['Please share a link to your LinkedIn Profile (if applicable)', 'Portfolio'], 'EMPLOYMENT REFERENCES', 'Please include two past or current employment references.', ['Name, Title, Company', 'Contact Email', 'Phone Number'], ['How did you hear about this position?'], 'CERTIFICATION', 'I certify that my answers are true and complete to the best of my knowledge.', 'Digital Signature', ['Name', 'Date']]
      .map((b, n) => (Array.isArray(b) ? `<figure><form>${b.map((q, i) => (q === 'Name' ? `<div><label for="p${n}${i}">${q}</label><textarea id="p${n}${i}"></textarea></div>` : text(q, `p${n}${i}`))).join('')}</form></figure>` : `<div class="__unstyled paragraph">${b}</div>`)).join(''),
    see: [{ key: 'personal.fullName' }, { key: 'personal.email' }, { key: 'links.linkedin' }, { key: 'links.portfolio' }, { section: 'reference', plan: 'leave: someone else' }, { section: 'reference', plan: 'leave: someone else' }, { section: 'reference', plan: 'leave: someone else' }, { label: 'How did you hear about this position?' }, { section: null, plan: 'leave: consent' }, { section: null }],
  },
  {
    name: 'a bold line is the label of the box after it, or a hint: no part of the form starts there',
    html: `<div><b>Work Experience</b><br><textarea name="we"></textarea><br><b>Education</b><br><input name="ed"><br><b>Phone number</b><br><input name="ph"></div>
      <div><p><b>Education</b></p><p>Tell us where you studied.</p><p><textarea name="e2"></textarea></p><p><b>First name</b></p><p><input name="fn"></p><p><b>Employment</b></p><p><input name="em"></p></div>
      <div><p><b>Note:</b> your employment history is on the next page.</p>${text('City')}${text('Zip code')}</div>`,
    see: (list) => list.length === 8 && list.every((f) => f.section === null) && list[2].key === 'personal.phone' && list[4].key === 'personal.firstName',
  },
  {
    name: 'Webflow, Formidable: the title of the whole form is no job',
    html: `<h1>Employment / Job Application</h1><form>${text('Full Name')}${text('Email')}${text('Phone')}<label for="wh2">Where did you hear about us?</label><select id="wh2"><option value="">Select</option><option>LinkedIn</option></select></form>
      <fieldset><legend>Employment</legend>${text('Name', 'n2')}${text('Email Address')}${text('Phone Number')}${radios('el', ['Yes', 'No'])}</fieldset>`,
    see: (list) => list.every((f) => f.section === null) && ['personal.fullName', 'personal.email', 'personal.phone', 'prefs.source', 'personal.fullName', 'personal.email', 'personal.phone'].every((k, i) => list[i].key === k),
  },
  {
    name: 'the heading "Employment" over the boxes of a job is one, also with the e-mail of the employer among them',
    html: `<fieldset><legend>Employment</legend>${text('Company Name')}${text('Job Title')}${text('Supervisor E-mail')}</fieldset><fieldset><legend>Employment</legend>${text('Name of employer')}${text('Email')}${text('Position')}</fieldset>`,
    see: (list) => list.every((f) => f.section === 'experience') && list[0].key === 'experience.company' && list[4].key === 'experience.other',
  },
  {
    name: 'Gravity Forms, Cognito Forms: the address of an employer or a referee stays with them',
    html: `<div><h3>Previous Employment</h3></div>${text('Employer Name')}<fieldset><legend>Company Address</legend>${text('Street Address')}${text('City')}${text('ZIP Code')}</fieldset><fieldset><legend>Company Address</legend>${text('Street Address', 's2')}${text('City', 'c2')}</fieldset><fieldset><legend>May we contact this employer for a reference?</legend>${radios('ct', ['Yes', 'No'])}</fieldset>
      <div><h2>References</h2><div><h3>Previous Employer:</h3>${text('Name', 'rn')}${text('Phone', 'rp')}<fieldset><legend>Company Address</legend>${text('Address Line 1')}${text('City', 'c3')}</fieldset></div></div>`,
    see: (list) => list.slice(0, 7).every((f) => f.section === 'experience') && ['address.line1', 'address.city', 'address.postalCode'].every((k) => !list.some((f) => f.key === k)) && list.slice(7).every((f) => f.section === 'reference' && f.plan === 'leave: someone else'),
  },
  {
    name: 'an address says itself whose it is, when no heading around it does',
    html: ['Address', 'Current Address', 'Company Address', 'Address of nearest relative', 'Mailing Address'].map((t, i) => `<fieldset><legend>${t}</legend>${text('Street Address', `s${i}`)}${text('ZIP Code', `z${i}`)}</fieldset>`).join(''),
    see: (list) => list.map((f) => f.key || f.plan).join(' ') === `${'address.line1 address.postalCode '.repeat(2)}experience.other experience.other leave: someone else leave: someone else address.line1 address.postalCode`,
  },
  {
    name: 'Wufoo: the number of the job stands in the label',
    html: `<ul><li><h3>Employment History</h3></li>${[1, 2].flatMap((n) => ['Company', 'Job Title', 'Reason for leaving?'].map((q) => `<li>${text(`Previous Employment ${n}- ${q}`, `w${n}${q[0]}`)}</li>`)).join('')}</ul>`,
    see: [1, 2].flatMap((n) => ['experience.company', 'experience.title', ''].map((key) => ({ section: 'experience', ordinal: n, key }))),
  },
  {
    name: 'Gravity Forms: the first box of a group is named after its own label and the title of the group, a cell of a table after its column and row',
    html: `<fieldset><legend id="g1">Full Name<span>(Required)</span></legend><span><input id="i3" aria-labelledby="l3 g1" aria-required="true"><label id="l3" for="i3">First</label></span><span><input id="i6" aria-required="true"><label for="i6">Last</label></span></fieldset>
      <fieldset><legend id="g5">Your Previous Employers</legend><div style="display:flex"><div id="h1">Employer</div><div id="h2">Dates of employment</div><div id="h3">Position(s)</div></div>${[1, 2].map((r) => `<div style="display:flex"><div><input aria-labelledby="h1 g5" aria-label="Employer, Row ${r}"></div><div><input aria-label="Dates of employment, Row ${r}"></div><div><input aria-label="Position(s), Row ${r}"></div></div>`).join('')}</fieldset>
      <fieldset><legend id="g7">Do you have any allergies?</legend><label id="l7" for="i7">Please describe</label><input id="i7" aria-labelledby="g7 l7"></fieldset>`,
    see: [{ label: 'First', key: 'personal.firstName', required: true }, { label: 'Last', key: 'personal.lastName' }, ...[1, 2].flatMap((ordinal) => [{ label: 'Employer', section: 'experience', ordinal, key: 'experience.company' }, { label: 'Dates of employment', ordinal }, { label: 'Position(s)', ordinal, key: 'experience.title' }]), { label: 'Do you have any allergies? Please describe' }],
  },
  {
    name: 'TriNet: a question about working rights stays one, whatever its box is called',
    html: `<div><label for="ce">Will you now or in the future require sponsorship for employment visa status?</label><select id="ce" name="applicant[citizen_employment]"><option value="">Select</option><option>Yes</option><option>No</option></select></div><div><label for="wt">Title</label><input id="wt" name="work_experience[title]"></div>`,
    see: [{ section: null, key: 'workAuth.sponsorship' }, { section: 'experience', key: 'experience.title' }],
  },
  {
    name: 'Paycor: Yes and No are two <div onclick>, without a role; nothing else that only can be clicked is a question',
    html: `${['Are you 18 years of age or older?', 'Are you willing to work overnight shifts?'].map((q, i) => `<div class="wrap"><div>${q}</div><div><div id="y${i}" onclick="choose(this)">Yes</div></div><div><div id="n${i}" onclick="choose(this)">No</div></div></div>`).join('')}
      <div><h3>Questions about the job</h3><div onclick="open(this)">Is it remote?</div><p>No</p><div onclick="open(this)">Is there a bonus?</div><p>Yes</p></div>
      <div><span onclick="tab(1)">Yes</span><span onclick="tab(2)">No</span><span onclick="tab(3)">All answers</span></div><div onclick="save()">Continue</div>`,
    see: [{ kind: 'radio', label: 'Are you 18 years of age or older?', options: ['Yes', 'No'], key: 'prefs.over18' }, { kind: 'radio', label: 'Are you willing to work overnight shifts?', options: ['Yes', 'No'] }],
  },
  {
    name: 'Paychex: "$ [ ] per [list]": neither "$" nor "per" is a question, and a list of nothing but periods is the unit of the box in front',
    html: `<table><tr><td>Desired Pay</td><td>$ <input name="pay" size="8"> per <select name="per"><option value="">--</option><option>Hour</option><option>Week</option><option>Year</option></select></td></tr>
      <tr><td>Notice period</td><td><input type="number" name="n"> <select name="unit"><option value="">Select</option><option>days</option><option>weeks</option><option>months</option></select></td></tr></table>
      <div><label for="s">Desired salary</label><input id="s"><select aria-label="Period"><option>per hour</option><option>per year</option></select></div>
      <div><label for="z">Shift</label><select id="z"><option value="">--</option><option>Day</option><option>Week</option></select></div><div><p>How long have you lived here?</p><div><select><option value="">--</option><option>Weeks</option><option>Months</option></select></div></div>`,
    see: [
      { kind: 'text', label: 'Desired Pay', key: 'prefs.salary' }, { kind: 'select', label: 'Desired Pay (unit)', key: 'prefs.salaryPeriod' }, { kind: 'text', label: 'Notice period', key: 'prefs.notice' }, { kind: 'select', label: 'Notice period (unit)', key: 'prefs.noticeUnit' },
      { kind: 'text', label: 'Desired salary', key: 'prefs.salary' }, { kind: 'select', label: 'Desired salary (unit)', key: 'prefs.salaryPeriod' }, { kind: 'select', label: 'Shift' }, { kind: 'select', label: 'How long have you lived here?' },
    ],
  },
  {
    name: 'below the last job and without a heading in between: "Are you authorized …?" is about the applicant, "Phone" and "Salary" are not',
    html: `<div><h3>Employment History</h3>${text('Employer', 'e')}${text('Job Title', 't')}${text('Phone', 'p')}${text('Salary', 's')}<fieldset><legend>Did this employer sponsor your visa?</legend>${radios('v', ['Yes', 'No'])}</fieldset>
      <fieldset><legend>Are you legally authorized to work in the United States?</legend>${radios('a', ['Yes', 'No'])}</fieldset><fieldset><legend>Will you now or in the future require sponsorship for a visa?</legend>${radios('r', ['Yes', 'No'])}</fieldset>${text('Desired Salary', 'd')}${text('How did you hear about this position?', 'h')}${text('Notice period', 'n')}</div>`,
    see: ['experience.company', 'experience.title', 'experience.other', 'experience.other', 'experience.other', 'workAuth.authorized', 'workAuth.sponsorship', 'prefs.salary', 'prefs.source', 'prefs.notice'].map((key) => ({ key })),
  },
  {
    name: 'a table with a heading row for every part',
    html: `<table><tr><td colspan="2"><h3>Education</h3></td></tr><tr><td><label for="s">Institution</label></td><td><input id="s"></td></tr><tr><td><label for="m">Major</label></td><td><input id="m"></td></tr><tr><td colspan="2"><h3>Contact details</h3></td></tr><tr><td><label for="p">Phone</label></td><td><input id="p"></td></tr><tr><td><label for="c">City</label></td><td><input id="c"></td></tr></table>`,
    see: [{ section: 'education', key: 'education.school' }, { section: 'education', key: 'education.fieldOfStudy' }, { section: null, key: 'personal.phone' }, { section: null, key: 'address.city' }],
  },
  {
    name: 'a long job advertisement above the form names no part of it',
    html: `<div><div><h2>About the job</h2><p>We are looking for somebody who likes numbers.</p><h2>Your experience</h2><ul><li>Five years with SQL and a lot of patience with spreadsheets that nobody owns any more.</li></ul></div><form>${text('First name', 'fn')}${text('City', 'ci')}</form></div>`,
    see: [{ section: null, key: 'personal.firstName' }, { section: null, key: 'address.city' }],
  },
  {
    name: 'Trakstar: a name that spells out the question says nothing about the section',
    html: `<form>${text('Do you have professional experience with Databricks?', 'do_you_have_professional_experience_with_databricks_if_yes_approximately_how_long')}${text('City', 'city')}</form>`,
    see: [{ section: null }, { section: null }],
  },
  {
    name: 'SmartRecruiters: the editor of a school, named only by data-test, without any heading',
    html: `<div class="form-section" data-test="education"><b>Education</b><div data-test="education-edit-form">${'<div>'.repeat(20)}<label for="n">Institution</label><input id="n">${'</div>'.repeat(20)}<label for="m">Major</label><input id="m"><label for="p">School location</label><input id="p"></div></div>`,
    see: [{ label: 'Institution', section: 'education', key: 'education.school' }, { label: 'Major', section: 'education', key: 'education.fieldOfStudy' }, { label: 'School location', section: 'education', key: 'education.location' }],
  },
  {
    name: 'an entry that only the name of its web component explains',
    html: `<oc-experience-entry style="display:block"><oc-experience-edit-form style="display:block">${'<div>'.repeat(20)}<label for="n">Title</label><input id="n">${'</div>'.repeat(20)}<label for="c">Company</label><input id="c"></oc-experience-edit-form></oc-experience-entry>`,
    see: [{ label: 'Title', section: 'experience', key: 'experience.title' }, { label: 'Company', section: 'experience', key: 'experience.company' }],
  },
  {
    name: 'SmartRecruiters: the heading is many wrappers away',
    html: `<div><h2>Experience</h2><div class="experience-edit-form">${'<div>'.repeat(20)}<label for="t">Title</label><input id="t">${'</div>'.repeat(20)}<div><label for="o">Office location</label><input id="o"></div></div></div><div><h2>On the web</h2><div>${text('LinkedIn', 'li')}${text('Website', 'we')}</div></div>`,
    see: [{ label: 'Title', section: 'experience', key: 'experience.title' }, { label: 'Office location', section: 'experience', key: 'experience.location' }, { section: null, key: 'links.linkedin' }, { section: null }],
  },
  {
    name: 'Breezy: a link that adds an entry is not a label',
    html: `<div><div><h3>Education</h3><ul><li><div><input placeholder="School" ng-model="candidateSchool.school_name"></div><div><input placeholder="Field of Study" ng-model="candidateSchool.field_of_study"></div></li></ul><a href="#"><i></i><span>Add Education</span></a></div><div><h3>Experience Summary</h3><textarea name="cSummary" ng-model="candidate.summary"></textarea></div></div>`,
    see: [{ label: 'School', section: 'education', key: 'education.school' }, { label: 'Field of Study', section: 'education', key: 'education.fieldOfStudy' }, { kind: 'textarea', label: 'Experience Summary' }],
  },
  {
    name: 'Jotform: a table of references is about other people',
    html: `<table><tbody>${['Name', 'Title', 'Relationship', 'Email', 'Phone Number'].map((l, i) => `<tr><th><label for="input${i}">${l}</label></th><td><input type="text" id="input${i}"></td></tr>`).join('')}</tbody></table>`,
    see: Array.from({ length: 5 }, () => ({ section: 'reference', key: '' })),
  },

  // ── Signing is the applicant's own act ──────────────────────────────────
  {
    name: 'Jotform: the message of the star stands inside the label',
    html: `<div role="group"><label for="group_1" id="label_1"><span role="heading" aria-level="2">Full Name</span><span class="jfRequiredStar">* <span class="jfRequiredStar-message">This field is required.</span></span></label>${[['first', 'First Name'], ['last', 'Last Name']].map(([k, t]) => `<div class="jfField"><input type="text" id="${k}_1" name="q1_fullName[${k}]" required aria-labelledby="label_1 sublabel_${k}_1"><label for="${k}_1" id="sublabel_${k}_1">${t}</label></div>`).join('')}</div>`,
    see: [{ kind: 'text', label: 'Full Name* First Name', key: 'personal.firstName', required: true }, { kind: 'text', label: 'Full Name* Last Name', key: 'personal.lastName' }],
  },
  {
    name: 'Dayforce: a list nobody types into is no calendar, whatever words its question has',
    html: `<div><label for="edu">What is the highest level of education you have completed?</label><div class="ant-select ant-select-single"><div class="ant-select-selector"><span class="ant-select-selection-search"><input id="edu" type="search" role="combobox" readonly unselectable="on" aria-haspopup="listbox" aria-expanded="false" autocomplete="off" value=""></span><span class="ant-select-selection-placeholder">Select</span></div></div></div>`,
    see: [{ kind: 'combobox', label: /^What is the highest level/, value: '' }],
  },
  {
    name: 'a box nobody types into, "to" and "from" inside a longer question',
    html: `<div><label for="w">Which office would you like to work from?</label><input id="w" type="text" readonly placeholder="Select an office"></div><div><label for="t">To</label><input id="t" type="text" readonly></div><div><label for="e">Date of completion of your degree</label><input id="e" type="text" readonly></div>`,
    see: [{ kind: 'combobox', label: /^Which office/ }, { kind: 'calendar', label: 'To' }, { kind: 'calendar', label: /^Date of completion/ }],
  },
  {
    name: 'Taleo: "Not specified" at the top of a list is what it shows before anybody answers',
    html: `<div><label for="c">Country</label><select id="c"><option value="-1000">Not specified</option><option value="1">Canada</option><option value="2">United States</option></select></div>
      <div><label for="s">Work status</label><select id="s"><option value="0">- None Selected -</option><option value="1">Citizen</option></select></div>
      <div><label for="g">Gender</label><select id="g"><option value="">Select</option><option value="f">Female</option><option value="n" selected>Not specified</option></select></div>`,
    see: [{ kind: 'select', label: 'Country', value: '' }, { kind: 'select', label: 'Work status', value: '' }, { kind: 'select', label: 'Gender', value: 'Not specified' }],
  },
  {
    name: 'Taleo: full name under "By typing your name below you confirm…"',
    html: `<div><h1>eSignature</h1><div><p>By typing your name below you confirm that the information in this application is true and complete.</p><div><span>*</span><label for="sig"><span>Full Name</span></label><span ${sr}>. Required</span><input id="sig" type="text" name="dv_cs_esignature_FullName" aria-label=". Required"></div></div></div>`,
    see: [{ kind: 'text', key: '' }],
  },
  {
    name: 'JazzHR: name and date of the disability form',
    html: `<div><h3>Voluntary Self-Identification of Disability</h3><table><tr><td><label for="s">Name<input type="text" id="s" name="resumator-eeoc_disability_signature-value"></label></td><td><label for="d">Date<input type="text" id="d" name="resumator-eeoc_disability_date-value" maxlength="10"></label></td></tr></table></div>`,
    see: [{ label: 'Name', key: '' }, { label: 'Date', key: '' }],
  },

  {
    name: 'signature: the note stands over the whole block, not beside the box (Oracle)',
    html: `<div class="block"><div class="head"><h2 aria-label="E-Signature">E-Signature</h2><p>By typing your name below you confirm that everything in this application is true and complete.</p></div><div class="row"><label for="os">Full Name<span> *</span></label><div><input id="os" type="text" name="fullName"></div></div></div>
      <div class="block"><div class="head"><h2>Contact</h2><p>We use this to get in touch with you.</p></div><div class="row"><label for="on">Full Name</label><div><input id="on" type="text" name="name2"></div></div></div>`,
    see: [{ kind: 'text', label: /^Full Name/, key: '' }, { kind: 'text', label: 'Full Name', key: 'personal.fullName' }],
  },
  {
    name: 'signature: name and date in one block under the sentence that says what they mean',
    html: `<div><p>I certify under penalty of perjury that my answers are correct.</p><div><div><label for="pn">Name</label><input id="pn" type="text"></div><div><label for="pd">Date</label><input id="pd" type="text" placeholder="MM/DD/YYYY"></div></div></div>`,
    see: [{ label: 'Name', key: '' }, { label: 'Date', key: '' }],
  },

  // ── Marks and hints around a question ───────────────────────────────────
  {
    name: 'JOIN: "You can select multiple options" is a hint, the heading above it asks',
    html: ['You can select multiple options', 'Du kannst mehrere Optionen auswählen', 'Mehrfachauswahl möglich', 'Choose as many as you like', 'Select up to 3 options', 'Pick one of the following options:'].map((hint, n) => `<main><div><h2>Which of these languages do you speak fluently (${n})?</h2><div><p>${hint}</p><div>${['German', 'English'].map((o, i) => `<div><div role="checkbox" aria-checked="false" tabindex="0"><div><p>${'ab'[i]}</p></div><p>${o}</p></div></div>`).join('')}</div></div></div></main>`).join(''),
    see: [0, 1, 2, 3, 4, 5].map((n) => ({ kind: 'checkbox-group', label: `Which of these languages do you speak fluently (${n})?`, options: ['German', 'English'] })),
  },
  {
    name: 'Teamtailor: a star for the eye and "Required" for screen readers behind the question',
    html: `<label for="t1">What are your relevant skills for this position?<sup aria-hidden="true">*</sup><span ${sr}>Required</span></label><textarea id="t1"></textarea>
      <fieldset><legend> <span style="display:block">Have you ever worked in a startup?<sup aria-hidden="true">*</sup><span ${sr}>Required</span></span></legend>${radios('t2', ['Yes', 'No'])}</fieldset>
      <fieldset><legend><span>Visa Sponsorship Required?</span></legend>${radios('t3', ['Yes', 'No'])}</fieldset>
      <label for="t4">Years of experience required</label><input id="t4" type="text">
      <label for="t5">City (required)</label><input id="t5" type="text">`,
    see: [{ label: /^What are your relevant skills for this position\?\*?$/, required: true, plan: 'leave: essay' }, { label: /^Have you ever worked in a startup\?\*?$/, required: true }, { label: 'Visa Sponsorship Required?', required: false }, { label: 'Years of experience required', required: false }, { label: /^City/, required: true, key: 'address.city' }],
  },
  {
    name: 'Interfolio: "required" at the end of a name for screen readers is no word of the question, when the same name stands there without it',
    html: [['Current Position/Title'], ['Current Institution'], ['Visa sponsorship'], ['Is a work permit required'], ['Salary', 'Salary required']].map(([t, seen = t], i) => `<div><label ${sr} id="n${i}"> ${t} required </label><label aria-hidden="true"><span> ${seen} <span aria-hidden="true">*</span></span></label><input aria-labelledby="n${i}" id="q${i}" name="q${i}"></div>`).join('')
      + `<div><input name="first" placeholder="First name" aria-label="First name required"></div><div><label for="last">Overtime required</label><input id="last" name="ot"></div>`,
    see: [
      { label: 'Current Position/Title', required: true, key: 'experience.title' }, { label: 'Current Institution', required: true, key: 'education.now' }, { label: 'Visa sponsorship', required: true }, { label: 'Is a work permit required', required: true },
      { label: 'Salary required', required: true }, { label: 'First name', required: true, key: 'personal.firstName' }, { label: 'Overtime required', required: false },
    ],
  },
  {
    name: 'Interfolio: a name for screen readers that only repeats the example in the box is no name',
    html: `<div><h2>Education</h2><div><label>Receiving Institution *</label><span><input name="school" aria-label="Ex. Interfolio University" placeholder="Ex. Interfolio University" ng-model="application.education.attrs.highest_degree_school"></span></div></div>
      <div><h2>Contact</h2><div><input name="first" aria-label="Enter your first name" placeholder="Enter your first name"></div><div><p>Tell us where to find you</p><input name="mail" aria-label="Email" placeholder="Email"></div></div>`,
    see: [{ label: /^Receiving Institution/, section: 'education', key: 'education.school' }, { label: 'Enter your first name', section: null, key: 'personal.firstName' }, { label: 'Email', key: 'personal.email' }],
  },
  {
    name: 'what stands behind "degree" is what is asked, and the school of today is not the one that is over',
    html: ['Highest Degree Institution', 'Name of degree granting institution', 'Highest Degree Date', 'Date degree awarded', 'Highest Degree Field', 'Highest Degree Earned', 'Degree', 'Current University', 'Most Recent School'].map((t, i) => text(t, `d${i}`)).join(''),
    see: ['education.school', 'education.school', 'education.graduation', 'education.graduation', 'education.fieldOfStudy', 'education.highestDegree', 'education.degree', 'education.now', 'education.school'].map((key) => ({ kind: 'text', key })),
  },
  {
    name: 'Microsoft Forms: number, kind and "Required to answer" are marks around the question',
    html: `<style>[data-automation-id=requiredStar]::after{content:" *"}</style>${[['Are you authorized to work in the United States?', 'Single choice. ', '<span role="note" aria-label="Required to answer" data-automation-id="requiredStar"></span>'], ['Do you have a disability?', 'Single choice. ', '']].map(([q, info, star], n) => `<div data-automation-id="questionItem"><div id="Q${n}"><div><span><span aria-level="2" role="heading"><span data-automation-id="questionOrdinal">${n + 8}.</span><span class="text-format-content ">${q}</span>${star}</span><span><span id="I${n}" aria-hidden="true">${info}</span></span></span></div></div><div><div role="radiogroup" aria-labelledby="Q${n} I${n}">${radios(`m${n}`, ['Yes', 'No'])}</div></div></div>`).join('')}
      <div data-automation-id="questionItem"><div id="Q7"><div><span><span aria-level="2" role="heading"><span>10.</span><span>What is your notice period?</span><span aria-hidden="true" data-automation-id="requiredStar"></span></span><span><span id="I7" aria-hidden="true">Single line text. </span></span></span></div></div><div><span><input aria-label="Single line text" aria-labelledby="Q7 I7" placeholder="Enter your answer"></span></div></div>`,
    see: [{ kind: 'radio', label: 'Are you authorized to work in the United States?', required: true, key: 'workAuth.authorized' }, { kind: 'radio', label: 'Do you have a disability?', required: false }, { kind: 'text', label: 'What is your notice period?', required: true, key: 'prefs.notice' }],
  },
  {
    name: 'a star that only the stylesheet draws',
    html: `<style>.need::after{content:" *";color:red}.lead::before{content:"* "}.quote::after{content:"›"}</style><div><label class="need" for="c1">City</label><input id="c1"></div><div><label class="lead" for="c2">State</label><input id="c2"></div><div><label class="quote" for="c3">Country</label><input id="c3"></div><fieldset><legend class="need">Are you at least 18 years old?</legend>${radios('c4', ['Yes', 'No'])}</fieldset><div><label for="c5">ZIP<abbr title="required"></abbr></label><input id="c5"></div>`,
    see: [{ label: 'City', required: true }, { label: 'State', required: true }, { label: 'Country', required: false }, { label: /^Are you at least 18/, required: true }, { label: 'ZIP', required: true }],
  },
  {
    name: 'the message of the site is no part of the name: a second label for the box (jQuery Validation), or words inside the label',
    html: `<div><label for="e1">First name</label><input id="e1"><label id="e1-error" class="error" for="e1">Please enter your name as in your passport.</label></div>
      <div><label for="e2">City <span class="field-error">Please enter the city you live in, not the state.</span></label><input id="e2"></div>
      <div><label class="error" for="e3">Last name</label><input id="e3" aria-invalid="true"></div>
      <div><label for="e4"><span class="is-invalid">Email</span></label><input id="e4"></div>`,
    see: [{ label: 'First name', key: 'personal.firstName', complaint: /^Please enter your name/ }, { label: 'City', key: 'address.city' }, { label: 'Last name', key: 'personal.lastName' }, { label: 'Email', key: 'personal.email' }],
  },
  {
    name: 'a counter or a badge behind the words of a label is no word of the question, and "Required" makes it one',
    html: ['0/50', 'Optional', 'New', 'i', 'Required', 'Mandatory'].map((badge, i) => `<div><label for="b${i}">Current company<span style="margin-left:4px">${badge}</span></label><input id="b${i}"></div>`).join('')
      + `<div><div>First name<span style="padding-left:6px">0/50</span></div><input></div><div><div>City <b>Required</b></div><input></div>
        <div><label for="b8"><span>24/7 on-call duty: does that suit you?</span> <span>*</span></label><input id="b8"></div><label><input type="checkbox"><span>New</span></label>`,
    see: [...[false, false, false, false, true, true].map((required) => ({ label: /^Current company(?: \*)?$/, required, key: 'experience.company' })), { label: 'First name', key: 'personal.firstName', required: false }, { label: /^City(?: \*)?$/, key: 'address.city', required: true },
      { label: '24/7 on-call duty: does that suit you? *', required: true }, { kind: 'checkbox', label: 'New' }],
  },
  {
    name: 'Cognito Forms: a title that only says "Yes/No" is not the question, the heading above it is',
    html: `<section><h3>Are you eligible to work in the United States?</h3><div class="cog-field"><fieldset><legend>Yes/&#8203;No</legend>${radios('eligible', ['Yes', 'No'])}</fieldset></div></section>`,
    see: [{ kind: 'radio', label: 'Are you eligible to work in the United States?', key: 'workAuth.authorized' }],
  },
  {
    name: 'USA Staffing: the number of a question is not the question',
    html: `<fieldset>${[['10.', 'Builds charts and dashboards from large sets of data.', ['A- I have no experience.', 'E- I am an expert.']], ['11.', 'What is the highest level of education you have completed?', ["Bachelor's degree", "Master's degree"]]].map(([n, q, all]) => `<div><div style="display:flex"><div><span class="required"></span> ${n}</div><div>${q}</div></div><div>${radios(`q${n}`, all)}</div></div>`).join('')}</fieldset>
      <div><h4>Question 3</h4><p>How did you hear about us?</p><select name="s"><option value="">Select</option><option>LinkedIn</option></select></div><div><label for="n4">4)</label><p>Describe a project you are proud of.</p><textarea id="n4"></textarea></div>`,
    see: [{ kind: 'radio', label: 'Builds charts and dashboards from large sets of data.' }, { kind: 'radio', label: /^What is the highest level/, key: 'education.highestDegree' }, { kind: 'select', label: 'How did you hear about us?', key: 'prefs.source' }, { kind: 'textarea', label: 'Describe a project you are proud of.' }],
  },
  {
    name: 'a number that a list shows is still its answer',
    html: `<div><label id="y">Years of experience</label><div role="combobox" tabindex="0" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="y" style="width:200px"><span>10</span></div></div>`,
    see: [{ kind: 'listbox', label: 'Years of experience', value: '10' }],
  },
  {
    name: 'a conversation: the box answers the last message, not the first question of all',
    html: `<div><div class="chatbot_MessageContainer"><ul><li><div><span>Hi Jordan, thank you for showing interest.</span></div></li><li><div><span>What is your notice period?</span></div></li><li><div><span>1 Month</span></div></li><li><div><span>How many years of experience do you have in Python?</span></div></li></ul></div><div class="footer"><div contenteditable="true" data-placeholder="Type message here..." style="min-height:20px"></div></div></div>
      <div><div role="log"><div>What is your first name?</div><div>Jo</div><div>Great. Tell me your phone number.</div></div><div><input type="text" placeholder="Type a message"></div></div>`,
    see: [{ label: 'How many years of experience do you have in Python?' }, { label: 'Great. Tell me your phone number.' }],
  },
  {
    name: 'a second question that only explains the first one doesn\'t take its place',
    html: `<div><p>Are you legally authorized to work in the United States?</p><p>Do you have to show proof? Yes, on your first day.</p><p>Not sure?</p><div>${radios('w', ['Yes', 'No'])}</div></div>`,
    see: [{ kind: 'radio', label: 'Are you legally authorized to work in the United States?', key: 'workAuth.authorized' }],
  },
  {
    name: 'BambooHR: the name of the uploaded file is no name for the box',
    html: muiFile('Resume*', 'resume').replace('No file selected', 'Jordan_Testwell_Resume.pdf') + muiFile('Cover Letter', 'cover').replace('No file selected', 'letter final (2).docx (34.5 KB)'),
    see: [{ kind: 'file', label: 'Resume*' }, { kind: 'file', label: 'Cover Letter' }],
  },
  {
    name: 'Jobvite: an icon that calls itself a radio button stands beside the real one',
    html: `<fieldset><legend>Are you Hispanic or Latino?</legend>${['Yes', 'No'].map((o, i) => `<label for="jr${i}" tabindex="-1"><i tabindex="0" role="radio" aria-selected="false" style="display:inline-block;width:14px;height:14px"></i> <input id="jr${i}" name="jq9" type="radio" value="${o}"> ${o} </label>`).join('')}</fieldset>
      <fieldset><legend>Which tools do you use?</legend>${['SQL', 'Python'].map((o) => `<label tabindex="-1"><i tabindex="0" role="checkbox" aria-checked="" style="display:inline-block;width:14px;height:14px"></i> <input name="jq10" type="checkbox"> ${o} </label>`).join('')}</fieldset>`,
    see: [{ kind: 'radio', label: 'Are you Hispanic or Latino?', options: ['Yes', 'No'], value: '' }, { kind: 'checkbox-group', label: 'Which tools do you use?', options: ['SQL', 'Python'] }],
  },
  {
    name: 'Typeform: a button that says "Type or select an option" is an empty list',
    html: `<div><h1>How did you hear about us?</h1><div><button type="button" data-qa="combobox-trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="radix-1" data-state="closed"><div><span>Type or select an option</span></div></button></div></div>
      <div><h1>Share the job</h1><div><button type="button" aria-haspopup="dialog" aria-expanded="false">Share this job</button></div></div>`,
    see: [{ kind: 'listbox', label: 'How did you hear about us?', value: '', key: 'prefs.source' }],
  },

  // ── What is not part of the application ─────────────────────────────────
  {
    name: 'LinkedIn: only the questions of the open application dialog',
    html: `<header><nav><a href="#">Home</a></nav><input type="text" placeholder="Search"></header><main><h1>Data Analyst</h1></main><aside><input type="text" placeholder="Search messages" aria-label="Search messages"><div contenteditable="true" role="textbox" aria-label="Write a message…" style="width:200px;height:40px"></div></aside><div role="dialog" aria-modal="true" aria-label="Apply to Acme" style="position:fixed;inset:40px;background:#fff"><form>${text('First name', 'fn')}${text('Mobile phone number', 'ph')}</form></div>`,
    see: [{ label: 'First name' }, { label: 'Mobile phone number' }],
  },
  {
    name: 'LinkedIn: every radio button carries the question as its own name, the choice is only a text beside it',
    html: `<div><p>Are you legally authorized to work in the United States?*</p><div><fieldset role="radiogroup"><div>${['No', 'Yes'].map((o, i) => `<div><input id="r${i}" type="radio" name="radio-group-1" aria-label="Are you legally authorized to work in the United States?"><label for="r${i}"></label><div><p>${o}</p></div></div>`).join('')}</div></fieldset></div></div>`,
    see: [{ kind: 'radio', label: /^Are you legally authorized/, options: ['No', 'Yes'], key: 'workAuth.authorized' }],
  },
  {
    name: 'Indeed: "questions from the employer" are not about an earlier job',
    html: `<div><div><h1>Answer these questions from the employer</h1></div><div>${text('How many years of professional experience do you have?', 'q1')}<fieldset><legend>Are you authorized to work in the United States?</legend>${radios('q2', ['Yes', 'No'])}</fieldset>${text('What are your salary expectations?', 'q3')}</div></div>`,
    see: [{ section: null, key: 'experience.totalYears' }, { section: null, key: 'workAuth.authorized' }, { section: null, key: 'prefs.salary' }],
  },
  {
    name: 'a cookie window in front doesn\'t hide the form',
    html: `<main><form>${text('First name', 'fn')}${text('Email', 'em')}</form></main><div role="dialog" aria-modal="true" style="position:fixed;inset:60px;background:#fff"><h2>We value your privacy</h2>${check('a', 'Analytics')}${check('m', 'Marketing')}<button>Accept all</button></div>`,
    see: (list) => list.some((f) => f.label === 'First name') && list.some((f) => f.label === 'Email'),
  },
  {
    name: 'a calendar or list window in front doesn\'t hide the form',
    html: `<main><form>${text('First name', 'fn')}${text('Start date', 'sd')}</form></main><div role="dialog" aria-modal="true" style="position:absolute;top:120px;background:#fff"><select aria-label="Month"><option>January</option><option>February</option></select><select aria-label="Year"><option>2026</option><option>2027</option></select></div>`,
    see: (list) => list.some((f) => f.label === 'First name') && list.some((f) => f.label === 'Start date'),
  },
  // A code that was just sent to them: typing there sends it, and only they can read it.
  ...[['with a name for each', 'one-time-code', (i) => `aria-label="Please enter OTP character ${i + 1}"`], ['marked for codes only', 'one-time-code', () => ''], ['without any name', 'off', () => '']].map(([how, auto, named]) => ({
    name: `six boxes for one digit each are one question, for the applicant alone (${how})`,
    html: `${text('First name', 'fn')}<form><h2>Enter the code</h2><p>We sent it to your phone. It is valid for 10 minutes.</p><div style="display:flex">${Array.from({ length: 6 }, (_, i) => `<input type="tel" inputmode="numeric" maxlength="1" autocomplete="${auto}" ${named(i)} style="width:34px">`).join('')}</div><button type="button">Send it again</button></form>`,
    see: [{ label: 'First name' }, { plan: 'leave: private', key: '' }],
  })),
  {
    name: 'a box for a code is never a phone, e-mail or ZIP box, whatever its name says',
    html: ['Email code', 'Phone', 'ZIP code'].map((t, i) => `<div><label for="c${i}">${t}</label><input id="c${i}" type="${i === 1 ? 'tel' : 'text'}" inputmode="numeric" autocomplete="one-time-code"></div>`).join(''),
    see: [{ plan: 'leave: private' }, { plan: 'leave: private' }, { plan: 'leave: private' }],
  },
  {
    name: 'a site that marks all its boxes as codes, only to keep the browser out, is filled',
    html: ['First name', 'Phone', 'ZIP code', 'Verification code'].map((t, i) => `<div><label for="c${i}">${t}</label><input id="c${i}" type="${i === 1 ? 'tel' : 'text'}" autocomplete="one-time-code"></div>`).join(''),
    see: [{ key: 'personal.firstName' }, { key: 'personal.phone' }, { key: 'address.postalCode' }, { plan: 'leave: private' }],
  },
  {
    name: 'boxes for one character that ask different things stay questions of their own',
    html: `<div>${text('First name', 'fn')}<label for="mi">Middle initial</label><input id="mi" maxlength="1" size="1">${text('Last name', 'ln')}</div>
      <fieldset><legend>Rank these shifts from 1 to 4</legend>${['Day', 'Evening', 'Night', 'Weekend'].map((t, i) => `<div><label for="s${i}">${t}</label><input id="s${i}" maxlength="1"></div>`).join('')}</fieldset>`,
    see: [{ key: 'personal.firstName' }, { key: 'personal.middleName' }, { key: 'personal.lastName' }, { label: 'Day' }, { label: 'Evening' }, { label: 'Night' }, { label: 'Weekend' }],
  },
  ...Object.entries(SITES_OWN).flatMap(([what, html]) => [
    { name: `not of the application: ${what}`, html: `${html}<main><h1>Data Analyst</h1><form>${text('First name', 'fn')}${text('Email', 'em')}<button>Submit application</button></form></main>`, see: [{ label: 'First name' }, { label: 'Email' }] },
    what !== 'a country switch beside the form' && { name: `not of an application: ${what}, on a page without one`, html: `<main><h1>Data Analyst</h1><p>Keep our numbers right.</p><button type="button">Apply</button></main>${html}`, see: [] }, // that one could be the first question of an application
  ].filter(Boolean)),
  {
    name: 'not of the application: the sign-in boxes above it, in one form with everything else',
    html: `<form><div class="top">${field('Username (email)', 'type="text" autocomplete="username"')}${field('Password', 'type="password"')}${check('st', 'Stay signed in')}<input type="submit" value="Log in"></div>${text('First name', 'fn')}${text('Email', 'em')}<input type="submit" value="Apply"></form>`,
    see: [{ label: 'First name' }, { label: 'Email' }],
  },
  ...Object.entries(OF_THE_FORM).map(([what, [html, labels]]) => ({ name: `of the application: ${what}`, html, see: labels ? labels.map((label) => ({ label })) : (list) => list.length === 1 && list[0].kind === 'radio' })),
  ...Object.entries(HIDDEN).map(([how, hide]) => ({ name: `nobody sees it: ${how}`, html: `<form>${text('First name', 'fn')}${hide(everyKind)}</form>`, see: [{ label: 'First name' }] })),
  ...Object.entries(HIDDEN_BOXES).map(([how, style]) => ({ name: `nobody sees it: ${how}`, html: `<form>${text('First name', 'fn')}<label>Phone number <input name="ph" style="${style}"></label></form>`, see: [{ label: 'First name' }] })),
  { name: 'nobody sees it: under something solid', html: `<form>${text('First name', 'fn')}<div style="position:relative;height:90px"><div style="position:absolute;inset:0">${text('Phone number', 'ph')}</div><div style="position:absolute;inset:0;background:#fff">We never share your data.</div></div></form>`, see: [{ label: 'First name' }] },
  { name: 'nobody sees it: a list box that draws nothing', html: `<form>${text('First name', 'fn')}<label>City <input role="combobox" aria-autocomplete="list" name="ci" style="opacity:0"></label></form>`, see: [{ label: 'First name' }] },
  { name: 'nobody sees it: a list beside the page', html: `<form>${text('First name', 'fn')}<label>City <input aria-autocomplete="list" name="ci" style="position:absolute;left:-9999px"></label></form>`, see: [{ label: 'First name' }] },
  ...Object.entries(SEEN).map(([where, html]) => ({ name: `can be seen: ${where}`, html: [].concat(html)[0], js: [].concat(html)[1], see: (list) => list.length === 1 && list[0].label === 'Phone number' })),
  {
    name: 'can be seen: drawn buttons and lists whose real ones are laid invisibly over them',
    html: `<form><fieldset><legend>Gender</legend>${drawnRadio('ge', ['Male', 'Female'])}</fieldset>
      <div><label for="co">Country</label><div style="position:relative;border:1px solid #999;height:30px;width:200px"><span>Select…</span><select id="co" style="position:absolute;inset:0;opacity:0;width:100%"><option value="">Select…</option><option>United States</option><option>Canada</option></select></div></div>
      <div><label for="ci">City</label><div style="border:1px solid #999;width:200px;height:30px;display:flex"><div style="flex:1"><div>Austin</div><div style="width:2px;opacity:0"><input id="ci" role="combobox" aria-autocomplete="list" style="width:2px;opacity:0;border:0;padding:0"></div></div><svg width="12" height="12"></svg></div></div></form>`,
    see: [{ kind: 'radio', label: 'Gender', options: ['Male', 'Female'] }, { kind: 'select', label: 'Country' }, { kind: 'combobox', label: 'City', value: 'Austin' }],
  },
  {
    name: 'a file box out of sight belongs to the button that speaks of files, wherever the page keeps it',
    html: `<form>${text('First name', 'fn')}<p>Resume/CV</p><button type="button">Attach</button></form><div style="position:absolute;width:0;height:0;overflow:hidden"><input type="file"></div>`,
    see: (list) => list.length === 2 && list.some((f) => f.kind === 'file'),
  },
  ...Object.entries({
    'laid over a drawn button without an edge': `<div style="position:relative;overflow:hidden;width:300px;height:32px;background:#ddd"><div>Bewerbungsschreiben *</div><input type="file" style="position:absolute;right:0;top:0;height:100%;font-size:118px;opacity:0"></div>`,
    'opened by a link beside it': `<p>Resume from</p><div style="display:inline-block"><a href="#" onclick="return false">My Computer</a><div><input type="file" style="width:1px;height:1px;opacity:0;padding:0"></div></div>`,
    'opened by a button in the next cell of the table': `<table><tr><td><input type="file" style="display:none"><select aria-label="Kind of document"><option>Vælg</option><option>CV</option></select></td><td><input type="submit" value="Vælg fil"></td></tr></table>`,
  }).map(([how, html]) => ({ name: `can be used: a file box out of sight, ${how}`, html: `<form>${text('First name', 'fn')}${html}</form>`, see: (list) => list.some((f) => f.kind === 'file') })),
  {
    name: 'can be seen: a date whose boxes have no size, because the page writes the digits itself',
    html: `<form><fieldset><legend>Start date</legend><div style="border:1px solid;display:flex;width:90px">${[['Month', '03'], ['Year', '2027']].map(([name, value]) => `<div style="position:relative;width:${value.length * 9}px;height:16px"><div aria-hidden="true">${value}</div><input role="spinbutton" aria-label="${name}" aria-valuenow="${value}" value="${value}" style="position:absolute;z-index:-1000;width:0;height:0;padding:0;border:0"></div>`).join('')}</div></fieldset></form>`,
    see: [{ kind: 'date', label: 'Start date', value: '2027-03' }],
  },
  {
    name: 'Paycom: the page inside an editor is the editor',
    js: `const f = document.querySelector('iframe'); await new Promise((r) => (f.contentDocument?.body?.isContentEditable ? r() : f.addEventListener('load', r, { once: true }))); await new Promise((r) => setTimeout(r, 50));`,
    html: `<div><label id="l">Tell us about yourself</label><div><iframe title="Rich Text Editor" style="width:300px;height:80px" srcdoc="<html><body contenteditable='true'><p><br></p></body></html>"></iframe></div></div>`,
    see: [{ kind: 'textarea', label: 'Tell us about yourself', value: '' }],
  },

  {
    name: 'Workable: the real tick box lies inside the drawn one, and both inside the label',
    html: `<label data-checked="false"><div role="checkbox" aria-checked="false" aria-labelledby="t1" tabindex="0" id="c1" style="display:inline-block;width:20px;height:20px;position:relative"><input type="checkbox" tabindex="-1" aria-hidden="true" name="c1" style="position:absolute;inset:0;opacity:0"></div><span id="t1">I currently work here</span></label>
      <label><div role="checkbox" aria-checked="true" aria-labelledby="t2" tabindex="0" id="c2" style="display:inline-block;width:20px;height:20px"></div><span id="t2">I agree to the terms</span></label>`,
    see: [{ kind: 'checkbox', label: 'I currently work here' }, { kind: 'checkbox', label: 'I agree to the terms', value: /./ }],
  },

  // ── The name shown to the applicant ─────────────────────────────────────
  {
    name: 'Comeet: "Portfolio" and "Attach Portfolio" on one upload are one name',
    html: `<div class="form-group"><label for="pf" class="control-label"> Portfolio  </label><div><input id="pf" type="file" aria-label="Attach Portfolio"><label class="clickableLink" for="pf">Attach Portfolio</label></div></div>
      <div class="form-group"><label for="cv" class="control-label"> Resume <span class="required-asterisk">*</span> </label><div><input id="cv" type="file" required aria-label="Attach Resume"><label class="clickableLink" for="cv">Attach Resume</label></div></div>
      <div><label for="cl">Upload your cover letter</label><label for="cl">Cover letter</label><input id="cl" type="file"></div>
      <div><label for="ot">Upload a file</label><input id="ot" type="file"></div>`,
    see: [{ label: 'Portfolio' }, { label: /^Resume ?\*?$/, required: true, key: 'documents.resume' }, { label: 'Cover letter' }, { label: 'Upload a file' }],
  },
  {
    name: 'Workable: two labels that differ only in their star are said once',
    html: `<div><label for="a"><span>Address</span></label><label for="a"><span aria-hidden="true">*</span>Address</label><input id="a"></div>
      <div><span id="p1">Phone</span><span id="p2">Phone *</span><input aria-labelledby="p1 p2"></div>`,
    see: [{ label: 'Address', required: true }, { label: /^Phone ?\*?$/, required: true }],
  },
  {
    name: 'SuccessFactors: a star in front of the name is a required mark, not part of the name',
    html: `<div><label for="a"><span>*</span> First Name:</label><input id="a"></div><div><label for="b">First name of a colleague here</label><input id="b"></div><p>* Required fields</p>`,
    see: [{ label: 'First Name:', required: true }, { label: 'First name of a colleague here', required: false }],
  },
  {
    name: 'Jotform: the name of a row and the same name under its box are said once',
    html: `<ul><li><label for="p1">Phone Number<span>*</span></label><div><span><input id="p1" name="phone[area]"><label for="p1">Area Code</label></span><span><input id="p2" name="phone[number]" aria-labelledby="l p3"><label id="p3" for="p2">Phone Number</label></span></div><span id="l" hidden>Phone Number*</span></li></ul>`,
    see: (list) => /^Phone Number\*?$/.test(list[1]?.label),
  },
  {
    name: 'the words a picture falls back to are not part of the name',
    html: `<div><label for="a">Portfolio <svg width="12" height="12" viewBox="0 0 12 12"><title>Info</title><text>SVGs not supported by this browser.</text></svg></label><input id="a"></div>
      <div><span id="b1">City<svg width="12" height="12">SVGs not supported by this browser.</svg></span><input aria-labelledby="b1"></div>
      <div><label for="c" style="display:none">Email <svg width="12" height="12">SVGs not supported by this browser.</svg></label><input id="c"></div>`,
    see: [{ label: 'Portfolio' }, { label: 'City' }, { label: 'Email' }],
  },
  {
    name: 'Breezy: an error text that isn\'t shown never names the box after it',
    html: `<div><h3>Phone Number*</h3><div><input name="cPhoneNumber" placeholder="Phone Number"></div><span class="error-container ng-hide" style="display:none">A phone number is required</span><div><label><input type="checkbox" name="smsConsent"> <span>I agree to receive text messages about my application.</span></label></div></div>
      <div><h3>Email</h3><input name="cEmail" placeholder="Email"><p class="validation" style="visibility:hidden">An email is required</p><div><input type="checkbox" name="news"></div></div>`,
    see: (list) => list.every((f) => !/is required/.test(f.label)),
  },
  {
    name: 'Manatal: a tick box is named by the text after it',
    html: `<div><div><input type="checkbox" name="terms"></div><div><p>By applying you accept our <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p></div></div>`,
    see: [{ kind: 'checkbox', label: /^By applying you accept our Terms and Privacy Policy/ }],
  },
  {
    name: 'ApplicantStack: tick boxes in one table cell, their words in the next',
    html: `<table><tr><td colspan="2">If you believe you belong to any of the categories of protected veterans listed above, please indicate by checking the appropriate box below.</td></tr>
      ${['I identify as one or more of the classifications of protected veteran listed above', 'I am not a protected veteran', 'I choose not to self-identify'].map((o, i) => `<tr><td><input type="checkbox" name="vet${i}" value="1"></td><td>${o}</td></tr>`).join('')}</table>`,
    see: (list) => list.length === 1 ? list[0].options?.length === 3 : list.length === 3 && list.every((f) => /veteran|self-identify/.test(f.label)),
  },

  // ── What the site says about an answer ──────────────────────────────────
  {
    name: 'a complaint: named by the box itself',
    html: `<div><label for="p">Phone</label><input id="p" value="12" aria-invalid="true" aria-describedby="h e"><p id="h">With country code</p><p id="e">Please enter a valid phone number</p></div><div><label for="q">City</label><input id="q"></div>`,
    see: [{ label: 'Phone', complaint: 'Please enter a valid phone number' }, { label: 'City', complaint: '' }],
  },
  {
    name: 'a complaint: Bootstrap, Ant Design and Rails mark the box around the question',
    html: `<div class="form-group has-error"><label for="a">Email</label><input id="a"><span class="help-block">Enter an email</span></div>
      <div class="ant-form-item ant-form-item-has-error"><div><label for="b">City</label></div><div><input id="b"><div class="ant-form-item-explain-error">Tell us your city</div></div></div>
      <div class="field_with_errors"><label for="c">School</label><input id="c"></div><div class="form-group"><label for="d">Degree</label><input id="d"><span class="help-block">As on your diploma</span></div>`,
    see: [{ label: 'Email', complaint: 'Enter an email' }, { label: 'City', complaint: 'Tell us your city' }, { label: 'School', complaint: 'not accepted' }, { label: 'Degree', complaint: '' }],
  },
  {
    name: 'a complaint: flat form, the message stands after its box or between label and box',
    html: `<form><label for="a">First name</label><input id="a"><span class="error">This field is required.</span><label for="b">Last name</label><input id="b"><label for="c">Email</label><div class="error-message">Not a valid address</div><input id="c"><label for="d">City</label><input id="d"></form>`,
    see: [{ label: 'First name', complaint: 'This field is required.' }, { label: 'Last name', complaint: '' }, { label: 'Email', complaint: 'Not a valid address' }, { label: 'City', complaint: '' }],
  },
  {
    name: 'a complaint: nothing for hidden messages, stars, counters and empty places for messages',
    html: `<div><label for="a">First name <span class="error">*</span></label><input id="a"><span class="error" style="display:none">This field is required.</span></div><div><label for="b">Last name</label><input id="b"><div class="error-container"></div></div>
      <div><label for="c">Why us?</label><textarea id="c"></textarea><div role="alert" class="counter">0 / 500</div></div><div class="ng-invalid"><label for="d">City</label><input id="d" class="ng-untouched ng-invalid"></div>`,
    see: [{ complaint: '' }, { complaint: '' }, { complaint: '' }, { complaint: '' }],
  },
  {
    name: 'a complaint: a choice, a list and a file',
    html: `<fieldset aria-invalid="true"><legend>Are you authorized to work in the United States?</legend>${radios('q2', ['Yes', 'No'])}<div class="invalid-feedback">Select one</div></fieldset>
      <div class="field error"><label for="s">Degree</label><select id="s"><option value="">Select</option><option>Bachelor</option></select><p class="message">Please choose</p></div>
      <div><label for="f">Resume</label><input id="f" type="file"><p role="alert">Failed to upload file</p></div>`,
    see: [{ kind: 'radio', complaint: 'Select one' }, { kind: 'select', complaint: 'Please choose' }, { kind: 'file', complaint: 'Failed to upload file' }],
  },
];

/**
 * Fountain, two pages around the form where nothing may be entered:
 *  - the company's list of openings (/c/<company>/<brand>/US, seen live): radius, "City or Zip Code", position and remote are the
 *    list's own filters, choosing one reloads it;
 *  - the check of the e-mail address before an application opens again (from the public scripts of the applicant portal): a code box.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { sleep } from './_tools.mjs';

const select = (id, placeholder, cls) => `<div class="dropdown select ${cls}" role="presentation"><div class="select__toggle"><input placeholder="${placeholder}" type="text" autocomplete="off" readonly class="input select__toggle-input" id="${id}" name="${id}" value=""></div></div>`;
const JOBS = ['Team Member - Downtown', 'Shift Leader - Riverside', 'Team Member - Airport'];
const directory = htmlPage(`<div class="ax__directory"><div class="openings-directory-layout ax-non-picker-layout"><div class="openings-directory-layout__header"><div class="ax-header-text-container"><p>United States</p><h1 class="openings-directory-layout__header-text">Job Openings</h1></div></div>
<div class="layout-container"><div class="openings-directory-index-filters__container"><div class="openings-directory-index-filters">
<div class="openings-directory-index-filters__group"><div class="form-label openings-directory-index-filters__radius"><label class="form-label__label">Radius</label></div><div class="form-label openings-directory-index-filters__location"><label class="form-label__label">Location</label></div>
${select('distance', 'Select', 'openings-directory-index-filters__distance')}<div class="dropdown openings-directory-index-filters__location location-picker" role="presentation"><div class="location-picker__toggle"><div class="clearable-input location-picker__input"><div class="slotable-input clearable-input__input"><input placeholder="City or Zip Code" type="text" autocomplete="off" class="input slotable-input__input" id="address" name="address" value=""></div></div></div></div></div>
<div class="openings-directory-index-filters__group"><div class="form-label"><label class="form-label__label">Position</label></div>${select('position_id', 'Select Position', 'select_full-width')}</div>
<div class="openings-directory-index-filters__group"><label class="checkbox" for="remote" role="presentation"><input class="checkbox__input" id="remote" name="remote" type="checkbox" value=""><span class="checkbox__label-wrapper"><span class="checkbox__label-content">Show Remote Jobs Only</span></span></label></div>
<button class="clear-all-button button button_text" type="button">Clear All Selections</button></div></div>
<div class="openings"><ul class="openings__list">${JOBS.map((t, i) => `<li class="openings__list-item"><a class="openings__list-item-link" href="/sunny-side-diner/apply/team-${i}?brand_id=all"><h5>${t}</h5><p><span>Austin, TX, 78701, US</span> <span>Permanent</span></p><button class="ax-button button button_primary" type="button"><span>View</span></button></a></li>`).join('')}</ul></div></div></div></div>
<script>window.__answers = () => ({ distance: distance.value, address: address.value, position: position_id.value, remote: remote.checked ? 'on' : '' });
const { distance, address, position_id, remote } = Object.fromEntries(['distance', 'address', 'position_id', 'remote'].map((id) => [id, document.getElementById(id)]));</script>`, { title: 'Sunny Side Diner Job Openings' });

const code = htmlPage(`<div class="applicant-verification"><header class="applicant-verification-header">Fountain</header><main class="applicant-verification-main"><div class="applicant-verification-challenge"><h1 class="applicant-verification-title" tabindex="-1">Enter your email code</h1><p class="applicant-verification-intro">Check your email for a code.</p>
<form novalidate><div class="applicant-verification-field"><div class="field"><label for=":r1:">Email code</label><div><input id=":r1:" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" spellcheck="false"></div></div></div>
<div class="applicant-verification-actions"><button type="submit" class="applicant-verification-action applicant-verification-primary">Verify and continue</button><button type="button" class="applicant-verification-action">Send a new code</button><div class="applicant-verification-status" role="status"></div></div></form></div></main></div>
<script>window.__answers = () => ({ code: document.querySelector('[name=code]').value });</script>`, { title: 'Apply to Sunny Side Diner (Fountain)' });

/** Known job boards fill by themselves: that must not happen here either. */
const nothing = { settings: { autoFillOnKnownATS: true }, before: () => sleep(2500), human: async () => {} };
export default [
  { ...nothing, name: 'Fountain — list of openings, its filters are no questions', url: 'https://web.fountain.com/c/sunny-side-diner/sunny-side-diner/US', page: directory, blank: ['distance', 'address', 'position', 'remote'] },
  { ...nothing, name: 'Fountain — e-mail code', url: 'https://web.fountain.com/apply/sunny-side-diner/applications/7f3c1f7e-2b1d-4a53-9c1e-5d2f0a6b8c12', page: code, blank: ['code'] },
];

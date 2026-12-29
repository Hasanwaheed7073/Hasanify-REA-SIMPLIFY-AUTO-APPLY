/**
 * Vincere's job portal: <agency>.vincere.io/careers/apply/<job number>/<title>, and the general form at /careers/submit-cv.
 *
 * From three agencies' live pages (job page, both forms) and the portal's public scripts, December 2026: addresses, titles, meta tags,
 * order, words, tags, classes and ids of the fields, the trap for robots, the cookie banner of two of them, and what every part does:
 *   resume    is sent to a reader at once, under a "Parsing ..." veil; what it answers goes into the boxes that are still empty
 *   phone     intl-tel-input 17 with the country code inside the box. The flag starts with the visitor's address and then follows the
 *             number, on keyup, paste and cut. "full_phone" is made when the form is sent
 *   location  jQuery UI's autocomplete. 300 ms after the last key plus 200 ms it asks the server; the first suggestion counts as the
 *             place until another one is picked, and goes out as "location_detail". Text that never got suggestions sends an empty one.
 *             "Submit" is switched off meanwhile
 *   sending   jQuery Validation, then a token of the invisible reCAPTCHA (left out here), then an ordinary post
 * jQuery and jQuery UI are the real ones, intl-tel-input 17 and the validation are small copies. Invented: agency, job, texts, the
 * reader's answer, the places (their shape follows from what the script reads). Shortened: the list of countries.
 * The page never says who the agency is, except in its address, the meta description and the last lines of the job description.
 */
import { libPage } from '../../harness/pages.mjs';

export const JOB = 'Senior Data Analyst';
export const AGENCY = 'Kestrelford';
const HOST = 'https://kestrelford.vincere.io/careers', ABOUT = `${AGENCY} finds permanent and contract roles in data and finance.`;
export const APPLY = `${HOST}/apply/51207/senior-data-analyst`;
export const GENERAL = `${HOST}/submit-cv`;

const PLACES = [['Austin', 'TX', 'Texas', 'US', 'United States'], ['Austin', 'MN', 'Minnesota', 'US', 'United States'], ['Austin', 'AR', 'Arkansas', 'US', 'United States'], ['Round Rock', 'TX', 'Texas', 'US', 'United States'], ['Roundhay', 'England', 'England', 'GB', 'United Kingdom']]
  .map(([city, short, state, code, country]) => ({ formatted_address: code === 'US' ? `${city}, ${short}, USA` : `${city}, Leeds, UK`, geometry: { location: { lat: 30.27, lng: -97.74 } },
    address_components: [['locality', city, city], ['administrative_area_level_1', state, short], ['country', country, code]].map(([type, long_name, short_name]) => ({ types: [type, 'political'], long_name, short_name })) }));
const geocode = (term) => PLACES.filter((p) => term.toLowerCase().split(/[\s,]+/).filter(Boolean).every((w) => JSON.stringify(p).toLowerCase().includes(w))).map((value) => ({ label: value.formatted_address, value }));

function portal(LANDS) {
  const $ = window.jQuery, form = document.querySelector('#applyForm'), $form = $(form), $submit = $form.find('[type=submit]'), $place = $('#inp-location'), $veil = $('#preloader');
  const json = { type: 'POST', dataType: 'json', headers: { 'X-CSRF-TOKEN': 'invented' } };

  // Required boxes and the e-mail address: checked when they are left, and all together before sending.
  const wrong = (f) => (f.required && !(f.type === 'file' ? f.files.length : f.value.trim()) ? 'This field is required!' : f.name === 'email' && f.value && !/^\S+@\S+\.[a-z]{2,}$/i.test(f.value) ? 'Please enter a valid email address' : '');
  const check = (f) => { const says = wrong(f), $group = $(f).closest('.form-group'); $group.find('.invalid-feedback').remove(); $(f).toggleClass('is-invalid', !!says).attr('aria-invalid', String(!!says)); if (says) $group.append(`<div id="${f.id}-error" class="error invalid-feedback">${says}</div>`); return !says; };
  $form.find('.form-control').on('focusout', function () { if (this.value || this.matches('.is-invalid')) check(this); });
  $form.on('submit', (e) => { e.preventDefault(); if ($form.find('[required]').get().map(check).every(Boolean)) { window.__submitted = (window.__submitted ?? 0) + 1; $submit.prop('disabled', true).text('Processing ...'); } });

  // Resume.
  $('.custom-file-input').on('change', function () {
    const file = this.files[0];
    $(this).siblings('.custom-file-label').addClass('selected').text(file?.name ?? '');
    if (!check(this) || this.id !== 'inp-resume' || !file) return;
    const data = new FormData(); data.append('upload_file', file); data.append('type', 'resume');
    $veil.find('#spinner').append('<div class="js-message">Parsing ...</div>'); $veil.fadeIn();
    $.ajax({ ...json, url: '/careers/ajax/upload-document', data, contentType: false, processData: false,
      success: ({ candidate_data: read }) => { $form.find('.js-parsable-field').each(function () { if (this.value === '' && this.name in read) $(this).val(read[this.name]); }); $('#notification').fadeIn().delay(3000).fadeOut(); },
      complete: () => { $veil.find('.js-message').remove(); $veil.fadeOut('fast'); } });
  });

  // Location.
  let at, timer = 0, running = null;
  const LEVEL = { locality: 'city', administrative_area_level_1: 'state', country: 'country' };
  const note = (place) => { at = { location_name: place?.formatted_address ?? $place.val(), city: '', state: '', country: '' }; for (const c of place?.address_components ?? []) if (LEVEL[c.types[0]]) at[LEVEL[c.types[0]]] = c.long_name; };
  note();
  $place.autocomplete({
    source: (asked, answer) => {
      clearTimeout(timer); running?.abort();
      const label = $submit.text(), ready = () => $submit.prop('disabled', false).text(label);
      $submit.prop('disabled', true).html('<span class="spinner-border spinner-border-sm mr-1" role="status" aria-hidden="true"></span>');
      timer = setTimeout(() => { running = $.ajax({ ...json, url: '/careers/ajax/geocoding', data: { term: asked.term }, success: (hits) => { if (hits.length) answer(hits); ready(); }, error: ready }); }, 200);
    },
    response: (e, ui) => note(ui.content[0].value),
    focus: (e, ui) => { note(ui.item.value); return false; },
    select: (e, ui) => { $place.val(ui.item.value.formatted_address); note(ui.item.value); return false; },
  });

  // Phone.
  const box = form.elements.phone;
  $(box).wrap('<div class="iti iti--allow-dropdown"></div>').after('<input type="hidden" name="full_phone">').before(`<div class="iti__flag-container"><div class="iti__selected-flag" role="combobox" aria-owns="country-listbox" tabindex="0"><div class="iti__flag"></div><div class="iti__arrow"></div></div><ul class="iti__country-list iti__hide" id="country-listbox" aria-expanded="false" role="listbox">${LANDS.map(([code, name, dial], i) => `<li class="iti__country ${i < 2 ? 'iti__preferred' : 'iti__standard'}" tabindex="-1" id="iti-item-${code}" role="option" data-dial-code="${dial}" data-country-code="${code}"><div class="iti__flag-box"><div class="iti__flag iti__${code}"></div></div><span class="iti__country-name">${name}</span><span class="iti__dial-code">+${dial}</span></li>${i === 1 ? '<li class="iti__divider" role="separator" aria-disabled="true"></li>' : ''}`).join('')}</ul></div>`);
  const $flag = $('.iti__selected-flag'), $list = $('.iti__country-list'), digits = () => box.value.replace(/\D/g, '');
  let land = [''];
  const dialOf = () => (box.value.startsWith('+') ? LANDS.filter(([, , d]) => digits().startsWith(d)).sort((a, b) => b[2].length - a[2].length)[0] : null);
  const show = (code) => { land = LANDS.find(([c]) => c === code) ?? ['']; $flag.attr('title', land[1] ? `${land[1]}: +${land[2]}` : 'Unknown').find('.iti__flag').attr('class', `iti__flag iti__${code}`); box.placeholder = land[1] ? `+${land[2]} ${land[3]}` : ''; $list.attr('aria-activedescendant', `iti-item-${code}`).find('.iti__country').removeClass('iti__active').removeAttr('aria-selected').filter(`[data-country-code="${code}"]`).addClass('iti__active').attr('aria-selected', 'true'); };
  const follow = () => { const to = dialOf(); if (to && to[2] !== land[2]) show(to[0]); };
  const close = () => { $list.addClass('iti__hide').attr('aria-expanded', 'false'); $(document).off('.iti'); };
  const pick = (code) => { const old = dialOf(); show(code); box.value = old ? box.value.replace(`+${old[2]}`, `+${land[2]}`) : `+${land[2]}${box.value.replace(/^\+/, '')}`; close(); box.focus(); };
  const open = () => { $list.removeClass('iti__hide').attr('aria-expanded', 'true'); setTimeout(() => $(document).on('click.iti', close)); $(document).on('keydown.iti', (e) => { const rows = $list.find('.iti__country').get(), on = rows.findIndex((r) => r.matches('.iti__highlight')); if (/^Arrow(?:Up|Down)$/.test(e.key)) { e.preventDefault(); $(rows).removeClass('iti__highlight').eq(Math.max(0, Math.min(rows.length - 1, on + (e.key === 'ArrowDown' ? 1 : -1)))).addClass('iti__highlight'); } else if (e.key === 'Enter' && on >= 0) { e.preventDefault(); pick(rows[on].dataset.countryCode); } else if (e.key === 'Escape') close(); }); };
  $flag.on('click', () => ($list.is('.iti__hide') ? open() : close())).on('keydown', (e) => { if ($list.is('.iti__hide') && /^(?:Arrow(?:Up|Down)|Enter| )$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); open(); } });
  $list.on('click', '.iti__country', function () { pick(this.dataset.countryCode); });
  $(box).on('keyup', follow).on('cut paste', () => setTimeout(follow)).on('blur', () => { if (box.value.startsWith('+') && dialOf()?.[2] === digits()) box.value = ''; });
  setTimeout(() => { if (!box.value) show('gb'); }, 400); // the visitor's address says so

  window.__answers = () => ({ ...Object.fromEntries([...new FormData(form)].map(([k, v]) => [/^eh_name_/.test(k) ? 'trap' : k, v.name ?? v])), valid_from: form.valid_from.value === form.valid_from.defaultValue ? '' : 'changed', full_phone: !box.value ? '' : box.value.startsWith('+') ? `+${digits()}` : `+${land[2] ?? ''}${digits()}`, flag: land[0], city: at.city, state: at.state, country: at.country, source: form.candidate_source?.selectedOptions[0].text ?? '', cookies: document.querySelector('#statistics_cookies')?.checked ? 'allowed' : '' });
}

const must = '<sup class="text-danger ml-1"><i class="fas fa-asterisk"></i></sup>';
const text = (name, label, { type = 'text', more = '', need = must } = {}) => `<div class="form-group"><label for="inp-${name}" class="">${label}${need}</label><input class="form-control js-parsable-field${more}" type="${type}" name="${name}" id="inp-${name}"${need && ' required=""'}></div>`;
const upload = (name, label, need = '') => `<div class="form-group"><label for="inp-${name}">${label}${need}</label><div class="custom-file mb-0"><input type="file" class="custom-file-input" name="${name}" id="inp-${name}"${need && ' required=""'}><label class="custom-file-label" for="inp-${name}"></label></div><small class="form-text text-muted">File types (doc, docx, pdf, rtf, png, jpeg, jpg, bmp, jng, ppt, pptx, csv, gif) size up to 5MB</small></div>`;
/** The site chooses "Instant Job Board" (itself) beforehand; there is no empty row. */
const SOURCES = ['Facebook Job Group', 'Instagram Organic', 'Instant Job Board', 'LinkedIn', 'Portals', 'Social Media Campaign', 'Web Form', 'Webinar', 'Website'];
const source = `<div class="form-group"><label for="inp-candidate_source" class="">Candidate source${must}</label><select class="form-control custom-select" name="candidate_source" id="inp-candidate_source" required="">${SOURCES.map((s, i) => `<option value="${41020 + i}"${s === 'Instant Job Board' ? ' selected' : ''}>${s}</option>`).join('')}</select></div>`;
const fields = (second) => `<div class="p-3 bg-white"><div id="eh_name_qT4vInventedTrap_wrap" style="display: none" aria-hidden="true"><input id="eh_name_qT4vInventedTrap" name="eh_name_qT4vInventedTrap" type="text" value="" autocomplete="nope" tabindex="-1"><input name="valid_from" type="text" value="aW52ZW50ZWQtdG9rZW4tZm9yLXRlc3Rz" autocomplete="off" tabindex="-1"></div>
${second ? upload('resume', 'Upload Resume | Portfolio') + upload('cover_letter', 'Upload Cover letter') : upload('resume', 'Upload Resume | Portfolio', must)}
${text('first_name', 'First name')}${text('last_name', 'Last name')}${text('email', 'Email', { type: 'email' })}${second ? source : ''}${text('phone', 'Phone number', { more: ' js-telephone-input' })}
<div class="form-group"><label for="inp-location" class="">Location</label><input type="text" name="location" id="inp-location" class="form-control"></div><input type="hidden" name="location_detail" id="inp-location_detail"><button type="submit" class="btn btn-block btn-primary">Submit</button></div>`;
const META = [['Job title', `<span class="font-weight-bold text-primary">${JOB}</span>`], ['Job type', 'Permanent'], ['Emp type', 'Full-time'], ['Industry', '<span class="badge badge-primary"><a href="/careers?search=1&industry=28811" target="_blank" class="text-white">Insurance</a></span>'], ['Salary type', 'Annual'], ['Location', 'Austin, United States'], ['Job published', '02/12/2026'], ['Job ID', '51207']];
const forJob = (second) => `<section id="breadcrumb" class="mt-3"><div class="container"><input type="hidden" name="previous_url" value=""><nav aria-label="breadcrumb"><ol class="breadcrumb"><li class="breadcrumb-item"><a href="${HOST}/">Jobs</a></li><li class="breadcrumb-item"><a href="${HOST}/job/51207/senior-data-analyst">${JOB}</a></li><li class="breadcrumb-item active" aria-current="page">Apply Now</li></ol></nav></div></section>
<section id="job-application"><form method="post" enctype="multipart/form-data" id="applyForm" novalidate="novalidate"><input type="hidden" name="_token" value="invented"><div class="container"><div class="row"><div class="job col-lg-6"><div class="job__meta bg-white pt-3 pr-3 pl-3"><table class="table"><tbody>${META.map(([k, v]) => `<tr><th>${k}:</th><td>${v}</td></tr>`).join('')}</tbody></table></div>
<div class="job__description bg-white p-3"><h3 class="text-primary">Job Description</h3><p><strong>${JOB}</strong></p><p><strong>Our client</strong></p><p>An insurer that wants its reports to run by themselves.</p>${second ? `<h1><span style="font-family:Verdana;font-size:14px"><strong>${AGENCY} Recruitment<br></strong></span></h1><p>Since 2016 ${AGENCY} has connected people with work in fourteen countries.</p>` : `<p><strong>${AGENCY}</strong> finds permanent and contract roles in data and finance.</p>`}</div></div>
<div class="col-lg-6"><a href="" class="btn btn-primary btn-integration btn-integration--indeed btn-block js-btn-indeed mb-2" onclick="return false">Apply with <span>indeed</span></a><input type="hidden" name="redirect_after_submit" value="">${fields(second)}</div></div></div></form></section>`;
const general = `<section id="submit-cv" class="mt-5"><form method="post" enctype="multipart/form-data" id="applyForm" novalidate="novalidate"><input type="hidden" name="_token" value="invented"><div class="container"><div class="row"><div class="col-lg-6 offset-lg-3">${fields(false)}</div></div></div></form></section>`;
const CSS = `<style>body{font:14px/1.5 sans-serif;margin:0;background:#f3efe7}.container{max-width:1040px;margin:0 auto}.row{display:flex;gap:20px;padding:12px}.col-lg-6{flex:1}.bg-white{background:#fff;padding:12px;margin-bottom:12px}.breadcrumb{display:flex;gap:16px;list-style:none}.form-group{margin:0 0 12px}.form-group>label{display:block;font-weight:600}.form-control{width:100%;height:36px;box-sizing:border-box}.text-danger::after{content:"*";color:#c00}.invalid-feedback{color:#c00}
.custom-file{position:relative;height:38px}.custom-file-input{position:relative;z-index:2;width:100%;height:38px;margin:0;opacity:0}.custom-file-label{position:absolute;inset:0;z-index:1;border:1px solid #ccc;padding:8px}.custom-file-label::after{content:"Browse";position:absolute;right:8px}.btn-block{display:block;width:100%;box-sizing:border-box;background:#111;color:#fff;border:0;padding:10px;text-align:center}
.iti{position:relative;display:block}.iti__flag-container{position:absolute;inset:0 auto 0 0;padding:1px}.iti__selected-flag{display:flex;align-items:center;height:100%;padding:0 6px 0 8px;z-index:1;position:relative}.iti__flag{width:20px;height:14px;background:#68a}.iti__arrow{margin-left:6px;border:3px solid transparent;border-top-color:#555}.iti input[type=text]{padding-left:52px}.iti__country-list{position:absolute;z-index:3;list-style:none;margin:0;padding:0;background:#fff;border:1px solid #ccc;max-height:200px;width:300px;overflow-y:auto}.iti__hide{display:none}.iti__country{display:flex;gap:6px;padding:5px 10px}.iti__highlight{background:#0001}
#preloader{position:fixed;inset:0;z-index:99;background:#ffffffb3}#notification{position:fixed;right:12px;top:12px;background:#dfd;padding:12px}</style>`;
const LANDS = [['us', 'United States', '1', '201-555-0123'], ['gb', 'United Kingdom', '44', '7400 123456'], ['au', 'Australia', '61', '412 345 678'], ['de', 'Germany (Deutschland)', '49', '1512 3456789'], ['in', 'India (भारत)', '91', '81234 56789'], ['ie', 'Ireland', '353', '85 012 3456'], ['mx', 'Mexico (México)', '52', '222 123 4567'], ['pk', 'Pakistan (پاکستان)', '92', '301 2345678'], ['es', 'Spain (España)', '34', '612 34 56 78']];

// The second agency: a menu that slides in, moving pictures, and a cookie banner over the left side until somebody decides.
const TOP = `<header class="duik-header"><nav class="navbar navbar-expand-lg navbar-dark flex-nowrap"><div class="container"><a class="navbar-brand" href="${HOST}/"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" width="120" height="30"></a></div></nav></header><button type="button" id="sidebarCollapse" class="js-sidebar-collapse btn btn-primary"><i class="fas fa-bars"></i></button><section id="sidebar" class="sidebar bg-dark" style="display:none"><nav class="navbar"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link" href="${GENERAL}">Submit CV</a></li></ul></nav></section>
<section><div id="headerCarousel" class="carousel slide"><ol class="carousel-indicators"><li data-target="#headerCarousel" data-slide-to="0"></li><li data-target="#headerCarousel" data-slide-to="1" class="active"></li></ol><div class="carousel-inner" role="listbox"><div class="carousel-item" style="display:none"></div><div class="carousel-item active" style="height:80px;background:#8ac"></div></div></div></section>`;
const cookie = (label, id, attrs, about) => `<div class="custom-control custom-checkbox"><input type="checkbox" class="custom-control-input"${id && ` id="${id}"`}${attrs}><label class="custom-control-label" for="${id}">${label}</label></div><p>${about}</p><hr>`;
const COOKIES = `<section class="cookies js-cookies" style="position:fixed;left:0;top:0;width:300px;height:420px;background:#157;color:#fff;z-index:50"><div class="cookies--content"><a href="#" class="cookies--close js-close-cookies" onclick="this.closest('section').remove();return false">×</a><h3 class="text-white">Our use of cookies</h3><p>Necessary cookies make our site work.</p><hr>${cookie('Necessary', '', ' disabled="" checked=""', 'The website needs these.')}${cookie('Statistics', 'statistics_cookies', '', 'These count visits.')}<button class="btn bg-white js-btn-accept-cookie" data-cookie="">Allow sections</button><button class="btn bg-white js-btn-accept-cookie" data-cookie="all">Allow all cookies</button></div></section>`;

/** kind: 'job' for one job, 'general' for the form without a job, 'general-cookies' for the same with a third agency's title and cookie banner, 'second' for one job in the other agency's layout. */
export const vincere = (kind = 'job') => () => {
  const second = kind === 'second', open = kind.startsWith('general'), cookies = second || kind === 'general-cookies';
  const title = open ? `Submit CV - ${cookies ? new URL(HOST).hostname : AGENCY}` : `${second ? 'New ' : ''}Job Opening: ${JOB} in Austin, United States`;
  const page = libPage({
    title, css: ['jquery-ui-dist/jquery-ui.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js'], js: `(${portal})(${JSON.stringify(LANDS)})`,
    head: `<meta name="description" content="${ABOUT}"><meta property="og:title" content="${title}"><meta property="og:description" content="${ABOUT}"><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: ABOUT })}</script>${CSS}`,
    body: `${second ? TOP : '<header class="duik-header"><nav class="navbar navbar-expand-lg navbar-dark flex-nowrap"><div class="container"></div></nav></header>'}<main role="main" class="flex-shrink-0 mb-6">${open ? general : forJob(second)}</main>
<footer class="font-weight-light"><div class="container"><h4 class="h6 text-white mb-3">Contact us</h4><ul class="list-unstyled"><li>hello@kestrelford.example</li></ul></div></footer><div id="preloader" style="display: none"><div id="spinner"><div class="spinner-grow text-primary" role="status"><span class="sr-only">Loading...</span></div></div></div>
<div id="notification" class="js-notification" style="display: none"><div class="alert alert-success" role="alert"><span class="js-nofication-message">Your resume has been parsed</span></div></div>${cookies ? COOKIES : ''}`,
  });
  const answer = (body, delay) => ({ body: JSON.stringify(body), type: 'application/json', delay });
  return { html: page.html, routes: { ...page.routes,
    '/careers/ajax/upload-document': () => answer({ candidate_data: { first_name: 'Jordan L.', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: '(512) 555-0143' } }, 900),
    '/careers/ajax/geocoding': (req) => answer(geocode(new URLSearchParams(req.postData() ?? '').get('term') ?? ''), 250),
  } };
};

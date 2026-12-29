/** Stand-in for intl-tel-input: wraps the input, keeps a hidden country list, formats while typing, reports E.164. */
export const COUNTRIES = {
  us: ['United States', '1'], af: ['Afghanistan', '93'], as: ['American Samoa', '1'], ar: ['Argentina', '54'], au: ['Australia', '61'], at: ['Austria', '43'], bd: ['Bangladesh', '880'], be: ['Belgium', '32'],
  br: ['Brazil', '55'], vg: ['British Virgin Islands', '1'], ca: ['Canada', '1'], cn: ['China', '86'], do: ['Dominican Republic', '1'], fr: ['France', '33'], de: ['Germany', '49'], gu: ['Guam', '1'], in: ['India', '91'],
  ie: ['Ireland', '353'], im: ['Isle of Man', '44'], mx: ['Mexico', '52'], nl: ['Netherlands', '31'], ng: ['Nigeria', '234'], pk: ['Pakistan', '92'], pr: ['Puerto Rico', '1'], sg: ['Singapore', '65'], es: ['Spain', '34'],
  vi: ['U.S. Virgin Islands', '1'], ae: ['United Arab Emirates', '971'], gb: ['United Kingdom', '44'],
};

const item = ([iso2, [name, dial]]) => `<li id="iti-0__item-${iso2}" class="iti__country" tabindex="-1" role="option" aria-selected="false" data-dial-code="${dial}" data-country-code="${iso2}"><div class="iti__flag iti__${iso2}"></div><span class="iti__country-name">${name}</span><span class="iti__dial-code">+${dial}</span></li>`;

export function intlTelInput(input) {
  let country = '';
  const box = document.createElement('div');
  box.className = 'iti iti--allow-dropdown iti--show-flags iti--inline-dropdown';
  box.innerHTML = `<div class="iti__country-container"><button type="button" class="iti__selected-country" aria-expanded="false" aria-label="Select country" aria-haspopup="dialog" aria-controls="iti-0__dropdown-content" title="Select country"><div class="iti__selected-country-primary"><div class="iti__flag iti__globe"></div><div class="iti__arrow" aria-hidden="true"></div></div></button>
    <div id="iti-0__dropdown-content" class="iti__dropdown-content iti__hide" role="dialog" aria-modal="true"><div class="iti__search-input-wrapper"><input id="iti-0__search-input" type="search" class="iti__search-input" placeholder="Search" role="combobox" aria-expanded="true" aria-label="Search" aria-controls="iti-0__country-listbox" aria-autocomplete="list" autocomplete="off"></div>
    <span class="iti__a11y-text">${Object.keys(COUNTRIES).length} results found</span><ul class="iti__country-list" id="iti-0__country-listbox" role="listbox" aria-label="List of countries">${Object.entries(COUNTRIES).map(item).join('')}</ul></div></div>`;
  input.before(box);
  box.append(input);
  input.classList.add('iti__tel-input');

  const digits = () => input.value.replace(/\D/g, '');
  const choose = (iso2) => {
    if (iso2 === country) return;
    country = iso2;
    box.querySelector('.iti__selected-country .iti__flag').className = `iti__flag iti__${iso2 || 'globe'}`;
    box.querySelector('.iti__selected-country').title = iso2 ? COUNTRIES[iso2][0] : 'Select country';
    input.dispatchEvent(new CustomEvent('countrychange', { bubbles: true }));
  };
  const onInput = () => {
    // Strict mode: only digits and a leading plus stay. A typed "+44…" switches the country.
    const plus = input.value.trim().startsWith('+');
    if (plus) {
      const own = country && digits().startsWith(COUNTRIES[country][1]);
      const match = Object.entries(COUNTRIES).filter(([, [, dial]]) => digits().startsWith(dial)).sort((a, b) => b[1][1].length - a[1][1].length)[0];
      if (!own && match) choose(match[0]);
    }
    const clean = (plus ? '+' : '') + digits();
    const d = digits();
    if (!plus && country && COUNTRIES[country][1] === '1' && d.length > 6) input.value = `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 10)}`;
    else if (input.value !== clean && !/^[\d\s()+-]*$/.test(input.value)) input.value = clean;
  };
  input.addEventListener('input', onInput);
  return {
    setCountry: (iso2) => { choose(iso2); onInput(); },
    getCountry: () => country,
    getNumber: () => (!digits() ? '' : input.value.trim().startsWith('+') || !country ? `${input.value.trim().startsWith('+') ? '+' : ''}${digits()}` : `+${COUNTRIES[country][1]}${digits()}`),
    destroy: () => input.removeEventListener('input', onInput),
  };
}

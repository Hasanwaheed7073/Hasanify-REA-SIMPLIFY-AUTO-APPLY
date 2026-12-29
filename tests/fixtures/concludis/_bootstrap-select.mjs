/**
 * bootstrap-select 1.13, as concludis and many other Bootstrap sites use it; modelled after its source, it is not installed here.
 *   • the <select class="selectpicker"> moves INTO the drawn box (.bootstrap-select), half a pixel wide and transparent
 *   • the box is a button (role="combobox", aria-owns) and a menu whose list stays empty until it is opened
 *   • a choice sets the <select> and sends a change event the browser way, but no trusted one; a change of the <select> from
 *     outside is drawn on the button
 */
export const BOOTSTRAP_SELECT_CSS = `.bootstrap-select { position: relative; width: 320px; } .bootstrap-select > select { position: absolute !important; bottom: 0; left: 50%; display: block !important; width: .5px !important; height: 100% !important; padding: 0 !important; opacity: 0 !important; border: none; z-index: 0 !important; } .bootstrap-select > .dropdown-menu { display: none; position: absolute; z-index: 5; background: #fff; border: 1px solid #999; width: 320px; max-height: 260px; overflow: auto; } .bootstrap-select.open > .dropdown-menu { display: block; } .bootstrap-select ul { list-style: none; padding: 0; margin: 0; } .bootstrap-select li a { display: block; padding: 4px 10px; cursor: pointer; }`;

/** Draws every select.selectpicker of the page: runs in the page, with jQuery. */
export function bootstrapSelect($) {
  let serial = 0;
  $('.selectpicker').each(function () {
    const select = this, id = `bs-select-${++serial}`, all = [...select.options], none = select.title;
    $(select).prepend('<option class="bs-title-option" value=""></option>').val('').attr('tabindex', -98).wrap('<div class="dropdown bootstrap-select form-control bs3"></div>');
    const box = $(select).parent().append(`<button type="button" class="btn dropdown-toggle btn-default bs-placeholder" data-toggle="dropdown" role="combobox" aria-owns="${id}" aria-haspopup="listbox" aria-expanded="false" data-id="${select.id}" title="${none}"><div class="filter-option"><div class="filter-option-inner"><div class="filter-option-inner-inner">${none}</div></div> </div><span class="bs-caret"><span class="caret"></span></span></button><div class="dropdown-menu"><div class="bs-searchbox"><input type="search" class="form-control" autocomplete="off" placeholder="${select.dataset.liveSearchPlaceholder}" role="combobox" aria-label="Search" aria-controls="${id}" aria-autocomplete="list"></div><div class="inner" role="listbox" id="${id}" tabindex="-1"><ul class="dropdown-menu inner " role="presentation"></ul></div></div>`);
    const button = box.children('button'), search = box.find('.bs-searchbox input'), list = box.find('ul');
    const render = () => { const o = select.selectedOptions[0], t = o?.value ? o.text.trim() : none; button.attr('title', t).toggleClass('bs-placeholder', !o?.value).find('.filter-option-inner-inner').text(t); };
    const draw = () => list.html(all.map((o, i) => (o.text.toLowerCase().includes(search.val().toLowerCase()) ? `<li${o.selected ? ' class="selected active"' : ''}><a role="option" class="${o.selected ? 'selected active' : ''}" id="${id}-${i}" tabindex="0" aria-selected="${o.selected}" data-i="${i}"><span class="text">${o.text.trim()}</span></a></li>` : '')).join(''));
    const open = (on) => { box.toggleClass('open', on); box.children('.dropdown-menu').toggleClass('open', on); button.attr('aria-expanded', String(on)); if (on) { search.val(''); draw(); search.trigger('focus'); } };
    button.on('click', (e) => { e.stopPropagation(); open(!box.hasClass('open')); });
    search.on('click', (e) => e.stopPropagation()).on('input', draw);
    list.on('click', 'li a', function (e) { e.preventDefault(); e.stopPropagation(); const o = all[this.dataset.i], before = select.value; o.selected = true; open(false); button.trigger('focus'); if (before !== select.value) select.dispatchEvent(new Event('change', { bubbles: true })); });
    $(select).on('change', render); $(document).on('click', () => open(false));
  });
}

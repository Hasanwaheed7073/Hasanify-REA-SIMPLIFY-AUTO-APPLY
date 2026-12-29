/**
 * Date pickers, the real libraries. Career sites use these for "Start date" and for the months of a
 * job: some boxes take typing, some only show a calendar, and some take typing the wrong way round.
 * window.picked() is what the page itself has recorded. Rows: harness/control.mjs.
 */
import { appPage, libPage, styles } from '../harness/pages.mjs';

const START = { y: 2027, m: 3, d: 15 }, STARTED = { y: 2018, m: 6 }, LONG_AGO = { y: 2012, m: 8 };
const day = 'window.ymd = (d) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10) : "");';
const field = (label, attrs = '') => `<div class="form-group"><label for="d">${label}</label><input type="text" id="d" name="d" autocomplete="off" ${attrs}></div><p>More questions below</p>`;
const picked = { state: 'window.picked()', want: '2027-03-15', answer: START };
const month = (answer, want) => ({ state: 'window.picked().slice(0, 7)', answer, want });

const classic = (body, js, { css, scripts }) => () => libPage({ css, scripts, body, js: day + js });
const flatpickr = (attrs, options, extra = {}) => classic(field('Start date', attrs), `const fp = flatpickr('#d', ${options}); window.picked = () => ymd(fp.selectedDates[0]);`,
  { css: ['flatpickr/dist/flatpickr.css', 'flatpickr/dist/plugins/monthSelect/style.css'], scripts: ['flatpickr/dist/flatpickr.js', 'flatpickr/dist/plugins/monthSelect/index.js'], ...extra });
const jqueryUi = (attrs, options) => classic(field('Start date', attrs), `$('#d').datepicker(${options}); window.picked = () => ymd($('#d').datepicker('getDate'));`,
  { css: ['jquery-ui-dist/jquery-ui.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js'] });
const bootstrap = (label, attrs, options) => classic(field(label, attrs), `$('#d').datepicker(${options}); window.picked = () => ymd($('#d').datepicker('getDate'));`,
  { css: ['bootstrap-datepicker/dist/css/bootstrap-datepicker3.standalone.css'], scripts: ['jquery/dist/jquery.js', 'bootstrap-datepicker/dist/js/bootstrap-datepicker.js'] });

const react = (jsx, { css = [], imports = '', label = 'Start date', setup = '' } = {}) => () => appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; ${imports}
  ${day}
  ${setup}
  function App() { const [date, set] = useState(null); const [open, setOpen] = useState(false); window.picked = () => (date ? (date.format ? date.format('YYYY-MM-DD') : date.toDate ? ymd(date.toDate('UTC')) : ymd(date)) : '');
    return <form><div className="field"><label htmlFor="d">${label}</label>${jsx}</div><p>More questions below</p></form>; }
  createRoot(document.getElementById('root')).render(<App />);`, { head: styles(...css) + '<style>body{font:14px sans-serif}</style>' });
const reactDatepicker = (props, options) => react(`<DatePicker id="d" selected={date} onChange={(d) => set(d)} ${props} />`, { css: ['react-datepicker/dist/react-datepicker.css'], imports: `import DatePicker from 'react-datepicker';`, ...options });
const mui = (jsx, { german, ...options } = {}) => react(`<LocalizationProvider dateAdapter={AdapterDayjs} ${german ? 'adapterLocale="de" localeText={deDE.components.MuiLocalizationProvider.defaultProps.localeText}' : ''}>${jsx}</LocalizationProvider>`, { imports: `${german ? `import { deDE } from '@mui/x-date-pickers/locales'; import 'dayjs/locale/de'; ` : ''}import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'; import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'; import { DatePicker } from '@mui/x-date-pickers/DatePicker'; import { MobileDatePicker } from '@mui/x-date-pickers/MobileDatePicker';`, ...options });
const antd = (props, options) => react(`<DatePicker id="d" value={date} onChange={(d) => set(d)} ${props} />`, { imports: `import { DatePicker } from 'antd';`, ...options });
const shadcn = (props) => react(`<Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger asChild><button id="d" type="button" className="btn">{date ? date.toLocaleDateString('en-US', { dateStyle: 'long' }) : <span>Pick a date</span>}</button></Popover.Trigger>
  <Popover.Portal><Popover.Content style={{ background: '#fff', border: '1px solid' }}><DayPicker mode="single" selected={date ?? undefined} onSelect={(d) => { set(d ?? null); setOpen(false); }} ${props} /></Popover.Content></Popover.Portal></Popover.Root>`,
{ css: ['react-day-picker/src/style.css'], imports: `import { Popover } from 'radix-ui'; import { DayPicker } from 'react-day-picker';` });

export const CALENDARS = [
  // ── Boxes that take typing ────────────────────────────────────────────────
  { name: 'flatpickr, typing allowed, European format', page: flatpickr('', `{ allowInput: true, dateFormat: 'd.m.Y' }`), ...picked },
  { name: 'flatpickr, typing allowed, reads "03/2021" as January', page: flatpickr('placeholder="Pick a date"', `{ allowInput: true, dateFormat: 'Y-m-d' }`), ...picked },
  { name: 'jQuery UI, typed', page: jqueryUi('', '{}'), ...picked },
  { name: 'jQuery UI, typed, day first', page: jqueryUi('', `{ dateFormat: 'dd/mm/yy' }`), ...picked },
  { name: 'bootstrap-datepicker, typed', page: bootstrap('Start date', '', '{ autoclose: true }'), ...picked },
  { name: 'vanillajs-datepicker, typed', page: classic(field('Start date'), `const dp = new Datepicker(document.querySelector('#d'), { autohide: true }); window.picked = () => ymd(dp.getDate());`, { css: ['vanillajs-datepicker/dist/css/datepicker.css'], scripts: ['vanillajs-datepicker/dist/js/datepicker.js'] }), ...picked },
  { name: 'react-datepicker, typed', page: reactDatepicker(''), ...picked },
  { name: 'react-datepicker, typed, ISO format without a hint', page: reactDatepicker('dateFormat="yyyy-MM-dd"'), ...picked },
  { name: 'MUI date picker: month, day and year are parts of one box', page: mui('<DatePicker value={date} onChange={(d) => set(d)} slotProps={{ textField: { id: "d" } }} />'), ...picked },
  { name: 'MUI date picker in German: Tag, Monat and Jahr are parts of one box', page: mui('<DatePicker value={date} onChange={(d) => set(d)} slotProps={{ textField: { id: "d" } }} />', { label: 'Eintrittsdatum', german: true }), pick: /^Eintrittsdatum/, ...picked },
  { name: 'Ant Design', page: antd(''), ...picked },
  { name: 'Ant Design, month only', page: antd('picker="month"', { label: 'From' }), pick: /From/, ...month(STARTED, '2018-06') },
  { name: 'React Aria date picker', page: react(`<DatePicker aria-label="Start date" value={date} onChange={(d) => set(d)}><Group><DateInput>{(s) => <DateSegment segment={s} />}</DateInput><Button>▼</Button></Group><AriaPopover><Dialog><Calendar><header><Button slot="previous">‹</Button><Heading /><Button slot="next">›</Button></header><CalendarGrid>{(d) => <CalendarCell date={d} />}</CalendarGrid></Calendar></Dialog></AriaPopover></DatePicker>`,
    { imports: `import { DatePicker, Group, DateInput, DateSegment, Button, Popover as AriaPopover, Dialog, Calendar, Heading, CalendarGrid, CalendarCell } from 'react-aria-components';` }), ...picked },

  // ── A calendar and nothing else ───────────────────────────────────────────
  { name: 'flatpickr, read-only', page: flatpickr('', '{}'), ...picked },
  { name: 'flatpickr, read-only, in German on an English page', page: flatpickr('', `{ locale: 'de', dateFormat: 'd.m.Y' }`, { scripts: ['flatpickr/dist/flatpickr.js', 'flatpickr/dist/l10n/de.js'] }), ...picked },
  { name: 'flatpickr, a second box shows the date in words', page: flatpickr('', `{ altInput: true, altFormat: 'F j, Y' }`), ...picked },
  { name: 'flatpickr, months', page: flatpickr('', `{ plugins: [new monthSelectPlugin({ shorthand: true, dateFormat: 'm/Y' })] }`), ...month(LONG_AGO, '2012-08') },
  { name: 'jQuery UI, read-only, with lists for month and year', page: jqueryUi('readonly', `{ changeMonth: true, changeYear: true, yearRange: 'c-60:c+10' }`), ...picked },
  { name: 'jQuery UI, read-only, arrows only', page: jqueryUi('readonly', '{}'), ...picked },
  { name: 'Freshteam: bootstrap-datepicker, read-only, years ago', page: bootstrap('Started on', 'readonly data-provide="datepicker"', `{ autoclose: true, format: 'MM dd, yyyy', endDate: '0d' }`), ...month(LONG_AGO, '2012-08') },
  { name: 'bootstrap-datepicker, months', page: bootstrap('Started on', 'readonly', `{ autoclose: true, format: 'mm/yyyy', minViewMode: 1 }`), ...month(LONG_AGO, '2012-08') },
  { name: 'Apploi: react-datepicker, no typing, though "Start Date" stands in the box', page: reactDatepicker('placeholderText="Start Date" showYearDropdown isClearable showPopperArrow={false} onChangeRaw={(e) => e?.preventDefault?.()}'), ...picked },
  { name: 'Apploi: react-datepicker, no typing, though "Select a date" stands in the box', page: reactDatepicker('placeholderText="Select a date" showYearDropdown isClearable showPopperArrow={false} onChangeRaw={(e) => e?.preventDefault?.()}', { label: 'What is the earliest date you can start?' }), ...picked },
  { name: 'Apploi: react-datepicker, no typing, ten years ago: its list of years hangs under the title', page: reactDatepicker('placeholderText="Start Date" showYearDropdown isClearable showPopperArrow={false} onChangeRaw={(e) => e?.preventDefault?.()}'), ...month(LONG_AGO, '2012-08'), within: 2500 },
  { name: 'react-datepicker, no typing, though its format stands in the box', page: reactDatepicker('placeholderText="MM/DD/YYYY" isClearable onChangeRaw={(e) => e?.preventDefault?.()}'), ...picked },
  { name: 'react-datepicker, no typing, lists for month and year, though its format stands in the box', page: reactDatepicker('placeholderText="MM/DD/YYYY" showMonthDropdown showYearDropdown dropdownMode="select" onChangeRaw={(e) => e?.preventDefault?.()}'), ...picked },
  { name: 'Phenom: react-datepicker, months, no typing', page: reactDatepicker('dateFormat="MM/yyyy" showMonthYearPicker onChangeRaw={(e) => e?.preventDefault?.()} onKeyDown={(e) => e.preventDefault()}', { label: 'From' }), pick: /From/, ...month(LONG_AGO, '2012-08') },
  { name: 'react-datepicker, no typing, lists for month and year', page: reactDatepicker('showMonthDropdown showYearDropdown dropdownMode="select" onChangeRaw={(e) => e?.preventDefault?.()} onKeyDown={(e) => e.preventDefault()}'), ...picked },
  { name: 'react-datepicker behind a button', page: reactDatepicker('customInput={<button type="button" aria-haspopup="dialog">{date ? ymd(date) : "Select date"}</button>}'), ...picked },
  { name: 'MUI on a phone: a window with a calendar', page: mui('<MobileDatePicker value={date} onChange={(d) => set(d)} slotProps={{ textField: { id: "d" } }} />'), ...picked },
  { name: 'shadcn: a button that opens a calendar', page: shadcn(''), ...picked },
  { name: 'shadcn: a button that opens a calendar with lists', page: shadcn('captionLayout="dropdown" startMonth={new Date(1960, 0)} endMonth={new Date(2035, 11)}'), ...picked },
  { name: 'Pikaday, read-only', page: classic(field('Start date', 'readonly'), `const pk = new Pikaday({ field: document.querySelector('#d') }); window.picked = () => ymd(pk.getDate());`, { css: ['pikaday/css/pikaday.css'], scripts: ['pikaday/pikaday.js'] }), ...picked },
  { name: 'air-datepicker, read-only', page: classic(field('Start date', 'readonly'), `const en = { days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], daysMin: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], today: 'Today', clear: 'Clear', dateFormat: 'MM/dd/yyyy', timeFormat: 'hh:mm aa', firstDay: 0 };
    const dp = new AirDatepicker('#d', { locale: en, autoClose: true }); window.picked = () => ymd(dp.selectedDates[0]);`, { css: ['air-datepicker/air-datepicker.css'], scripts: ['air-datepicker/air-datepicker.js'] }), ...picked },
  { name: 'Cornerstone: only choosing a day closes the calendar, and what is typed counts only while it is closed', page: react(`<Dates set={set} />`, { label: 'Start Date', setup: `
    function Dates({ set }) {
      const [text, setText] = useState(''), [open, setOpen] = useState(false), [at, setAt] = useState(new Date(2026, 11, 1));
      const turn = (by) => setAt((a) => new Date(a.getFullYear(), a.getMonth() + by, 1)), days = new Date(at.getFullYear(), at.getMonth() + 1, 0).getDate();
      const commit = () => { const m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/.exec(text); if (m) set(new Date(+m[3], m[1] - 1, +m[2])); else setText(''); };
      const choose = (d) => { setOpen(false); setText(d.toLocaleDateString('en-US')); set(d); };
      return <span className="p-input-wrapper"><input id="d" type="text" value={text} onChange={(e) => setText(e.target.value)} onBlur={() => { if (!open) commit(); }} /><span className="p-calendar p-icon-calendar" style={{ padding: 8 }} onClick={() => setOpen(true)}>▦</span>
        {open && <div className="p-calendar-panel" style={{ position: 'absolute', background: '#fff', border: '1px solid' }}><button type="button" aria-label="Previous Month" onClick={() => turn(-1)}>‹</button><button type="button" aria-label="Next Month" onClick={() => turn(1)}>›</button><div className="DayPicker-Caption">{at.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
          <div role="rowgroup">{Array.from({ length: days }, (_, i) => <span key={i} role="gridcell" style={{ display: 'inline-block', width: 24 }} onClick={() => choose(new Date(at.getFullYear(), at.getMonth(), i + 1))}>{i + 1}</span>)}</div></div>}</span>;
    }` }), pick: /^Start Date/, ...month(STARTED, '2018-06') },
  { name: 'react-day-picker that is always open, no space between its days', page: react('<DayPicker mode="single" selected={date ?? undefined} onSelect={(d) => set(d ?? null)} />', { label: 'When could you start?', css: ['react-day-picker/src/style.css'], imports: `import { DayPicker } from 'react-day-picker';` }), pick: /^When/, ...picked },
  { name: 'JOIN: a calendar that is always open (Ark UI), no box at all', page: react(`<DatePicker.Root inline open value={date ? [date] : []} onValueChange={(e) => set(e.value[0] ?? null)}><DatePicker.Content><DatePicker.View view="day"><DatePicker.Context>{(api) => <><DatePicker.ViewControl><DatePicker.PrevTrigger>‹</DatePicker.PrevTrigger><DatePicker.ViewTrigger><DatePicker.RangeText /></DatePicker.ViewTrigger><DatePicker.NextTrigger>›</DatePicker.NextTrigger></DatePicker.ViewControl>
      <DatePicker.Table><DatePicker.TableHead><DatePicker.TableRow>{api.weekDays.map((w, i) => <DatePicker.TableHeader key={i}>{w.short}</DatePicker.TableHeader>)}</DatePicker.TableRow></DatePicker.TableHead><DatePicker.TableBody>{api.weeks.map((w, i) => <DatePicker.TableRow key={i}>{w.map((d, j) => <DatePicker.TableCell key={j} value={d}><DatePicker.TableCellTrigger>{d.day}</DatePicker.TableCellTrigger></DatePicker.TableCell>)}</DatePicker.TableRow>)}</DatePicker.TableBody></DatePicker.Table></>}</DatePicker.Context></DatePicker.View></DatePicker.Content></DatePicker.Root>`,
    { label: 'When could you start?', imports: `import { DatePicker } from '@ark-ui/react/date-picker';` }), ...picked },
];

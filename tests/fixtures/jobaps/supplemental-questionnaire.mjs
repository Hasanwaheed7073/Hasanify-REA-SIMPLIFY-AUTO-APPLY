import { htmlPage } from '../../harness/pages.mjs';
import { readAs, retype } from '../hirebridge/_webforms.mjs';

/**
 * JobAps (www.jobapscloud.com/<agency>/sup/PrintSQ.asp): the questions an agency adds to a job, after two live
 * questionnaires of one county. Every line is a row of its own inside one big box: first the question, then the
 * answers, and a list of choices has ONE ROW PER CHOICE. Nothing encloses a question and its answers together; the
 * page says what belongs together with aria-labelledby="QUESTTEXT<n> MCANSWER<n>_<k>". Rows of one question even
 * share an id. The two name boxes on top have their words in the table row BELOW them.
 * Real: tags, ids, names, classes, attributes, handlers, the printed head. Invented: agency, job, the questions
 * (worded like the usual ones), the box to tick at the end (class CC seen in the page's script names only).
 */
const RESET = "if(document.forms[0].resetval)document.forms[0].resetval.value='1'";
const rows = [], names = {};
let nr = 95490, id = 138380, count = 0;
const row = (inner) => rows.push(`<div class="SQRow" name="Presentation_${nr}" id="Presentation_${nr}"> <div class="SQCell"> ${inner} </div></div>`);
function ask(key, kind, words, options = [], { sub = false, must = 1 } = {}) {
  nr++; id++;
  names[key] = { kind, name: `${kind}${id}`, options };
  row(`<a name="${id}"></a> <div id="QUEST${id}" class="branch" name="QUEST${id}"><div>${sub ? ' ' : `${++count}.`}</div><div id="QUESTTEXT${id}"><p>${words}</p> <input type="hidden" id="REQ${id}" name="REQ${id}" value="${must}_${kind}"></div></div>`);
  if (kind === 'YN') row(['Yes', 'No'].map((t, i) => `<input type="radio" id="YN${id}_${i + 1}" name="YN${id}" value="${i + 1}" onchange="${RESET}" aria-labelledby="QUESTTEXT${id} YNANSWER${id}_${i + 1}"> <label id="YNANSWER${id}_${i + 1}" for="YN${id}_${i + 1}">${t}</label>`).join(' '));
  if (kind === 'MC') options.forEach((t, i) => row(`<input type="radio" id="MC${id}_${i + 1}" value="${i + 1}" onchange="${RESET}" name="MC${id}" aria-labelledby="QUESTTEXT${id} MCANSWER${id}_${i + 1}"> <label id="MCANSWER${id}_${i + 1}" for="MC${id}_${i + 1}">${t}</label><br>`));
  if (kind === 'TX') row(`<div> <div id="QuestionWrapper${nr}--"> <input type="text" name="TX${id}" size="80" maxlength="80" value="" onchange="${RESET}" aria-labelledby="QUESTTEXT${id}"> </div> </div>`);
  if (kind === 'TA') row(`<div> <div id="QuestionWrapper${nr}--"> <textarea name="TA${id}" cols="20" rows="6" onchange="${RESET}" wrap="soft" aria-labelledby="QUESTTEXT${id}"></textarea> </div> </div>`);
  if (kind === 'CC') row(`<input type="checkbox" id="checkCC${id}" value="1" onchange="${RESET}" aria-labelledby="QUESTTEXT${id}"> <input type="hidden" name="CC${id}" value="">`);
}
const say = (html) => { nr++; id++; row(`<br> <div id="QUEST${id}" class="branch" name="QUEST${id}"><div> </div><div id="QUESTTEXT${id}">${html}<input type="hidden" id="REQ${id}" name="REQ${id}" value="0_"></div></div> <br>`); };

say('<p align="center"><strong><span>Data Analyst II</span></strong></p> <p align="center"><strong><span>Supplemental Questionnaire</span></strong></p> <p align="center"><strong><span>2026-15120-01</span></strong></p>');
say('<p><span><strong>PART I – Minimum Qualifications (UNSCORED)</strong></span></p> <p><span>This section will be used for screening purposes and will not be scored.</span></p>');
ask('bachelor', 'YN', "Do you possess the equivalent of a Bachelor's degree or higher from an accredited university or college?");
ask('major', 'TX', 'What was your major course of study?', [], { sub: true, must: 0 });
ask('accounting', 'YN', "Do you possess the equivalent of an Associate's degree with major course work in accounting?"); // his degrees are in other subjects
ask('education', 'MC', 'What is the highest level of education you have completed?', ['High school diploma or equivalent', 'Some college', "Associate's degree", "Bachelor's degree", "Master's degree", 'Doctorate']);
ask('years', 'MC', 'How many years of professional work experience do you have?', ['Less than one year', 'One to three years', 'Four to six years', 'Seven years or more']);
ask('license', 'YN', "Do you possess a valid California Class C driver's license?");
ask('authorized', 'YN', 'Are you legally authorized to work in the United States?');
ask('worked', 'MC', 'Have you ever been employed by the County of Larkspur?', ['Yes, I am a current County employee', 'Yes, I am a former County employee', 'No, I have never worked for the County']);
ask('convicted', 'YN', 'Have you ever been convicted of a misdemeanor or felony?');
ask('convictedWhat', 'TA', 'If you answered yes, please explain.', [], { sub: true, must: 0 });
say('<p><span><strong>PART II - Relevant Training and Experience (SCORED)</strong></span></p> <p><span>Your answers below will determine your place on the eligible list.</span></p>');
ask('bids', 'MC', 'Which statement best describes your experience evaluating written bids?', ['I have no experience performing this task', 'I have performed this task under supervision', 'I have performed this task independently', 'I have trained others in performing this task']);
ask('essay', 'TA', 'Describe your experience preparing statistical reports for elected officials. Include the employer and your role.');
ask('source', 'MC', 'How did you learn about this job opportunity?', ['County website', 'CalOpps', 'Indeed', 'LinkedIn', 'Friend or relative', 'Other']);
ask('truth', 'CC', 'I certify that all of my answers are true and that I wrote them myself.');
say('<p align="center"><em>Please Save &amp; Continue to move forward to the next tab.</em></p>');

const page = () => htmlPage(`<div> <form> <div id="PrintDiv"> <table width="100%"> <tbody><tr> <td width="50%" align="left"> <input type="button" value="Print"> </td> <td width="50%" align="right"> <input type="button" value="Close"><br> </td> </tr> </tbody></table> </div> </form>
<table width="100%"> <tbody><tr> <td rowspan="5" width="120"> </td> <td align="center"> <hr> Larkspur County Human Resources Department</td> <td rowspan="5" width="120"></td> </tr> <tr> <td align="center"></td> </tr> <tr> <td align="center">#2026-15120-01<br> <br> </td> </tr> <tr> <td align="center"> <hr> Supplemental Questionnaire <br> <br> </td> </tr> </tbody></table>
<table border="0" cellspacing="0" cellpadding="0" width="90%" align="center"> <tbody><tr> <td width="50%"> <input type="input" size="35"></td> <td align="left"> <input type="input" size="30"></td> </tr> <tr> <td>Last Name</td> <td align="left">First Name</td> </tr> <tr> <td colspan="2" height="20"> </td> </tr> </tbody></table>
<table border="0" cellspacing="0" cellpadding="0" width="100%"> <tbody><tr> <td> <div id="SQTable" class="SQTable">${rows.join('\n')}</div> </td> </tr> </tbody></table> </div>
<script>
const names = ${JSON.stringify(names)};
document.querySelectorAll('[id^=checkCC]').forEach((c) => c.addEventListener('change', () => { document.getElementsByName(c.id.slice(5))[0].value = c.checked ? '1' : ''; }));
window.__answers = () => {
  const [lastName, firstName] = [...document.querySelectorAll('input[size="35"], input[size="30"]')].map((x) => x.value), out = { lastName, firstName };
  for (const [key, { kind, name, options }] of Object.entries(names)) {
    const els = [...document.getElementsByName(name)], on = els.find((x) => x.checked);
    out[key] = kind === 'YN' ? (on ? ['Yes', 'No'][on.value - 1] : '') : kind === 'MC' ? (on ? options[on.value - 1] : '') : els[0].value;
  }
  return out;
};</script>`, { title: 'Supplemental Questionnaire', head: '<style>body{font:14px Arial}.SQTable{width:95%}.SQRow{display:block}.SQCell{padding:2px 6px}.branch>div{display:inline}.branch p{display:inline}</style>' });

const url = 'https://www.jobapscloud.com/Larkspur/sup/PrintSQ.asp?sqoID=6201&R1=2026&R2=15120&R3=01&SorQ=S&Print=Y&JobTitle=';
const expect = {
  bachelor: 'Yes', major: /^(Statistics|Mathematics)$/, education: "Master's degree", years: 'Seven years or more', authorized: 'Yes',
  accounting: (v) => v !== 'Yes', worked: (v) => ['', 'No, I have never worked for the County'].includes(v), source: 'LinkedIn', // whether the applicant worked there is only known from the list of jobs
};
// Conviction, a licence the profile doesn't know, a scored statement, an essay, a certification.
const blank = ['license', 'convicted', 'convictedWhat', 'bids', 'essay', 'truth'];
const pick = (page, key, text) => page.click(`#${names[key].name}_${(names[key].kind === 'YN' ? ['Yes', 'No'] : names[key].options).indexOf(text) + 1}`);
async function person(page) {
  for (const key of ['bachelor', 'authorized']) await pick(page, key, 'Yes');
  await page.type(`[name=${names.major.name}]`, 'Statistics');
  for (const key of ['education', 'years', 'source']) await pick(page, key, expect[key]);
}

export default [
  {
    name: 'JobAps — supplemental questionnaire, one row per choice', url, page, expect, blank, human: person,
    steps: (tab, { problems }) => readAs(tab, problems, { company: /Larkspur/, ats: 'JobAps', title: (t) => !/questionnaire/i.test(t) }),
  },
  {
    name: 'JobAps — supplemental questionnaire, the words for the name boxes stand below them', url, page, expect: { lastName: 'Testwell', firstName: 'Jordan' },
    async human(page) { await page.type('input[size="35"]', 'Testwell'); await page.type('input[size="30"]', 'Jordan'); },
  },
  {
    name: 'JobAps — supplemental questionnaire, the applicant changes answers', url, page,
    expect: { bachelor: 'No', major: 'Applied Statistics', authorized: 'Yes', education: "Bachelor's degree" }, blank,
    async human(page) { await person(page); await this.change(page); },
    async change(page) { await pick(page, 'bachelor', 'No'); await retype(page, `[name=${names.major.name}]`, 'Applied Statistics'); await pick(page, 'education', "Bachelor's degree"); },
    async steps(tab) {
      await this.change(tab.page);
      await tab.settle();
      await tab.fill();
    },
  },
];

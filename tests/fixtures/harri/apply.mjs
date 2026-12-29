/**
 * Harri: a cook in Austin (the visitor seems to be in Pakistan, as on the live page), a server in the UK with the site's chat window
 * open and a second document to upload, and the window that asks for the code sent to the phone.
 */
import { apply, at, byHand, frameOf, resumeFile, SECTIONS as S, BASIC } from './_apply.mjs';
import { readAs } from '../fountain/_tools.mjs';

const wait = { before: async (tab) => { await frameOf(tab.page); } };
export default [
  {
    name: 'Harri — cook, one window with a sign-up frame', url: at('Sunny-Side-Diner-Riverside', 2836317, 'cook'), ...wait,
    page: apply({ brand: 'Sunny Side Diner Riverside', job: 'Cook', place: '100 Riverside Dr, Austin, Texas 78704, United States', country: 'pk', sections: [S.resume(), S.matrix(), S.questions({ list: [
      { key: 'authorized', id: 841, type: 'yesno', text: 'Are you legally authorized to work in the United States?' },
      { key: 'eighteen', id: 842, type: 'yesno', text: 'Are you at least 18 years old?' },
      { key: 'heard', id: 843, type: 'single', required: false, text: 'How did you hear about us?', options: ['Indeed', 'LinkedIn', 'A friend who works here', 'I am a guest'] },
      { key: 'line_years', id: 844, type: 'single', text: 'How many years have you worked on the line?', options: ['Less than 1 year', '1-2 years', '3 years or more'] },
      { key: 'stations', id: 845, type: 'multi', text: 'Which stations have you worked?', options: ['Grill', 'Fryer', 'Prep', 'None of these'] },
      { key: 'why', id: 846, type: 'text', text: 'What does good hospitality mean to you?' },
    ] }), S.consent()] }),
    expect: { ...BASIC, authorized: 'Yes', eighteen: 'Yes', heard: 'LinkedIn', resume: 'Jordan_Testwell_Resume.pdf' }, blank: ['password', 'availability', 'line_years', 'stations', 'why', 'consent'],
    human: (page) => byHand(page, { yes_no_answer841_: 'Yes', yes_no_answer842_: 'Yes', single_answer843_: 'LinkedIn' }, resumeFile()),
  },
  {
    name: 'Harri — which job at which employer', url: at('Copper-Kettle-Kitchen-Soho', 2800054, 'server'), ...wait,
    page: apply({ brand: 'Copper Kettle Kitchen Soho', job: 'Server', place: '1 Greek Street, London, United Kingdom', sections: [S.resume()] }), expect: { first_name: 'Jordan' },
    steps: (tab, { problems }) => readAs(tab, problems, { company: 'Copper Kettle Kitchen Soho', title: 'Server', ats: 'Harri' }), human: (page) => byHand(page),
  },
  {
    name: 'Harri — UK job, second document, chat window open', url: at('Copper-Kettle-Kitchen-Soho', 2800055, 'bartender'), ...wait,
    page: apply({ brand: 'Copper Kettle Kitchen Soho', job: 'Bartender', place: '1 Greek Street, London, United Kingdom', chat: true, sections: [S.resume({ optional: false }), S.eligibility(), S.document({ what: 'Personal Licence' })] }),
    expect: { ...BASIC, resume: 'Jordan_Testwell_Resume.pdf' }, blank: ['password', 'uk_status', 'document', 'chat'],
    human: (page) => byHand(page, {}, resumeFile()),
  },
  {
    name: 'Harri — code sent to the phone', url: at('Sunny-Side-Diner-Riverside', 2836318, 'host'), page: apply({ brand: 'Sunny Side Diner Riverside', job: 'Host', place: 'Austin, Texas', sections: [], code: true }),
    expect: {}, blank: ['code'], human: async () => {},
  },
];

/**
 * Oracle Recruiting Cloud, first step: only an e-mail address and the terms. Markup copied
 * from two live sites: the honeypot is a real, hidden text box, and the chat helper leaves
 * its own hidden boxes (marked as required) in the page.
 */
import { appPage } from '../../harness/pages.mjs';
import { CX, url, write } from './_cx.mjs';

const page = () => appPage(`${CX}
function Terms() {
  const data = useStore();
  return <div className="apply-flow-agreements__row"><label className="input-row legal-disclaimer-container" aria-labelledby="agreements-checkbox-label" htmlFor="legal-disclaimer-checkbox"><input type="checkbox" className="input-row__hidden-control" style={HIDDEN} id="legal-disclaimer-checkbox" aria-labelledby="legal-disclaimer-checkbox-label" required checked={!!data.terms} onChange={(e) => set('terms', e.target.checked || null)} />
    <span className="apply-flow-input-checkbox apply-flow-input-checkbox--focus-enabled" id="legal-disclaimer-checkbox-label"><span className="apply-flow-input-checkbox__button"></span><span className="apply-flow-input-checkbox__label apply-flow-input-checkbox__label--required">I agree with the <a href="#terms">terms and conditions</a></span></span></label></div>;
}
const Trap = () => <div className="input-row input-row--text input-row--invisible" style={{ position: 'absolute', left: -9999, height: 1, overflow: 'hidden' }}><form-element-label><label className="input-row__label" htmlFor="honey-pot-1" aria-labelledby="labelText-honey-pot-1"><span className="input-row__linebreak" id="labelText-honey-pot-1">honeypot</span></label></form-element-label><div className="input-row__control-container"><input className="input-row__control" id="honey-pot-1" name="honey-pot" type="text" aria-hidden="true" tabIndex="-1" onInput={(e) => set('honey-pot', e.target.value)} /></div></div>;
const Chat = () => <div className="oda-chat-widget" style={{ display: 'none' }}><textarea id="oda-work-summary-text-area|input" required onInput={(e) => set('chat', e.target.value)}></textarea><textarea id="oda-chat-user-text-input" role="combobox" aria-expanded="false" aria-controls="oda-chat-suggestions-list" placeholder="Type a message" onInput={(e) => set('chat', e.target.value)}></textarea><ul id="oda-chat-suggestions-list" role="listbox"></ul></div>;
mount(<><Page><h1 className="ui-helper-hidden-accessible" style={{ position: 'absolute', left: -9999 }}>Authentication screen.</h1><div className="apply-flow-block email-verification"><h2 className="heading">Enter your email to get started</h2>
  <Text name="primary-email" label="Email Address" type="email" auto="email" required /><Trap /><Terms /><button type="button" className="button button--primary"><span className="button__label">Next</span></button></div></Page><Chat /></>);`, { title: 'Senior Data Analyst - Apply | Acme Careers' });

export default {
  name: 'Oracle — e-mail step', url: url('email'), page,
  expect: { 'primary-email': 'jordan.testwell@example.com' },
  blank: ['honey-pot', 'terms', 'chat'],
  human: (page) => write(page, 'Email Address', 'jordan.testwell@example.com'),
};

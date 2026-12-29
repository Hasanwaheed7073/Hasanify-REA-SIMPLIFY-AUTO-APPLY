import { htmlPage } from '../../harness/pages.mjs';

/** The simplest case, and the model to copy: a plain company form with native controls. */
export default {
  name: 'Generic — plain HTML form',
  url: 'https://careers.acme.example/apply/42',
  page: htmlPage(`
    <h1>Senior Data Analyst</h1>
    <form>
      <p><label for="fn">First name *</label><input id="fn" name="first" required></p>
      <p><label for="ln">Last name *</label><input id="ln" name="last" required></p>
      <p><label for="em">Email *</label><input id="em" name="email" type="email" required></p>
      <p><label for="ph">Phone</label><input id="ph" name="phone" type="tel"></p>
      <p><label for="cv">Resume</label><input id="cv" name="resume" type="file" accept=".pdf,.docx"></p>
      <p><label for="au">Are you legally authorized to work in the United States?</label>
        <select id="au" name="auth"><option value="">Please select</option><option value="y">Yes</option><option value="n">No</option></select></p>
      <fieldset><legend>Will you now or in the future require sponsorship?</legend>
        <label><input type="radio" name="spons" value="yes"> Yes</label>
        <label><input type="radio" name="spons" value="no"> No</label></fieldset>
      <p><label for="why">Why do you want to work here?</label><textarea id="why" name="why"></textarea></p>
      <button type="submit">Submit application</button>
    </form>`),
  // What the site must end up with (the keys are the form's own field names).
  expect: {
    first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: /512.?555.?0143/,
    resume: 'Jordan_Testwell_Resume.pdf', auth: 'y', spons: 'no',
  },
  // Must be left for the applicant.
  blank: ['why'],
};

/**
 * iCIMS, the resume box of the candidate profile. Choosing a file posts the whole form at once;
 * the server reads the resume and loads the page again, with what it read filled in. On the new
 * page the file box is still there and empty; what says that the resume has arrived is the file
 * name, the "Replace Resume" button, the hidden field PortalProfileFields.Resume and
 * "resumeSubmitted=1" in the address. The markup is a published capture of a live portal; that the
 * empty file box stays is taken from another extension's bug reports, which describe the endless
 * loop this page checks for: every reload attaches the resume again.
 */
import { frame, go, inner, put, ready, row, section, site, text, url, wait, JOB } from './_icims.mjs';

const P = 'PersonProfileFields.', R = 'PortalProfileFields.Resume', hidden = (on) => (on ? '' : ' iCIMS_NoDisplay');
const page = () => {
  const server = { uploads: 0 };
  return site('candidate?from=login&eem=a1b2c3&accept_gdpr=1', { candidate(req, u) {
    if (req.method() === 'POST') {
      if (!u.searchParams.has('uploadResume')) return 'A person has to press Submit Profile';
      server.uploads++;
      return { ...go(`candidate?from=profilebuilder&resumeSubmitted=1&hrs=1&eem=d4e5f${server.uploads}`), delay: 300 };
    }
    const done = u.searchParams.has('resumeSubmitted'), read = (v) => (done ? v : '');
    return frame(0, `<h1 class="iCIMS_Header">Candidate Profile</h1><p class="iCIMS_InfoMsg">A field marked with * indicates that the information is required.</p>
    <form id="profileForm" name="profileForm" method="post" accept-charset="utf-8" enctype="multipart/form-data" action="${JOB}/candidate?from=login&amp;in_iframe=1">
    <div class="iCIMS_ResumeSection" role="group" aria-labelledby="label_${R}_File"><h2 class="iCIMS_SubHeader iCIMS_SubHeader_Candidate">Resume</h2>
      <div class="iCIMS_InfoMsg"><label id="label_${R}_File">Please select your resume from one of the following:</label></div>
      <div id="${R}_Loading" class="iCIMS_NoDisplay iCIMS_loadingImageResume"><div class="iCIMS_loadingImageResumeText">Parsing resume, please wait...</div></div>
      <div class="iCIMS_ResumeContentDiv" id="${R}_Content"><input id="${R}" name="${R}" type="hidden" value="${done}"><input id="${R}_FileName" name="${R}_FileName" type="hidden" value="${read('Resume202612291130.pdf')}">
        <div id="${R}_CurrentFile"><div id="${R}_FileNameLabel" class="iCIMS_CurrentFile${hidden(done)}"><span>${read('Resume202612291130.pdf')}</span></div>
          <div id="${R}_DeleteButtonSpan" class="iCIMS_FileUploadDeleteButtonContainer${hidden(done)}"><button id="${R}_Button" type="button" class="small iCIMS_Button iCIMS_DeleteButton iCIMS_SecondaryButton">Replace Resume</button></div></div>
        <div id="${R}_UploadButtons" class="upload-buttons${hidden(!done)}"><div class="iCIMS_FileUploadButtonBlock ${R}_local_ButtonContainer localButton"><div tabindex="0" class="iCIMS_FileFieldButton iCIMS_SecondaryButton iCIMS_resumeUpload"><span>My Computer (Opens new window)</span>
          <input type="file" id="${R}_File" name="${R}_File" tabindex="-1" aria-labelledby="label_${R}_File" aria-required="true" onchange="pageDirtyFlag=true; document.getElementById('${R}_Loading').classList.remove('iCIMS_NoDisplay'); this.form.action += '&amp;uploadResume=1'; this.form.submit();"></div></div>
          <button type="button">Google Drive</button><button type="button">Dropbox</button></div></div></div>
    ${section('Enter your information', row(P + 'FirstName', 'First Name', text(P + 'FirstName', { ac: 'given-name', value: read('Jordan'), required: 1 }), { required: 1 }) + row(P + 'LastName', 'Last Name', text(P + 'LastName', { ac: 'family-name', value: read('Testwell'), required: 1 }), { required: 1 }) + row(P + 'Email', 'Email', text(P + 'Email', { type: 'email', ac: 'email', value: 'jordan.testwell@example.com', required: 1 }), { required: 1 }) + row('rcf2268', 'LinkedIn Profile URL', text('rcf2268', { type: 'url', max: 512 })))}
    <div class="iCIMS_ButtonRow"><input type="submit" id="cp_form_submit_i" class="iCIMS_PrimaryButton" name="profileButton" value="Submit Profile"></div></form>`, { server });
  } });
};
const LINK = 'https://www.linkedin.com/in/jordan-testwell-example';

export default {
  name: 'iCIMS — resume box that posts the form and loads the page again', url, page,
  expect: { uploads: '1', [P + 'FirstName']: 'Jordan', [P + 'LastName']: 'Testwell', [P + 'Email']: 'jordan.testwell@example.com', rcf2268: LINK },
  // In an endless loop the page never comes to rest: watch for 15 seconds, then look at what the server got.
  async before(tab) { await ready(tab); const settle = tab.settle; tab.settle = (o) => settle.call(tab, { ...o, quiet: 5500, timeout: 15000 }).catch(() => {}); },
  async steps(tab, { problems }) {
    const sent = tab.requests.filter((r) => /uploadResume=1/.test(r.url)).length;
    if (sent > 1) problems.push(`the resume was sent, and the page loaded again, ${sent} times within 15 seconds`);
  },
  async human(page) {
    const [chooser] = await Promise.all([page.waitForFileChooser(), inner(page).click('.iCIMS_FileFieldButton')]);
    await chooser.accept([new URL('../../package.json', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replaceAll('%20', ' ')]);
    while (!/resumeSubmitted=1/.test(inner(page)?.url() ?? '')) await wait(100);
    await inner(page).waitForSelector('#rcf2268');
    await put(page, 'rcf2268', LINK);
  },
};

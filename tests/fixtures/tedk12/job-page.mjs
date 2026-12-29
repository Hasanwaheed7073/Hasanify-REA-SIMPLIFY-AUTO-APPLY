import { htmlPage } from '../../harness/pages.mjs';
import { readAs } from '../hirebridge/_webforms.mjs';

/**
 * TalentEd Hire / PowerSchool Applicant Tracking (<district>.tedk12.com/hire/ViewJob.aspx?JobID=…), the public page
 * of a job, after one live page. Beside the job stands "Tell a Friend": the applicant sends the job to somebody else.
 * The words above the boxes are plain <p>, not labels. Real: markup, ids, names, texts of the boxes. Invented:
 * district and job. ASP.NET; "Send" is a script, "Apply for this Position" a submit button that leads to the sign-in.
 */
const tab = (id, page, text, on) => `<li id="oApplicantProfileTabs_li${id}" class="${on ? 'active accentCustom' : 'altCustom'}"> <a href="${page}"> <span class="tabInside">${text}</span></a></li>`;
const line = (id, q, a) => `<tr> <td id="lbl${id}" class="Question">${q}</td> <td class="Answer Long"> ${a} </td> </tr>`;
const page = htmlPage(`<div class="wrapper"> <form name="frmDisplayJob" method="post" action="./ViewJob.aspx?JobID=2417" id="frmDisplayJob"> <input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="">
<div class="content"> <div id="applicantHeader_divLogin" class="fullPanel altCustom"> <input type="submit" name="applicantHeader:oSmallLogin:btnAuth0SignIn" value="Sign In / Sign Up" class="button cos-button-secondary"> <span class="panelContent"><span id="applicantHeader_lblDistrictLinks"><a href="#">Otter Bend Public Schools</a> | <a href="index.aspx">Job Listings</a></span></span> </div>
<ul id="tabs"> ${tab('Home', 'index.aspx', 'Job Listings', 1)}${tab('Profile', 'ViewProfile.aspx', 'Profile')}${tab('Status', 'ViewJobHistory.aspx', 'Application Status')}${tab('Reference', 'ViewReferences.aspx', 'References')}${tab('Document', 'ViewDocuments.aspx', 'Documents')} </ul>
<input name="txtHiddenJobID" type="hidden" id="txtHiddenJobID" value="2417">
<div class="subPanel altCustom"> <span class="panelContent"> <h5 id="lblApplyNow">Apply Now</h5> <p> <input type="submit" name="cmdApplyforPosition" value="Apply for this Position" id="cmdApplyforPosition" class="button cos-button-secondary"> </p> </span> </div>
<div class="subPanel"> <span class="panelContent"> <h5 id="lblTellFriend">Tell a Friend</h5> <div> <p id="lblTellFriendDesc">Do you know someone who should apply for this job? We'll send an email with a link to it.</p>
<p id="lblTellFriendRecName">Recipient's Name</p> <input name="txtFriendName" type="text" id="txtFriendName" size="20" maxlength="50">
<p id="lblTellFriendRecEmail">Recipient's Email</p> <input name="txtFriendEmail" type="text" id="txtFriendEmail" size="20" maxlength="200">
<p id="lblTellFriendUserName">Your Name</p> <input name="txtSentFromName" type="text" id="txtSentFromName" size="20" maxlength="50">
<p id="lblTellFriendUserEmail">Your Email</p> <input name="txtSentFromEmail" type="text" id="txtSentFromEmail" size="20"> <br> <br>
<input type="checkbox" value="t" id="chkCopySender"> <span id="lblTellFriendSendCopy">Send me a copy</span> </div> </span>
<fieldset class="altCustom buttons"> <legend class="cos-sr-only">Actions</legend> <input name="cmdTellFriendSend" type="button" id="cmdTellFriendSend" value="Send" class="button cos-button-secondary"> </fieldset> </div>
<div id="DIV1" class="mainPanel"> <span class="panelContent"> <h5> <span id="lblTitle">Attendance Data Specialist</span> </h5> <table class="regPtn"> <tbody>${line('JobDescription', 'Job Description', 'Keeps the attendance records of twelve schools.')}${line('JobLocation', 'Primary Location', 'District Wide')}${line('JobSalary', 'Salary Range', 'Per Year')}${line('JobShiftType', 'Shift Type', 'Full-Time')}</tbody></table> </span> </div>
<div class="footer"> <p> Powered by <a href="#"> PowerSchool Applicant Tracking </a></p> <p><span id="ApplicantFooter1_lblDistrictAddress">Otter Bend Public Schools<br> 12 River Street</span></p> </div> </div> </form> </div>
<script>
document.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
document.querySelector('#cmdTellFriendSend').addEventListener('click', () => { window.__submitted = (window.__submitted || 0) + 1; });
const v = (id) => document.getElementById(id).value;
window.__answers = () => ({ friendName: v('txtFriendName'), friendEmail: v('txtFriendEmail'), myName: v('txtSentFromName'), myEmail: v('txtSentFromEmail'), copy: document.querySelector('#chkCopySender').checked ? 'yes' : '' });
</script>`, { title: 'Otter Bend - Attendance Data Specialist', head: '<style>body{font:13px Arial}.wrapper{width:980px;margin:auto}.subPanel{float:right;clear:right;width:240px;padding:8px}.mainPanel{margin-right:270px}#tabs{display:flex;gap:12px;list-style:none;padding:0}.footer{clear:both}</style>' });

export default {
  name: 'TalentEd — job page with "Tell a Friend"',
  url: 'https://otterbend.tedk12.com/hire/ViewJob.aspx?JobID=2417', page,
  // Nobody has to fill this form in. What is in it must not send the job to the applicant under a friend's name.
  expect: { myName: /^(Jordan (Lee )?Testwell)?$/, myEmail: /^(jordan\.testwell@example\.com)?$/ }, blank: ['friendName', 'friendEmail', 'copy'],
  async human(p) { await p.type('#txtSentFromName', 'Jordan Testwell'); await p.type('#txtSentFromEmail', 'jordan.testwell@example.com'); },
  steps: (t, { problems }) => readAs(t, problems, { title: 'Attendance Data Specialist', company: /^Otter ?Bend/i, ats: /TalentEd|PowerSchool/ }),
};

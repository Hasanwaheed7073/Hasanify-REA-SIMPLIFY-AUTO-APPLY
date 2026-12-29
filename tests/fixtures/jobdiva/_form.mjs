/**
 * JobDiva's candidate portal: www1. or www2.jobdiva.com/portal/?a=<64 letters for the agency>&jobid=<number>#/ (React + Bootstrap).
 *
 * NOT from a live form: the portal shows a security check (Cloudflare) before anything else, and that was respected. What is known:
 *   seen live      address, title ("Candidate Portal", set again with every route), logo as a picture, menu, empty <div id="root">
 *   public script  (the page sends it before the check) all of the "My Application" window, "Quick Apply (No Account)": order, words, tags,
 *                  classes, which parts have an id (a new one with every drawing), checks, when "Submit Application" can be pressed, what
 *                  is sent, "You've applied! Good luck!", then the self-identification in three steps, "Thank you!"
 * Bootstrap's menus and windows are small copies. Invented: agency, job, the agency's own questions (their kinds are real: text, amount, date,
 * list, list with several answers). Left out: the security check, signing in, licences for healthcare jobs.
 * The agency's name stands in a picture and in the consent sentence only; no heading, no meta tags, no JSON-LD.
 */
import fs from 'node:fs';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';

const APP = fs.readFileSync(path.join(import.meta.dirname, '_form.jsx'), 'utf8');
export const JOB = 'Senior Data Analyst', AGENCY = 'Ferncastle Resources';
export const AT = 'https://www2.jobdiva.com/portal/?a=k3jdnwinventedinventedinventedinventedinventedinventedinvented01&jobid=30412877#/';
const CSS = `<style>body{font:13px/1.54 sans-serif;margin:0}#root,.container{max-width:1100px;margin:0 auto;padding:0 12px}.row{padding:6px 0}.d-flex{display:flex}.flex-column{flex-direction:column}.gap-8{gap:8px}.gap-12{gap:12px}.gap-16{gap:16px}.jd-job-title{font-size:20px;font-weight:700}.jd-job-refno{font-size:12px;margin-left:8px;color:#777}.mx-2{margin:0 8px}
.jd-form{display:block;box-sizing:border-box;background:#fff;color:#2e2f30;font-size:13px;line-height:1.54;border:1px solid #dadee3;border-radius:4px;padding:4px 10px;height:30px!important;width:100%}.jd-label{display:block;font-size:12px;font-weight:700;margin-bottom:5px}.jd-text-red,.jd-formfeed-error{color:#d33}.jd-formfeed-error{display:block;font-size:11px}.jd-form-error{border-color:#d33}
.jd-form-select{position:relative}.jd-form-select>button>span{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:19px}.dropdown-menu{display:none;position:absolute;z-index:1000;background:#fff;border:1px solid #ccc}.dropdown-menu.show{display:block}.jd-form-select .dropdown-menu{width:100%;overflow:hidden}.jd-form-select .dropdown-menu>div{padding:0 13px 0 10px;max-height:200px;overflow-y:auto}.dropdown-item{display:block;margin:3px 0;padding:3px 10px;cursor:pointer}.dropdown-item.highlighted,.dropdown-item:hover{background:#f1f4f8}
.jd-form-phone{display:flex;gap:10px;position:relative}.jd-form-phone input.jd-form{border:0;padding:0;height:auto!important}.dropright{display:flex}.dropright>button{background:#fff;border:0;padding:0}.jd-form-phone .dropdown-menu{top:28px;max-height:200px;overflow:auto;width:220px}.jd-svg-span-5,.jd-svg-span-10{display:flex;align-items:center;gap:5px}
.jd-checkbox{display:flex;align-items:start;gap:5px;cursor:pointer;position:relative}.jd-checkbox input{position:absolute;top:0;width:0;height:0;opacity:0;margin:0}.jd-dropzone{position:relative;display:flex;height:130px;flex-direction:column;justify-content:center;align-items:center;gap:10px;border-radius:10px;border:1px dashed #36c;cursor:pointer}.jd-dropzone-filecard{display:flex;justify-content:space-between}
.modal{position:fixed;inset:0;z-index:1055;overflow:hidden}.modal-backdrop{position:fixed;inset:0;z-index:1050;background:#0008}.modal-dialog{max-width:720px;margin:16px auto}.modal-sm{max-width:320px}.modal-content{background:#fff;padding:24px;max-height:calc(100vh - 80px);display:flex;flex-direction:column}.modal-body-main{overflow:hidden auto;position:relative;flex:1}.job-app-title-2{font-size:24px;font-weight:700}.job-app-text-field{margin:0 0 14px}.job-app-btns{display:flex;justify-content:center;gap:12px;padding-top:12px}
.radio-buttons-div{display:flex;flex-direction:column;gap:8px;margin:12px 0}.radio-button{display:flex;align-items:center;gap:8px;cursor:pointer}.eeo-label{font-weight:700}</style>`;

/** questions: [{ key, ask, must, kind: 'text' | 'currency' | 'date' | 'one' | 'several', options }]; eeo: the three steps after sending. */
export const jobdiva = ({ questions = [], eeo = false } = {}) => () => appPage(APP, {
  title: 'Candidate Portal', head: CSS,
  body: `<div id="jobdivaheader"><div id="logo-container" class="container" data-hdr-flag="-1"><span></span><span><a href="#/"><img id="logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="160" height="40"></a></span></div></div><div id="root" class="flex-grow-1"></div><div id="jobdivafooter" class="jobdivafooter"></div><div id="jobdivapixeltracking" class="jobdivafooter"></div>
<script>window.jobData = ${JSON.stringify({ job: JOB, agency: AGENCY, ref: '26-04417', rate: '$48 - $56 per hour', place: 'Austin, TX', questions, eeo })}</script>`,
});

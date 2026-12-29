/** Option lists for the simulated Workday pages: general knowledge and invented entries, in the wording Workday customers use. */

/** "How Did You Hear About Us?": categories first, the answers are one level down. */
export const SOURCES = [
  { label: 'Agency', items: ['Recruiting Agency', 'Staffing Firm'] },
  { label: 'Career Fair', items: ['Campus Career Fair', 'Virtual Career Fair'] },
  { label: 'Company Website', items: ['Acme Careers Site'] },
  { label: 'Employee Referral', items: ['Referred by an Employee'] },
  { label: 'Job Board', items: ['Glassdoor', 'Google Jobs', 'Handshake', 'Indeed', 'LinkedIn', 'Monster', 'ZipRecruiter'] },
  { label: 'Social Media', items: ['Facebook', 'Instagram', 'X (Twitter)', 'YouTube'] },
];

const DIAL = `Argentina 54|Australia 61|Austria 43|Bangladesh 880|Belgium 32|Brazil 55|Canada 1|Chile 56|China 86|Colombia 57|Czechia 420|Denmark 45|Egypt 20|Finland 358|France 33|Germany 49|Greece 30|Hong Kong 852|India 91|Indonesia 62|Ireland 353|Israel 972|Italy 39|Japan 81|Kenya 254|Korea, Republic of 82|Malaysia 60|Mexico 52|Netherlands 31|New Zealand 64|Nigeria 234|Norway 47|Pakistan 92|Philippines 63|Poland 48|Portugal 351|Singapore 65|South Africa 27|Spain 34|Sweden 46|Switzerland 41|Turkey 90|United Arab Emirates 971|United Kingdom 44|United States Minor Outlying Islands 1|United States of America 1|Vietnam 84`
  .split('|').map((s) => [s.replace(/ \d+$/, ''), s.match(/\d+$/)[0]]);
export const COUNTRIES = DIAL.map(([name]) => name);
export const PHONE_CODES = DIAL.map(([name, code]) => `${name} (+${code})`);

export const STATES = `Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Guam|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Puerto Rico|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming`.split('|');

/** Long and alphabetical, found by the server's search; only the rows in view exist in the page. */
export const SCHOOLS = [...STATES.filter((s) => !/Columbia|Guam|Texas/.test(s)).flatMap((s) => [`${s} State University`, `University of ${s}`]),
  'Texas State Technical College', 'Texas State University', 'Texas State University, Round Rock Campus', 'Texas Tech University', 'University of Texas at Arlington', 'University of Texas at Austin',
  'University of Texas at Dallas', 'University of Texas at El Paso', 'Other'].sort();

export const FIELDS_OF_STUDY = `Accounting|Actuarial Science|Aerospace Engineering|Anthropology|Applied Mathematics|Applied Statistics|Architecture|Biology|Business Administration|Business Analytics|Chemical Engineering|Chemistry|Civil Engineering|Communications|Computer Science|Criminal Justice|Data Science|Economics|Education|Electrical Engineering|English|Finance|Geography|Graphic Design|History|Human Resources|Industrial Engineering|Information Systems|International Relations|Journalism|Law|Linguistics|Management|Marketing|Mathematics|Mathematics Education|Mechanical Engineering|Music|Nursing|Philosophy|Physics|Political Science|Psychology|Public Health|Sociology|Statistics|Supply Chain Management|Theater|Other`.split('|');

export const DEGREES = ['High School Diploma or GED', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'MBA', 'Doctorate', 'Other'];

export const SKILLS = `Agile Methodology|Airflow|Data Analysis|Data Modeling|Data Visualization|Excel|Forecasting|Google Analytics|JavaScript|Looker|Microsoft Power BI|Microsoft SQL Server|MySQL|PL/SQL|PostgreSQL|Project Management|Python (Programming Language)|R (Programming Language)|Salesforce|SAS|Spark|SQL|Stakeholder Management|Statistics|Tableau (Software)`.split('|');

export const CERTIFICATIONS = `AWS Certified Cloud Practitioner|AWS Certified Data Analytics|AWS Certified Solutions Architect|Certified Public Accountant|Certified Scrum Master|Google Data Analytics Certificate|Project Management Professional|Six Sigma Green Belt`.split('|');

export const LANGUAGES = `Arabic|Chinese (Mandarin)|Dutch|English|French|German|Hindi|Italian|Japanese|Korean|Polish|Portuguese|Russian|Spanish|Turkish|Vietnamese`.split('|');
export const FLUENCY = ['1 - Beginner', '2 - Intermediate', '3 - Advanced', '4 - Fluent'];

/** The two lists seen on real Workday forms (reported in a public issue tracker, see the report). */
export const VETERAN = ['I am a veteran, but I am not a protected veteran', 'I am not a veteran', 'I identify as one or more of the classifications of protected veteran', 'I do not wish to self-identify'];
export const VETERAN_SHORT = ['I am a Veteran', 'I am not a Veteran', 'Decline'];

export const ETHNICITY = ['American Indian or Alaska Native (United States of America)', 'Asian (United States of America)', 'Black or African American (United States of America)', 'Hispanic or Latino (United States of America)',
  'I choose not to disclose (United States of America)', 'Native Hawaiian or Other Pacific Islander (United States of America)', 'Two or More Races (United States of America)', 'White (United States of America)'];

import { htmlPage } from '../../harness/pages.mjs';
import { inLanguage, readAs, sleep, write } from '../jobylon/_tools.mjs';
import { gupy, pick, tap } from './_form.mjs';

const LOGIN = 'https://login.gupy.io/candidates/signup', APPLY = 'https://cerradoenergia.gupy.io/candidates/jobs/12845717/apply';
const fill = async (p, answers) => { for (const [k, v] of Object.entries(answers)) await write(p, `[id="${k}"]`, v); };
const email = 'jordan.testwell@example.com';

const PERSON = [
  { id: 'nome', label: 'Nome' }, { id: 'sobrenome', label: 'Sobrenome' }, { id: 'nomeSocial', label: 'Nome social (opcional)' }, { id: 'cpf', label: 'CPF', placeholder: '000.000.000-00', numeric: true }, { id: 'nascimento', label: 'Data de nascimento', placeholder: 'dd/mm/aaaa' },
  { id: 'email', label: 'E-mail' }, { id: 'celular', label: 'Telefone celular' }, { id: 'endereco', label: 'Endereço' }, { id: 'cidade', label: 'Cidade' }, { id: 'estado', label: 'Estado' }, { id: 'cep', label: 'CEP' },
  { id: 'pais', label: 'País', type: 'list', options: ['Argentina', 'Brasil', 'Chile', 'Estados Unidos', 'Portugal'] }, { id: 'linkedin', label: 'Perfil do LinkedIn' }, { id: 'aceite', type: 'tick', label: 'Li e concordo com o aviso de privacidade' },
];
const ME = { nome: 'Jordan', sobrenome: 'Testwell', email, celular: /512\D*555\D*0143$/, endereco: /1200 Barton Springs/, cidade: 'Austin', estado: /^(?:Texas|TX)$/, cep: '78704', pais: 'Estados Unidos', linkedin: /jordan-testwell-example/ };
const byHand = async (p) => { await fill(p, { nome: 'Jordan', sobrenome: 'Testwell', email, celular: '+1 512 555 0143', endereco: '1200 Barton Springs Rd', cidade: 'Austin', estado: 'Texas', cep: '78704', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example' }); await pick(p, 'pais', 'Estados Unidos'); };
const DADOS = gupy({ heading: 'Dados pessoais', fields: PERSON, button: 'Salvar e continuar' });

const JOB = (job) => inLanguage(htmlPage(`<div id="__next"><header><nav><button type="button">Ir para página de carreiras</button><button type="button">Candidatar-se</button></nav></header><main id="main"><h1 id="h1" tabindex="-1">${job}</h1><h2>Descrição da vaga</h2><p>Você vai cuidar dos painéis de energia.</p><h2>Responsabilidades e atribuições</h2><p>Relatórios.</p><h2>Etapas do processo</h2><p>Cadastro</p></main></div>`, { title: `Página da vaga | ${job}`, head: `<meta property="og:site_name" content="${job}"><meta property="og:title" content="${job}">` }), 'pt-BR');

export default [{
  name: 'Gupy — new account: the e-mail address twice; the CPF is never typed, the country stays',
  url: LOGIN, page: gupy({ lang: 'en', heading: 'Provide the information to create your new account', button: 'Continue', fields: [{ id: 'personal-info-countries-dropdown', label: 'Country of origin', type: 'list', options: ['Argentina', 'Brazil', 'Chile', 'Portugal', 'United States'], value: 'Brazil' }, { id: 'taxpayerRegistry', label: 'CPF', placeholder: '000.000.000-00', numeric: true, hint: 'Used for identification and authenticity of the information provided.' }, { id: 'emailInput', label: 'E-mail', auto: 'email', hint: 'Register an email you have access to validate your new account.' }, { id: 'confirmEmailInput', label: 'Confirm email', auto: 'email' }] }),
  expect: { emailInput: email, confirmEmailInput: email, 'personal-info-countries-dropdown': /^(?:Brazil|United States)$/ }, blank: ['taxpayerRegistry'], human: (p) => fill(p, { emailInput: email, confirmEmailInput: email }),
}, {
  name: 'Gupy — personal data in Portuguese; CPF, date of birth, social name and consent are left',
  url: APPLY, page: DADOS, expect: ME, blank: ['cpf', 'nascimento', 'nomeSocial', 'aceite'], human: byHand,
}, {
  name: 'Gupy — work and education in Portuguese',
  url: APPLY, page: gupy({ heading: 'Formação e experiência', fields: [
    { id: 'escolaridade', label: 'Qual é o seu nível de escolaridade?', type: 'list', options: ['Ensino médio completo', 'Ensino superior completo', 'Pós-graduação', 'Mestrado', 'Doutorado'] },
    { id: 'cargo', label: 'Cargo atual' }, { id: 'empresa', label: 'Empresa atual' }, { id: 'anos', label: 'Quantos anos de experiência profissional você tem?', numeric: true },
    { id: 'ingles', label: 'Qual é o seu nível de inglês?', type: 'list', options: ['Básico', 'Intermediário', 'Avançado', 'Fluente', 'Nativo'] },
  ] }),
  expect: { escolaridade: 'Mestrado', cargo: 'Senior Data Analyst', empresa: 'Northwind Analytics', anos: '8', ingles: /^(?:Fluente|Nativo)$/ },
  async human(p) { await pick(p, 'escolaridade', 'Mestrado'); await fill(p, { cargo: 'Senior Data Analyst', empresa: 'Northwind Analytics', anos: '8' }); await pick(p, 'ingles', 'Nativo'); },
}, {
  name: 'Gupy — source, start, gender and disability in Portuguese; pay in reais only with its currency',
  url: APPLY, page: gupy({ heading: 'Perguntas da empresa', fields: [
    { id: 'origem', label: 'Como você ficou sabendo desta vaga?', type: 'list', options: ['Indicação', 'LinkedIn', 'Site da empresa', 'Google', 'Outros'] },
    { id: 'inicio', label: 'Quando você poderia começar?', placeholder: 'dd/mm/aaaa' }, { id: 'pretensao', label: 'Qual é a sua pretensão salarial (R$)?' },
    { id: 'genero', label: 'Com qual gênero você se identifica?', type: 'radio', options: ['Feminino', 'Masculino', 'Não binário', 'Prefiro não informar'] },
    { id: 'pcd', label: 'Você é uma pessoa com deficiência?', type: 'radio', options: ['Sim', 'Não', 'Prefiro não informar'] },
    { id: 'indicado', label: 'Você tem parentes que trabalham na Cerrado Energia?', type: 'radio', options: ['Sim', 'Não'] },
  ] }),
  expect: { origem: 'LinkedIn', inicio: '15/03/2027', genero: 'Feminino', pcd: 'Não', pretensao: (v) => !(v ?? '') || /USD|US\$|dólar/i.test(v) }, blank: ['indicado'],
  async human(p) { await pick(p, 'origem', 'LinkedIn'); await fill(p, { inicio: '15/03/2027' }); await tap(p, 'genero', 'Feminino'); await tap(p, 'pcd', 'Não'); },
}, {
  name: 'Gupy — company, job title and job board of a job page',
  url: 'https://cerradoenergia.gupy.io/jobs/12845717?jobBoardSource=gupy_public_page', page: JOB('Analista de Dados Sênior'), expect: {}, human: async () => {},
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Analista de Dados Sênior', company: /^cerrado ?energia$/i, ats: true }),
}, {
  name: 'Gupy — "Data de início" of a job under "Experiência profissional" is in the past',
  url: APPLY, page: gupy({ heading: 'Experiência profissional', button: 'Salvar', fields: [{ id: 'empregador', label: 'Empresa' }, { id: 'funcao', label: 'Cargo' }, { id: 'desde', label: 'Data de início', placeholder: 'dd/mm/aaaa' }, { id: 'ate', label: 'Data de término', placeholder: 'dd/mm/aaaa' }, { id: 'atual', type: 'tick', label: 'Emprego atual' }] }),
  expect: { empregador: 'Northwind Analytics', funcao: 'Senior Data Analyst', desde: /^(?:0?1\/)?0?3\/2021$/, atual: 'marcado' }, blank: ['ate'],
  async human(p) { await fill(p, { empregador: 'Northwind Analytics', funcao: 'Senior Data Analyst', desde: '01/03/2021' }); await p.click('[name="atual"]'); },
}];

const mine = { nome: 'Jordana', cidade: 'São Paulo', pais: 'Brasil', email };
async function edit(p) { await fill(p, { nome: 'Jordana', linkedin: '' }); await p.click('#cidade', { count: 3 }); await p.keyboard.press('Backspace'); await p.keyboard.type('São Paulo'); await p.keyboard.press('Tab'); await pick(p, 'pais', 'Brasil'); }
export const edits = [10500, 4500].map((wait) => ({
  name: `Gupy — another name, city and country and an emptied link stay ${wait > 9000 ? 'while the assistant re-checks its work' : 'after pressing Autofill again'}`,
  url: APPLY, page: DADOS, expect: mine, blank: ['linkedin', 'cpf'], human: async (p) => { await byHand(p); await edit(p); },
  async steps(tab, { check }) { await check({ expect: { nome: 'Jordan', cidade: 'Austin' } }, 'filled'); await edit(tab.page); await sleep(wait); if (wait > 9000) await tab.settle(); else await tab.fill(); },
}));

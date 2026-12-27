import {readFileSync} from 'node:fs';

export const owner = 'px8o';
export const domain = readFileSync(new URL('../CNAME', import.meta.url), 'utf8').trim();
export const origin = `https://${domain}`;
export const repository = `https://github.com/${owner}/${owner}.github.io`;
export const securityContact = `${repository}/security/advisories/new`;
export const pages = [
  {path: '/', template: 'projects', label: 'Project index', heading: 'Federal policy and cloud security research',
    description: 'Read public reports, compare FedRAMP rules and explore federal web service requirements with independent, source-linked research tools.'},
  {path: '/about/', template: 'about', label: 'About', heading: `About ${domain}`,
    description: `Who maintains ${domain}, how the projects use public sources and how to suggest a correction.`},
  {path: '/contact/', template: 'contact', label: 'Contact', heading: 'Contact',
    description: `Send a correction, flag a broken link or report a security problem privately to the maintainer of ${domain}.`},
  {path: '/privacy/', template: 'privacy', label: 'Privacy', heading: 'Privacy',
    description: `How hosting, browser storage, external links and feedback work on ${domain}.`}
];

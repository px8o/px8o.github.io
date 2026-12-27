import {readFileSync} from 'node:fs';

export const owner = 'px8o';
export const domain = readFileSync(new URL('../CNAME', import.meta.url), 'utf8').trim();
export const origin = `https://${domain}`;

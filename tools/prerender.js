#!/usr/bin/env node
/*
 * Bakes the projects, services and engagement cards from script.js into index.html
 * as plain HTML, so search engines and AI crawlers that don't run JavaScript can read them.
 * script.js still renders the same markup on load, so the live page is unchanged.
 *
 * Run after editing PROJECTS, SERVICES, ENGAGE or LINKS in script.js:
 *   node tools/prerender.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const htmlPath = path.join(root, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

/* pull a `const NAME = ...;` literal out of script.js and evaluate just that literal */
function grab(name) {
  const start = js.indexOf('const ' + name + ' ');
  if (start < 0) throw new Error('Could not find ' + name + ' in script.js');
  const eq = js.indexOf('=', start);
  const open = js[js.slice(eq + 1).search(/\S/) + eq + 1];
  const close = open === '[' ? ']' : '}';
  let depth = 0, i = js.indexOf(open, eq), inStr = null;
  for (; i < js.length; i++) {
    const c = js[i];
    if (inStr) { if (c === '\\') { i++; continue; } if (c === inStr) inStr = null; continue; }
    if (c === "'" || c === '"' || c === '`') { inStr = c; continue; }
    if (c === open) depth++;
    else if (c === close && --depth === 0) break;
  }
  return Function('"use strict";return (' + js.slice(js.indexOf(open, eq), i + 1) + ');')();
}

const LINKS = grab('LINKS');
const PROJECTS = grab('PROJECTS');
const SERVICES = grab('SERVICES');
const ENGAGE = grab('ENGAGE');

/* same markup as renderWork() / linkChip() in script.js */
function linkChip(p) {
  const url = LINKS[p.link];
  if (url) return '<a class="chipl" href="' + url + '" target="_blank" rel="noopener">Open project &nearr;</a>';
  if (p.org.indexOf('Veracity') === 0 || p.org.indexOf('Brightforce') === 0)
    return '<span class="chipl locked">Internal · demo on request</span>';
  return '<a class="chipl" href="' + LINKS.github + '" target="_blank" rel="noopener">Code on GitHub &nearr;</a>';
}

const work = PROJECTS.map((p, i) =>
  '<article class="proj ' + p.k + '" tabindex="0">' +
    '<span class="proj-num" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span>' +
    '<div class="proj-head"><div>' +
      '<div class="proj-cat mono">' + p.tagline + '</div>' +
      '<h3>' + p.h + '</h3>' +
      '<div class="proj-org mono">' + p.org + '</div>' +
    '</div></div>' +
    '<p class="proj-d">' + p.d + '</p>' +
    '<ul class="proj-b">' + p.b.map(b => '<li><span>' + b + '</span></li>').join('') + '</ul>' +
    '<div class="proj-kpi">' + p.kpi.map(k =>
      '<div><b class="n">' + k[0] + '</b><span class="k">' + k[1] + '</span></div>').join('') + '</div>' +
    '<div class="proj-foot">' +
      '<div class="proj-stack">' + p.s.map(s => '<span>' + s + '</span>').join('') + '</div>' +
      linkChip(p) +
    '</div>' +
  '</article>').join('\n');

/* same markup as the SERVICES block in script.js */
const services = SERVICES.map((s, i) =>
  '<article class="mod" data-svc="' + s.id + '" role="button" tabindex="0">' +
    '<div class="mod-n">[' + String(i + 1).padStart(2, '0') + ']</div>' +
    '<div class="mod-ico"><svg viewBox="0 0 24 24">' + s.ic + '</svg></div>' +
    '<h3>' + s.h + '</h3><p>' + s.p + '</p>' +
    '<div class="mod-row">' + s.t.map(t => '<span>' + t + '</span>').join('') + '</div>' +
    '<div class="mod-add">Add to my enquiry <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>' +
  '</article>').join('\n');

const engage = ENGAGE.map(e => '<div><h4>' + e[0] + '</h4><p>' + e[1] + '</p></div>').join('\n');

/* fill (or refill) each container between its PRERENDER markers */
function fill(id, cls, body) {
  const tag = 'PRERENDER:' + id;
  const block = '<!--' + tag + '-->\n' + body + '\n<!--/' + tag + '-->';
  const marked = new RegExp('<!--' + tag + '-->[\\s\\S]*?<!--/' + tag + '-->');
  if (marked.test(html)) { html = html.replace(marked, () => block); return; }
  const empty = '<div class="' + cls + '" id="' + id + '"></div>';
  if (html.indexOf(empty) < 0) throw new Error('Could not find ' + empty + ' in index.html');
  html = html.replace(empty, () => '<div class="' + cls + '" id="' + id + '">\n' + block + '\n</div>');
}

fill('projList', 'projects', work);
fill('svcGrid', 'modules', services);
fill('engage', 'engage', engage);

fs.writeFileSync(htmlPath, html);
console.log('Prerendered ' + PROJECTS.length + ' projects, ' + SERVICES.length + ' services, ' +
  ENGAGE.length + ' engagement cards into index.html');

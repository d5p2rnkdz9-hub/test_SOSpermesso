/**
 * Resa delle risposte del chatbot (Markdown.tsx): niente HTML dal modello, link
 * sicuri, grassetto con link dentro, URL nudi cliccabili, elenchi numerati, RTL.
 *
 *   npm test
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { renderToStaticMarkup } from 'react-dom/server';

import { Markdown } from '../src/app/[locale]/pro/assistente/Markdown';

const r = (t: string) => renderToStaticMarkup(<Markdown text={t} />);
const U = 'https://www.sospermesso.it/permesso-lavoro-subordinato.html';

describe('Markdown del chatbot', () => {
  test('link dentro il grassetto', () => {
    const h = r(`**[Scheda lavoro](${U})**`);
    assert.match(h, new RegExp(`<strong><a href="${U}"[^>]*>Scheda lavoro</a></strong>`));
  });
  test('URL nudo cliccabile, punteggiatura finale fuori dal link', () => {
    const h = r(`Vedi ${U}.`);
    assert.match(h, new RegExp(`<a href="${U}"[^>]*>${U}</a>\\.`));
  });
  test('elenco numerato resta numerato, elenco puntato resta puntato', () => {
    assert.match(r('1. primo\n2. secondo'), /<ol[^>]*><li[^>]*>primo<\/li><li[^>]*>secondo<\/li><\/ol>/);
    assert.match(r('- a\n- b'), /<ul[^>]*><li[^>]*>a<\/li><li[^>]*>b<\/li><\/ul>/);
    const misto = r('1. uno\n- punto');
    assert.match(misto, /<ol.*<\/ol><ul.*<\/ul>/);
  });
  test('nessun link pericoloso né HTML dal modello', () => {
    assert.doesNotMatch(r('[evil](javascript:alert(1))'), /<a /);
    assert.doesNotMatch(r('<img src=x onerror=alert(1)>'), /<img/);
    assert.doesNotMatch(r('[x](//evil.com/a)'), /<a /);
  });
  test('parentesi nell’URL', () => {
    assert.match(r('[a](https://x.it/a_(b))'), /href="https:\/\/x.it\/a_\(b\)"/);
  });
  test('corsivo e asterischi isolati', () => {
    assert.match(r('Costo *circa* 40 €'), /<em>circa<\/em>/);
    assert.doesNotMatch(r('2 * 3 = 6'), /<em>/);
  });
  test('testo arabo con direzione automatica', () => {
    assert.match(r('مرحبا **الإقامة**'), /<p dir="auto">مرحبا <strong>الإقامة<\/strong><\/p>/);
  });
});

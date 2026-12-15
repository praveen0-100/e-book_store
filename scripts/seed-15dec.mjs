/**
 * Adds the e-book in src/e-books/15dec (Scam-Proof, Rs 79, by PrepPath Store).
 *   node --env-file=.env.prod scripts/seed-15dec.mjs
 * Safe to re-run: a book whose title already exists is updated, not duplicated.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { put } from '@vercel/blob';

if (!process.env.DATABASE_URL && process.env.POSTGRES_URL) process.env.DATABASE_URL = process.env.POSTGRES_URL;
const { db, ready, slugify } = await import('../server/db.js');
await ready;

const DIR = 'src/e-books/15dec';
const BOOKS = [
  {
    cover: 'Scam-Proof-Cover.png',
    file: 'Scam-Proof.pdf',
    title: 'Scam-Proof',
    subtitle: 'Outsmart AI Deepfakes, Digital Arrest & Online Fraud',
    category: 'Technology',
    rupees: 79,
    pages: 47,
    color_a: '#0b1426',
    color_b: '#f5a524',
    description: `A cloned voice of your mother. A "police officer" on a video call. A celebrity deepfake selling an AI trading app. Scams have gone AI, and the old advice to "look for spelling mistakes" no longer works. Scam-Proof is a practical, picture-led field guide for students, working professionals and families who want to stay a step ahead.

Five parts take you from understanding the scammer's four-step script and the memorable PAUSE method, through 15 one-page scam cards (digital arrest, cloned-voice emergencies, deepfake investment ads, UPI collect requests, task jobs, stock-tip groups, fake customer care, screen sharing, sextortion, loan apps, wedding-invite APKs, QR traps, SIM swap and more), to locking down your phone, UPI, bank and social media, and a first-60-minutes plan with 1930 and cybercrime.gov.in if something goes wrong. Finish with a Real-or-Scam quiz, a 30-day challenge, a family safe-word card and a complaint template. 47 pages.`,
  },
];

const upload = async (folder, file, contentType) => {
  const ext = path.extname(file).toLowerCase();
  const r = await put(`${folder}/${crypto.randomBytes(10).toString('hex')}${ext}`, fs.readFileSync(path.join(DIR, file)), { access: 'private', contentType, addRandomSuffix: false });
  return `blob:${r.pathname}`;
};

for (const b of BOOKS) {
  const price = b.rupees * 100;
  const cover = await upload('covers', b.cover, 'image/png');
  const ebook = await upload('ebooks', b.file, 'application/pdf');
  const old = await db.prepare('SELECT id FROM books WHERE title = ?').get(b.title);
  if (old) {
    await db.prepare('UPDATE books SET author=?, category=?, price_cents=?, compare_cents=0, subtitle=?, description=?, pages=?, color_a=?, color_b=?, cover_file=?, ebook_file=?, ebook_name=?, format=?, published=1 WHERE id=?').run('PrepPath Store', b.category, price, b.subtitle, b.description, b.pages, b.color_a, b.color_b, cover, ebook, b.file, 'PDF', old.id);
  } else {
    await db.insert(`INSERT INTO books (slug,title,subtitle,author,description,category,price_cents,compare_cents,pages,format,featured,published,color_a,color_b,cover_file,ebook_file,ebook_name,created_at,rating,reviews)
      VALUES (?,?,?,?,?,?,?,0,?,'PDF',1,1,?,?,?,?,?,?,0,0)`, slugify(b.title), b.title, b.subtitle, 'PrepPath Store', b.description, b.category, price, b.pages, b.color_a, b.color_b, cover, ebook, b.file, new Date().toISOString());
  }
  const row = await db.prepare('SELECT slug FROM books WHERE title = ?').get(b.title);
  console.log('✓', b.title, '- Rs', b.rupees, '- slug', row.slug);
}
process.exit(0);

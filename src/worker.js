// Reçoit le formulaire de contact et le transmet par email.
// Les autres adresses sont servies directement depuis public/.
// L'adresse de destination est le secret DESTINATAIRE, saisi dans Cloudflare.

const EXPEDITEUR = { email: 'site@jeremydubreuil.fr', name: 'Site jeremydubreuil.fr' };
const BESOINS = ['Audit et feuille de route', 'Migration', 'Expertise et maintenance BW', 'Formation', 'Mission via une ESN'];
const TAILLE_MAX = 20_000;

const ligne = (v, max) => String(v ?? '').replace(/[\r\n\t\0]+/g, ' ').trim().slice(0, max);

/** Valide les champs ; renvoie null si la demande est incomplète. */
export function lireDemande(d) {
  const nom = ligne(d.nom, 120), email = ligne(d.email, 200);
  const message = String(d.message ?? '').trim().slice(0, 4000);
  if (!nom || !message || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return null;
  return { nom, email, message, besoin: BESOINS.includes(d.besoin) ? d.besoin : 'Non précisé' };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/contact') return new Response('Page introuvable', { status: 404 });
    const json = (req.headers.get('Accept') || '').includes('application/json');
    const repondre = (status, texte) => json
      ? Response.json({ ok: status === 200 }, { status })
      : new Response(`<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Contact</title><link rel="stylesheet" href="/style.css"><main class="cadre section texte"><h1>${texte}</h1><p><a href="/">Retour au site</a></p></main></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

    if (req.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    if (req.headers.get('Origin') !== url.origin) return repondre(403, 'Envoi refusé');

    let d;
    try {
      const corps = await req.text();
      if (corps.length > TAILLE_MAX) return repondre(413, 'Message trop long');
      d = (req.headers.get('Content-Type') || '').includes('json') ? JSON.parse(corps) : Object.fromEntries(new URLSearchParams(corps));
      if (!d || typeof d !== 'object') throw new TypeError('corps inattendu');
    } catch {
      return repondre(400, 'Demande illisible');
    }
    if (d.site) return repondre(200, 'Votre demande est bien partie'); // champ piège rempli : robot
    const m = lireDemande(d);
    if (!m) return repondre(422, 'Complétez votre nom, votre email et votre message');

    try {
      if (!env.DESTINATAIRE) throw new Error('secret DESTINATAIRE absent');
      await env.EMAIL.send({
        to: env.DESTINATAIRE,
        from: EXPEDITEUR,
        replyTo: m.email,
        subject: `${m.besoin} : ${m.nom}`,
        text: `Nom : ${m.nom}\nEmail : ${m.email}\nBesoin : ${m.besoin}\n\n${m.message}\n`,
      });
    } catch (e) {
      console.error('Envoi impossible', e?.code, e?.message);
      return repondre(502, "L'envoi n'a pas fonctionné. Réessayez plus tard.");
    }
    return repondre(200, 'Votre demande est bien partie');
  },
};

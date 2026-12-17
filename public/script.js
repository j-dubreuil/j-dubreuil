{
  // Mois restants avant la fin de maintenance standard ; rien ne s'affiche une fois la date passée.
  const jour = new Date(), reste = (2027 - jour.getFullYear()) * 12 + 11 - jour.getMonth();
  if (reste > 0) document.getElementById('mois').textContent = ` Il reste ${reste} mois avant l'échéance de fin 2027.`;

  const f = document.getElementById('formulaire'), etat = document.getElementById('etat');
  const champs = ['nom', 'email', 'message'].map(id => document.getElementById(id));
  const CLE = 'brouillon-contact';

  // Le brouillon reste dans l'onglet du visiteur, puis disparaît à l'envoi.
  const brouillon = {
    lire() { try { return JSON.parse(sessionStorage.getItem(CLE)) || {}; } catch { return {}; } },
    garder() { try { sessionStorage.setItem(CLE, JSON.stringify(Object.fromEntries(new FormData(f)))); } catch {} },
    effacer() { try { sessionStorage.removeItem(CLE); } catch {} },
  };
  const choisir = valeur => { for (const r of f.elements.besoin) r.checked = r.value === valeur; };
  const deja = brouillon.lire();
  for (const c of champs) if (deja[c.id]) c.value = deja[c.id];
  if ([...f.elements.besoin].some(r => r.value === deja.besoin)) choisir(deja.besoin);

  for (const a of document.querySelectorAll('[data-besoin]')) a.addEventListener('click', () => choisir(a.dataset.besoin));

  const MANQUE = {
    nom: 'Indiquez votre nom.',
    email: 'Indiquez une adresse email complète.',
    message: 'Décrivez votre contexte en quelques mots.',
  };
  const verifier = c => {
    const ok = c.value.trim() !== '' && c.validity.valid;
    c.setAttribute('aria-invalid', String(!ok));
    document.getElementById('e-' + c.id).textContent = ok ? '' : MANQUE[c.id];
    return ok;
  };
  f.noValidate = true;
  f.addEventListener('input', e => {
    brouillon.garder();
    if (e.target.getAttribute('aria-invalid') === 'true') verifier(e.target);
  });

  f.addEventListener('submit', async e => {
    e.preventDefault();
    etat.textContent = '';
    const faux = champs.filter(c => !verifier(c));
    if (faux.length) return faux[0].focus();
    const b = f.querySelector('button');
    b.disabled = true; b.textContent = 'Envoi en cours…';
    try {
      const r = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(f))),
      });
      if (!r.ok || !(await r.json()).ok) throw new Error(r.status);
      brouillon.effacer();
      const m = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p');
      m.className = 'merci'; h.tabIndex = -1;
      h.textContent = 'Votre demande est bien partie';
      p.textContent = 'Je vous réponds par email à l’adresse indiquée.';
      m.append(h, p); f.replaceChildren(m); h.focus();
    } catch {
      const a = document.createElement('a');
      a.href = 'https://www.linkedin.com/in/jeremydubreuil/'; a.textContent = 'LinkedIn';
      etat.append("L'envoi n'a pas fonctionné. Votre texte est conservé : réessayez, ou écrivez-moi sur ", a, '.');
      b.disabled = false; b.textContent = 'Envoyer ma demande';
    }
  });
}

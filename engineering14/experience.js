// Local composition only. Use the active beta profile and the existing navigation.
function experience14() {
  const profile = profile63();
  const interests = new Set(profile.enabled ? profile.interests : []);
  const categories = [...new Set(offers.map(o=>o.category))]
    .filter(c=>typeof c==='string' && c && interests.has(c));
  const count = cardsProfile69().cards.length;
  const guide = !load('intro14', false) && !mine.size && !fav.size && !count && !profile.enabled;
  return `<section class="smart14" aria-label="Tus accesos">
    ${guide ? `<div class="intro14">
      <p><strong>¿Por dónde empezar?</strong> Busca un comercio y abre su ficha. Revisa la tarjeta, el día y el tope antes de pagar.</p>
      <button type="button" class="btn" data-smart14="dismiss">Entendido</button>
    </div>` : ''}
    <div class="links14">
      <button type="button" class="btn" data-page="cards">${I('card')} Mis tarjetas${count ? ' ('+count+')' : ''}</button>
      <button type="button" class="btn" data-page="calendar">${I('calendar')} Calendario</button>
      <button type="button" class="btn" data-page="favorites">${I('heart')} Favoritos${fav.size ? ' ('+fav.size+')' : ''}</button>
      <button type="button" class="btn" data-page="savings">${I('wallet')} Mi ahorro</button>
    </div>
    <div class="interests14">
      ${categories.length ? '<strong>Tus intereses</strong>' : ''}
      ${categories.map(c=>`<button type="button" class="btn" data-smart14="discover" data-category="${E(c)}" aria-pressed="${state.category===c}">${E(c)}</button>`).join('')}
      <button type="button" class="linkbtn" data-smart14="preferences">${profile.enabled?'Editar intereses':'Elegir intereses'}</button>
    </div>
  </section>`;
}

function savings14() {
  const day = today();
  let total = 0, month = 0;
  const ids = new Set();
  for (const entry of ledger) {
    if (!entry || typeof entry.id!=='string' || !entry.id || ids.has(entry.id) ||
        !validDate(entry.date) || entry.date>day || !Number.isSafeInteger(entry.amount) ||
        entry.amount<=0 || entry.amount>1e9) continue;
    ids.add(entry.id);
    total += entry.amount;
    if (entry.date.slice(0,7)===day.slice(0,7)) month += entry.amount;
  }
  return `<section class="smart14" aria-labelledby="balance14">
    <h2 id="balance14">Tu ahorro registrado</h2>
    <dl><div><dt>Este mes</dt><dd>${clp(month)}</dd></div>
        <div><dt>Acumulado</dt><dd>${clp(total)}</dd></div></dl>
    <p>Solo tus registros hasta hoy. Las simulaciones quedan fuera.</p>
    <button type="button" class="btn primary" data-smart14="ledger">Registrar un ahorro</button>
  </section>`;
}

if (betaSandbox) {
  privateKeys60.add('intro14');
  document.addEventListener('click',event=>{
    const action=event.target.closest('button[data-smart14]')?.dataset.smart14;
    if (!action) return;
    if (action==='dismiss') {
      if (!save('intro14',true)) toast('No se pudo guardar esta preferencia.');
      event.target.closest('.intro14')?.remove();
      $('search')?.focus();
    } else if (action==='preferences') {
      go('account');
      document.querySelector('#profile63 input[name="enabled"]')?.focus();
    } else if (action==='ledger') {
      $('ledgerName')?.focus();
    } else if (action==='discover' && $('results')) {
      // The native category listener already applied the current filters.
      focusResults693();
    }
  });
}

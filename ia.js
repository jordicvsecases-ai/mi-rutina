// Conexión con la IA. La clave se guarda aparte: no entra en la copia de seguridad. Con el perfil conectado viaja por tu servidor a tus otros dispositivos.
const IA = (() => {
  const K = 'rutina.v1.ia', MODELS = { openrouter: ['google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free', 'nvidia/nemotron-3-ultra-550b-a55b:free', 'openrouter/free'], gemini: ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'], deepseek: ['deepseek-flash'] };
  const provOk = p => Object.hasOwn(MODELS, p) ? p : 'gemini';
  // «at» dice cuándo se cambió la clave: con el perfil conectado gana la más reciente, y borrarla también viaja
  const get = () => { try { const o = JSON.parse(localStorage.getItem(K)); if (o && typeof o.key === 'string') return { prov: provOk(o.prov), key: o.key, at: +o.at || (o.key ? 1 : 0) }; } catch {} return { prov: 'openrouter', key: '', at: 0 }; };
  const set = (prov, key, at) => { at ||= Math.max(Date.now(), get().at + 1); try { localStorage.setItem(K, JSON.stringify({ prov, key, at })); return true; } catch { return false; } };
  const err = (m, retry) => Object.assign(Error(m), { retry, mine: true });
  async function call(prov, key, model, system, msgs) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000); let r, j;
    try {
      const chat = [{ role: 'system', content: system }, ...msgs.map(m => ({ role: m.yo ? 'user' : 'assistant', content: m.t }))];
      r = prov === 'openrouter'
        ? await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify({ model, messages: chat }) })
        : prov === 'gemini'
        ? await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: msgs.map(m => ({ role: m.yo ? 'user' : 'model', parts: [{ text: m.t }] })), generationConfig: { responseMimeType: 'application/json' } }) })
        : await fetch('https://api.deepseek.com/chat/completions', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
          body: JSON.stringify({ model, response_format: { type: 'json_object' }, messages: chat }) });
      j = await r.json().catch(e => { if (e.name === 'AbortError') throw e; return {}; });
    } catch (e) { throw err(e.name === 'AbortError' ? 'La IA tarda demasiado. Prueba otra vez.' : navigator.onLine === false ? 'No tienes conexión. El resto de la app funciona igual.' : 'No consigo conectar con la IA. Prueba otra vez en un momento.', navigator.onLine !== false); } finally { clearTimeout(t); }
    const why = JSON.stringify(j.error || '');
    if (!r.ok) {
      if (prov === 'openrouter' && r.status !== 401) { // cada modelo gratis falla a su manera: siempre merece probar el siguiente
        if (/data policy|privacy/i.test(why)) throw err('OpenRouter tiene bloqueados los modelos gratis. Actívalos en sus ajustes de privacidad (Privacy).', true);
        if (r.status === 429) throw err('Los modelos gratis están ocupados o has gastado las preguntas de hoy. Prueba más tarde.', true);
        throw err('La IA gratis no ha podido contestar. Prueba en un rato.', true);
      }
      if (r.status === 401 || r.status === 403 || /API_KEY_INVALID|API key not valid/i.test(why)) throw err('La clave no vale o está bloqueada. Revísala en Ajustes.');
      if (r.status === 402) throw err('Te has quedado sin saldo en DeepSeek. El resto de la app funciona igual.');
      if (r.status === 429) throw err('Has llegado al límite de preguntas por ahora. Espera un minuto; si sigue igual, prueba mañana.', true);
      if (r.status === 404) throw err('Ese modelo de IA ya no existe. Hay que actualizar la app.', true);
      throw err(r.status >= 500 ? 'La IA está saturada. Prueba en un rato.' : 'La IA no ha aceptado la pregunta. Prueba con otras palabras.', r.status >= 500);
    }
    const txt = prov === 'gemini' ? (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('') : j.choices?.[0]?.message?.content || '';
    if (!txt) throw err('La IA no ha contestado a eso. Prueba con otras palabras.', prov === 'openrouter');
    return txt;
  }
  function read(txt) { // la respuesta debería ser JSON; si no lo es, se enseña como texto y sin propuestas
    let o; try { o = JSON.parse(txt.replace(/^\s*```(?:json)?|```\s*$/g, '')); } catch {}
    if (!o) try { o = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); } catch {} // algunos modelos añaden texto alrededor
    return o && typeof o === 'object' && typeof o.texto === 'string' ? { texto: o.texto.slice(0, 3000), propuestas: Array.isArray(o.propuestas) ? o.propuestas.slice(0, 12) : [] } : { texto: o ? 'No he entendido la respuesta de la IA. Pregunta otra vez.' : txt.slice(0, 3000), propuestas: [] };
  }
  async function ask(system, msgs) {
    const L = []; for (const m of msgs) { const u = L.at(-1); if (u && !u.yo === !m.yo) u.t += '\n' + m.t; else if (u || m.yo) L.push({ yo: m.yo, t: m.t }); } // la IA espera turnos alternos y que empiece él
    const { prov, key } = get(); if (!key) throw err('Falta la clave. Pégala en Ajustes.'); let last;
    for (const m of MODELS[prov]) { try { return read(await call(prov, key, m, system, L)); } catch (e) { last = e; if (!e.retry) throw e; } }
    throw last;
  }
  return { get, set, ask, read, provOk };
})();

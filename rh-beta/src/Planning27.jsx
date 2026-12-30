// ═══════════════════════════════════════════════════════════
// PLANNING 2027+ (BETA) — planning pluriannuel : 1 couleur = 1 personne
// Besoin estimé = modèle réel 2026 (nb moyen de personnes par mois et jour de semaine)
// Données : plan = { cfg:{année:{open,close}}, days:{"YYYY-MM-DD":[{e,s,h,p,m}]}, need:{date:n}, mascotExclu:{empId:true}, mascotMax:40 }
//   e = id salarié · s = M (matin) / S (soir) / J (journée) · h = heures · p = poste · m = minutes de mascotte (0 = non)
// ═══════════════════════════════════════════════════════════

// clé "mois_jourSemaine(0=dimanche)" → [nb moyen de personnes, heures moyennes, nb de jours observés en 2026]
const P27_TPL = {"3_3":[1,5.6,4],"3_4":[1,6.7,3],"3_5":[1,6.9,3],"4_0":[2.8,19.3,4],"4_1":[2.3,17.8,3],"4_2":[2.3,18.3,3],"4_3":[2.4,18.2,5],"4_4":[1.7,12.5,3],"4_5":[1.5,11.3,2],"4_6":[3.3,24.1,4],"5_0":[3,21.2,5],"5_1":[4,30,1],"5_2":[1.5,9.4,4],"5_3":[2.8,18.6,4],"5_4":[1.7,9,3],"5_5":[2.3,15.9,4],"5_6":[4.4,31.8,5],"6_0":[3.5,27.3,4],"6_1":[3.4,21.2,5],"6_2":[3.5,22.8,2],"6_3":[3.8,27.3,4],"6_4":[2.8,14.6,4],"6_5":[3,18.3,2],"6_6":[5,40.8,4],"7_0":[3.3,20.9,4],"7_1":[3,22.5,4],"7_2":[3.8,27.9,4],"7_3":[3,23.6,5],"7_4":[3.2,23.4,5],"7_5":[3.5,24.8,4],"7_6":[4.8,33.6,4],"8_0":[3.2,24.1,5],"8_1":[2.8,20.3,4],"8_2":[3.8,28.1,4],"8_3":[3,23.1,4],"8_4":[3.3,25.5,4],"8_5":[3.3,25.4,4],"8_6":[4,29.6,5],"9_0":[3.5,24.6,4],"9_1":[1,4,1],"9_3":[1.6,13.1,5],"9_5":[2,12,1],"9_6":[3.5,27,4],"10_0":[2.8,18.7,4],"10_1":[1,7,2],"10_2":[2,14.3,2],"10_3":[1.5,12.4,4],"10_4":[2.5,18.1,4],"10_5":[1.5,11.8,2],"10_6":[2.8,22,5],"11_0":[2,15.5,1]};

const P27_COLORS = [
  {id:"jaune",label:"Jaune",hex:"#F9A825"},{id:"vert",label:"Vert",hex:"#2E7D32"},
  {id:"bleu",label:"Bleu",hex:"#1565C0"},{id:"rose",label:"Rose",hex:"#D81B60"},
  {id:"orange",label:"Orange",hex:"#EF6C00"},{id:"violet",label:"Violet",hex:"#6A1B9A"},
  {id:"turquoise",label:"Turquoise",hex:"#00838F"},{id:"marron",label:"Marron",hex:"#6D4C41"},
  {id:"rouge",label:"Rouge",hex:"#C62828"},{id:"gris",label:"Gris bleu",hex:"#546E7A"},
  {id:"lime",label:"Vert clair",hex:"#7CB342"},{id:"indigo",label:"Indigo",hex:"#3949AB"}
];
// Horaires réels de la saison 2026 (pause de 30 min incluse dans l'amplitude)
const P27_SLOTS = {
  M:{ic:"☀️",lab:"9h30-17h (7 h)",h:7,deb:"09:30",fin:"17:00"},
  D:{ic:"☀️",lab:"9h30-17h30 (7,5 h)",h:7.5,deb:"09:30",fin:"17:30"},
  J:{ic:"☀️🌙",lab:"9h-18h (8,5 h)",h:8.5,deb:"09:00",fin:"18:00"},
  S:{ic:"🌙",lab:"11h-18h (6,5 h)",h:6.5,deb:"11:00",fin:"18:00"}
};
function p27Min(t){ if(!t||t.indexOf(":")<0) return null; const a=t.split(":"); return Number(a[0])*60+Number(a[1]); }
// heures travaillées = amplitude moins 30 min de pause si l'amplitude dépasse 6 h
function p27Hours(deb, fin){
  const a=p27Min(deb), b=p27Min(fin); if(a===null||b===null||b<=a) return 0;
  const span=(b-a)/60; return Math.round((span>6?span-0.5:span)*4)/4;
}
const P27_POSTES = ["Polyvalent","Snack","Billetterie","Anniversaires","Animation","Prospection","Communication"];
const P27_MONTHS = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const P27_OPEN = "08:30", P27_CLOSE = "18:00"; // fenêtre de travail autorisée
const P27_WD = ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"];

function p27Pad(n){ return String(n).padStart(2,"0"); }
function p27Fmt(d){ return d.getFullYear()+"-"+p27Pad(d.getMonth()+1)+"-"+p27Pad(d.getDate()); }
function p27Mon(ds){
  const d = new Date(ds+"T12:00:00");
  const back = (d.getDay()+6)%7;
  return p27Fmt(new Date(d.getTime()-back*86400000));
}
function p27Cfg(plan, year){
  const c = (plan.cfg||{})[year] || {};
  const defs = {2027:{open:"2027-03-31", close:"2027-11-07"}};
  const d = defs[year] || {};
  const open = c.open || d.open || (year+"-03-31");
  const close = c.close || d.close || "";
  return { open:open, close:close, closeKnown: !!close };
}
function p27Tpl(ds, cfg){
  const close = cfg.close || (ds.slice(0,4)+"-11-07");
  if (ds < cfg.open || ds > close) return null;
  const d = new Date(ds+"T12:00:00");
  return P27_TPL[(d.getMonth()+1)+"_"+d.getDay()] || [0,0,0];
}
function p27Need(ds, cfg, plan){
  if (plan.need && plan.need[ds] !== undefined && plan.need[ds] !== "") return Number(plan.need[ds]);
  const t = p27Tpl(ds, cfg);
  return t === null ? null : Math.round(t[0]);
}

// Contrat applicable à une date : dernier avenant (par date de début) couvrant la date
function p27Contract(emp, ds) {
  if (!emp || !emp.avenants || !emp.avenants.length) return null;
  const ok = emp.avenants.filter(a => (!a.debut || a.debut <= ds) && (!a.fin || a.fin >= ds));
  if (!ok.length) return null;
  ok.sort((a, b) => (a.debut || "").localeCompare(b.debut || ""));
  return ok[ok.length - 1];
}

// Contrats et avenants : historique par personne (période, heures/semaine, date de signature)
function AvenantsPanel({ team, setTeam, year }) {
  const list = team.filter(e => e.actif !== false && (!e.fin || e.fin >= year+"-01-01") && (!e.debut || e.debut <= year+"-12-31"));
  const patch = (id, fn) => setTeam(p => p.map(e => e.id === id ? Object.assign({}, e, { avenants: fn(e.avenants || []) }) : e));
  const TYPES = ["CDD heures fixes", "CDD saisonnier modulable", "CDI", "Apprentissage", "Stage"];
  return (
    <div style={{ ...S.card, marginBottom:12 }}>
      <div style={S.lbl}>Contrats et avenants (historique)</div>
      <div style={{ fontSize:11, color:"#9E9E9E", marginBottom:8 }}>Chaque ligne = un contrat ou un avenant signé. Le planning compare les heures placées à l'heure hebdomadaire du contrat en vigueur (sauf contrat modulable).</div>
      {list.map(e => (
        <div key={e.id} style={{ borderTop:"1px solid #F1F8E9", padding:"8px 0" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
            <span style={{ width:14, height:14, borderRadius:"50%", background:e.color, display:"inline-block" }}></span>
            <b style={{ fontSize:13 }}>{e.prenom || e.nom}</b>
            <button onClick={() => patch(e.id, a => a.concat([{ id:"av"+Date.now(), type:"CDD heures fixes", signe:"", debut:"", fin:"", hs:7, modulable:false, note:"" }]))} style={{ ...S.btn, ...S.btnS, padding:"3px 10px", fontSize:11 }}>+ Contrat / avenant</button>
          </div>
          {(e.avenants || []).map((a, i) => {
            const up = (k, v) => patch(e.id, arr => arr.map((x, j) => j === i ? Object.assign({}, x, { [k]: v }) : x));
            return (
              <div key={a.id || i} style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center", fontSize:11, marginTop:4 }}>
                <select value={a.type} onChange={ev => { up("type", ev.target.value); up("modulable", ev.target.value === "CDD saisonnier modulable"); }} style={{ ...S.inp, width:190, padding:"3px 6px" }}>
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <label>signé le <input type="date" value={a.signe || ""} onChange={ev => up("signe", ev.target.value)} style={{ ...S.inp, width:135, padding:"3px 6px" }} /></label>
                <label>du <input type="date" value={a.debut || ""} onChange={ev => up("debut", ev.target.value)} style={{ ...S.inp, width:135, padding:"3px 6px" }} /></label>
                <label>au <input type="date" value={a.fin || ""} onChange={ev => up("fin", ev.target.value)} style={{ ...S.inp, width:135, padding:"3px 6px" }} /></label>
                <label><input type="number" min="0" step="0.5" value={a.hs} onChange={ev => up("hs", Number(ev.target.value))} style={{ ...S.inp, width:60, padding:"3px 6px" }} /> h/sem</label>
                <input type="text" placeholder="note" value={a.note || ""} onChange={ev => up("note", ev.target.value)} style={{ ...S.inp, width:150, padding:"3px 6px" }} />
                <button onClick={() => patch(e.id, arr => arr.filter((_, j) => j !== i))} style={{ ...S.btn, ...S.btnD, padding:"2px 8px", fontSize:11 }}>✕</button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Planning27Tab({ team, setTeam, plan, setPlan, shifts }) {
  const readOnly = !!shifts;
  const [year, setYear] = useState(2027);
  const [month, setMonth] = useState(3);
  const [sel, setSel] = useState(null);

  const cfg = p27Cfg(plan, year);
  // Mode lecture : les horaires viennent de l'onglet « Planning équipe » (shifts) ; sinon, plan interne (page de démo)
  const days = React.useMemo(() => {
    if (!shifts) return plan.days || {};
    const o = {};
    Object.keys(shifts).forEach(k => {
      const i = k.lastIndexOf("_"); if (i < 0) return;
      const sh = shifts[k]; if (!sh || sh.type !== "travail") return;
      const ds = k.slice(i+1); const e = k.slice(0, i);
      (o[ds] = o[ds] || []).push({ e: e, s: "J", h: Number(sh.h) || 0, deb: sh.deb, fin: sh.fin, p: sh.note || "", m: 0 });
    });
    return o;
  }, [shifts, plan]);
  const mascotMax = Number(plan.mascotMax || 40);
  const excl = plan.mascotExclu || {};

  const empById = id => team.find(e => e.id === id);
  const empsOn = ds => team.filter(e => e.actif !== false && (!e.debut || e.debut <= ds) && (!e.fin || e.fin >= ds));
  const colorOf = id => { const e = empById(id); return e && e.color ? e.color : "#9E9E9E"; };
  const nameOf = id => { const e = empById(id); return e ? (e.prenom || e.nom || "?") : "(retiré)"; };

  const setItems = (ds, items) => setPlan(p => {
    const dd = Object.assign({}, p.days || {});
    if (items.length) dd[ds] = items; else delete dd[ds];
    return Object.assign({}, p, { days: dd });
  });
  const setCfg = (k, v) => setPlan(p => {
    const c = Object.assign({}, p.cfg || {});
    c[year] = Object.assign({}, c[year] || {}, { [k]: v });
    return Object.assign({}, p, { cfg: c });
  });
  const setNeed = (ds, v) => setPlan(p => {
    const n = Object.assign({}, p.need || {});
    if (v === "" || v === null) delete n[ds]; else n[ds] = Number(v);
    return Object.assign({}, p, { need: n });
  });
  const setMeta = (k, v) => setPlan(p => Object.assign({}, p, { [k]: v }));

  // ── calculs année : heures par personne, mascotte, besoin, alertes ──
  const stats = React.useMemo(() => {
    const hours = {}, hoursMonth = {}, mascot = {}, weeks = {};
    let planned = 0, needH = 0, short = 0;
    Object.keys(days).forEach(ds => {
      if (ds.slice(0,4) !== String(year)) return;
      const m = Number(ds.slice(5,7));
      const wk = p27Mon(ds);
      days[ds].forEach(it => {
        const h = Number(it.h) || 0;
        hours[it.e] = (hours[it.e] || 0) + h;
        planned += h;
        if (m === month) hoursMonth[it.e] = (hoursMonth[it.e] || 0) + h;
        const k = it.e + "|" + wk;
        weeks[k] = (weeks[k] || 0) + h;
        if (Number(it.m) > 0) {
          mascot[it.e] = mascot[it.e] || { n:0, min:0 };
          mascot[it.e].n += 1; mascot[it.e].min += Number(it.m);
        }
      });
    });
    // besoin annuel (heures) et jours en sous-effectif
    const start = new Date(year, 0, 1, 12);
    for (let i = 0; i < 366; i++) {
      const d = new Date(start.getTime() + i*86400000);
      if (d.getFullYear() !== year) break;
      const ds = p27Fmt(d);
      const t = p27Tpl(ds, cfg);
      if (t === null) continue;
      needH += t[1];
      const need = p27Need(ds, cfg, plan);
      const have = new Set((days[ds] || []).map(it => it.e)).size;
      if (need !== null && have < need) short++;
    }
    const alerts = [];
    Object.keys(weeks).forEach(k => {
      const parts = k.split("|");
      const h = weeks[k];
      const ct = p27Contract(empById(parts[0]), parts[1]);
      if (ct && !ct.modulable && Number(ct.hs) > 0 && h > Number(ct.hs) + 0.01) {
        alerts.push({ lvl:"orange", txt: nameOf(parts[0]) + " — semaine du " + parts[1].slice(8,10) + "/" + parts[1].slice(5,7) + " : " + h + " h planifiées pour un contrat de " + ct.hs + " h (avenant ou heures complémentaires à prévoir)" });
      }
      if (h > 48) alerts.push({ lvl:"red", txt: nameOf(parts[0]) + " — semaine du " + parts[1].slice(8,10) + "/" + parts[1].slice(5,7) + " : " + h + " h (max légal 48 h)" });
      else if (h > 42) alerts.push({ lvl:"orange", txt: nameOf(parts[0]) + " — semaine du " + parts[1].slice(8,10) + "/" + parts[1].slice(5,7) + " : " + h + " h (au-delà de 42 h : heures supplémentaires)" });
    });
    // repos quotidien de 11 h minimum entre deux journées (si les heures de début et de fin sont renseignées)
    const byEmp = {};
    Object.keys(days).forEach(ds => {
      if (ds.slice(0,4) !== String(year) && ds.slice(0,4) !== String(year+1) && ds.slice(0,4) !== String(year-1)) return;
      days[ds].forEach(it => {
        const a = p27Min(it.deb), b = p27Min(it.fin);
        if (a === null || b === null) return;
        const o = byEmp[it.e] = byEmp[it.e] || {};
        const c = o[ds] = o[ds] || { a: a, b: b };
        if (a < c.a) c.a = a; if (b > c.b) c.b = b;
      });
    });
    const restBad = {};
    Object.keys(byEmp).forEach(eid => {
      Object.keys(byEmp[eid]).sort().forEach(ds => {
        const nd = p27Fmt(new Date(new Date(ds+"T12:00:00").getTime()+86400000));
        const n = byEmp[eid][nd];
        if (!n) return;
        const gap = (24*60 - byEmp[eid][ds].b) + n.a;
        if (gap < 660) {
          restBad[eid+"|"+nd] = true;
          if (nd.slice(0,4) === String(year)) alerts.push({ lvl:"red", txt: nameOf(eid) + " — du " + ds.slice(8,10) + "/" + ds.slice(5,7) + " au " + nd.slice(8,10) + "/" + nd.slice(5,7) + " : seulement " + Math.floor(gap/60) + " h " + p27Pad(gap%60) + " de repos (minimum 11 h)" });
        }
      });
    });
    return { hours, hoursMonth, mascot, planned, needH: Math.round(needH), short, alerts, restBad };
  }, [plan, year, month, team]);

  // ── éditeur de journée ──
  const toggleSlot = (ds, empId, slot) => {
    const items = (days[ds] || []).slice();
    const idx = items.findIndex(it => it.e === empId && it.s === slot);
    if (idx >= 0) items.splice(idx, 1);
    else items.push({ e: empId, s: slot, h: P27_SLOTS[slot].h, deb: P27_SLOTS[slot].deb, fin: P27_SLOTS[slot].fin, p: "Polyvalent", m: 0 });
    setItems(ds, items);
  };
  const patchItem = (ds, i, patch) => {
    const items = (days[ds] || []).map((it, j) => j === i ? Object.assign({}, it, patch) : it);
    setItems(ds, items);
  };
  const dayMascot = ds => (days[ds] || []).reduce((s, it) => s + (Number(it.m) || 0), 0);
  const suggestMascot = ds => {
    const items = (days[ds] || []).slice();
    if (dayMascot(ds) + 20 > mascotMax) { alert("Durée maximale de mascotte par jour atteinte (" + mascotMax + " min)."); return; }
    let best = -1, bestN = 1e9;
    items.forEach((it, i) => {
      if (Number(it.m) > 0 || excl[it.e]) return;
      const n = (stats.mascot[it.e] || { n:0 }).n;
      if (n < bestN) { bestN = n; best = i; }
    });
    if (best < 0) { alert("Personne de disponible pour la mascotte ce jour-là (déjà placée, exclue, ou personne planifiée)."); return; }
    items[best] = Object.assign({}, items[best], { m: 20 });
    setItems(ds, items);
  };

  // ── grille du mois ──
  const first = new Date(year, month-1, 1, 12);
  const lead = (first.getDay() + 6) % 7;
  const dim = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= dim; d++) cells.push(year+"-"+p27Pad(month)+"-"+p27Pad(d));

  const activeTeamYear = team.filter(e => e.actif !== false && (!e.fin || e.fin >= year+"-01-01") && (!e.debut || e.debut <= year+"-12-31"));
  const selItems = sel ? (days[sel] || []) : [];
  const selNeed = sel ? p27Need(sel, cfg, plan) : null;
  const card = S.card;

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap", marginBottom:12 }}>
        <span style={{ fontSize:15, fontWeight:800, color:"#2E7D32" }}>🎯 {readOnly ? "Besoins 2027-2029 comparés au planning" : "Planning pluriannuel"}</span>
        {[2027, 2028, 2029].map(y => (
          <button key={y} onClick={() => { setYear(y); setSel(null); }} style={{ ...S.btn, ...(year===y ? S.btnG : S.btnS), padding:"6px 14px" }}>{y}</button>
        ))}
      </div>

      <div style={{ ...card, marginBottom:12, display:"flex", gap:14, flexWrap:"wrap", alignItems:"flex-end" }}>
        <div>
          <label style={S.lbl}>Ouverture au public</label>
          <input type="date" value={cfg.open} onChange={e => setCfg("open", e.target.value)} style={{ ...S.inp, width:160 }} />
        </div>
        <div>
          <label style={S.lbl}>Dernier jour (fin vacances Toussaint)</label>
          <input type="date" value={cfg.close} onChange={e => setCfg("close", e.target.value)} style={{ ...S.inp, width:160 }} />
        </div>
        <div>
          <label style={S.lbl}>Mascotte : max / jour (min)</label>
          <input type="number" min="0" step="5" value={mascotMax} onChange={e => setMeta("mascotMax", Number(e.target.value))} style={{ ...S.inp, width:110 }} />
        </div>
        {!cfg.closeKnown && (
          <div style={{ fontSize:11, color:"#E65100", background:"#FFF3E0", padding:"6px 10px", borderRadius:8, maxWidth:300 }}>
            ⚠️ Date de fermeture {year} non renseignée (calendrier scolaire pas encore publié). Par défaut : 7 novembre. À confirmer.
          </div>
        )}
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:12 }}>
        <div style={card}><div style={S.lbl}>Besoin estimé {year}</div><div style={{ fontSize:20, fontWeight:800, color:"#2E7D32" }}>{stats.needH} h</div><div style={{ fontSize:10, color:"#9E9E9E" }}>modèle réel 2026 reconduit</div></div>
        <div style={card}><div style={S.lbl}>Heures planifiées</div><div style={{ fontSize:20, fontWeight:800, color:"#1565C0" }}>{stats.planned} h</div><div style={{ fontSize:10, color:"#9E9E9E" }}>écart : {stats.planned - stats.needH} h</div></div>
        <div style={card}><div style={S.lbl}>Jours en sous-effectif</div><div style={{ fontSize:20, fontWeight:800, color: stats.short ? "#C62828" : "#2E7D32" }}>{stats.short}</div><div style={{ fontSize:10, color:"#9E9E9E" }}>personnes placées &lt; besoin</div></div>
      </div>

      {stats.alerts.length > 0 && (
        <div style={{ ...card, marginBottom:12, borderColor:"#FFCDD2" }}>
          <div style={{ ...S.lbl, color:"#C62828" }}>Alertes durée du travail</div>
          {stats.alerts.slice(0, 8).map((a, i) => (
            <div key={i} style={{ fontSize:12, color: a.lvl === "red" ? "#C62828" : "#E65100", marginTop:3 }}>{a.lvl === "red" ? "⛔" : "⚠️"} {a.txt}</div>
          ))}
        </div>
      )}

      <div style={{ ...card, marginBottom:12 }}>
        <div style={S.lbl}>Équipe {year} — une couleur par personne</div>
        {activeTeamYear.length === 0 && <div style={{ fontSize:12, color:"#9E9E9E" }}>Aucune personne active en {year}. Ajoutez-la dans l'onglet Équipe (dates de contrat comprises).</div>}
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {activeTeamYear.map(e => {
            const mc = stats.mascot[e.id] || { n:0, min:0 };
            return (
              <div key={e.id} style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", fontSize:12 }}>
                <span style={{ width:16, height:16, borderRadius:"50%", background:e.color || "#9E9E9E", display:"inline-block" }}></span>
                <b style={{ minWidth:90 }}>{e.prenom || e.nom}</b>
                <select value={e.color || ""} onChange={ev => setTeam(p => p.map(x => x.id === e.id ? Object.assign({}, x, { color: ev.target.value }) : x))} style={{ ...S.inp, width:120, padding:"4px 6px" }}>
                  {P27_COLORS.map(c => <option key={c.id} value={c.hex}>{c.label}</option>)}
                  {!P27_COLORS.some(c => c.hex === e.color) && <option value={e.color || ""}>Personnalisée</option>}
                </select>
                <span style={{ color:"#616161" }}>{e.contrat}</span>
                <span style={{ color:"#1565C0" }}>{stats.hours[e.id] || 0} h / an · {stats.hoursMonth[e.id] || 0} h ce mois</span>
                <span style={{ color:"#6A1B9A" }}>🌳 {mc.n} fois ({mc.min} min)</span>
                <label style={{ color:"#9E9E9E", cursor:"pointer" }}>
                  <input type="checkbox" checked={!!excl[e.id]} onChange={ev => setMeta("mascotExclu", Object.assign({}, excl, { [e.id]: ev.target.checked }))} /> exclu(e) de la mascotte
                </label>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display:"flex", gap:4, flexWrap:"wrap", marginBottom:8 }}>
        {P27_MONTHS.map((m, i) => (
          <button key={m} onClick={() => { setMonth(i+1); setSel(null); }} style={{ ...S.btn, ...(month===i+1 ? S.btnG : S.btnS), padding:"5px 10px", fontSize:11 }}>{m}</button>
        ))}
      </div>

      <div style={{ ...card, padding:10, marginBottom:12 }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,minmax(0,1fr))", gap:4 }}>
          {P27_WD.map(w => <div key={w} style={{ textAlign:"center", fontSize:10, fontWeight:700, color:"#9E9E9E" }}>{w}</div>)}
          {cells.map((ds, i) => {
            if (!ds) return <div key={"b"+i}></div>;
            const need = p27Need(ds, cfg, plan);
            const items = days[ds] || [];
            const have = new Set(items.map(it => it.e)).size;
            const under = need !== null && have < need;
            const perEmp = {};
            items.forEach(it => { perEmp[it.e] = (perEmp[it.e] || 0) + (Number(it.h) || 0); });
            const over10 = Object.keys(perEmp).some(k => perEmp[k] > 10);
            const restKo = Object.keys(perEmp).some(k => stats.restBad[k+"|"+ds]);
            const isSel = sel === ds;
            return (
              <div key={ds} onClick={() => setSel(isSel ? null : ds)} style={{ minHeight:78, border: isSel ? "2px solid #2E7D32" : "1px solid #E0E0E0", borderRadius:8, padding:4, cursor:"pointer", background: need === null ? "#FAFAFA" : (under ? "#FFF8E1" : "#fff"), overflow:"hidden" }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:10 }}>
                  <b>{Number(ds.slice(8,10))}</b>
                  {need !== null ? <span style={{ color: under ? "#E65100" : "#2E7D32", fontWeight:700 }}>🎯{need}</span> : <span style={{ color:"#BDBDBD" }}>hors saison</span>}
                </div>
                {items.map((it, j) => (
                  <div key={j} style={{ background: colorOf(it.e), color:"#fff", borderRadius:4, fontSize:9, padding:"1px 3px", marginTop:2, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                    {P27_SLOTS[it.s] ? P27_SLOTS[it.s].ic : ""} {nameOf(it.e)} {it.h}h{Number(it.m) > 0 ? " 🌳" : ""}
                  </div>
                ))}
                {over10 && <div style={{ fontSize:9, color:"#C62828", fontWeight:700 }}>⛔ &gt;10 h</div>}
                {restKo && <div style={{ fontSize:9, color:"#C62828", fontWeight:700 }}>⛔ repos &lt;11 h</div>}
              </div>
            );
          })}
        </div>
      </div>

      {sel && (
        <div style={{ ...card, marginBottom:12, borderColor:"#A5D6A7" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8, marginBottom:8 }}>
            <b style={{ fontSize:14, color:"#1B5E20" }}>{new Date(sel+"T12:00:00").toLocaleDateString("fr-FR", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</b>
            <div style={{ display:"flex", gap:8, alignItems:"center", fontSize:12 }}>
              <label>Besoin (personnes) :</label>
              <input type="number" min="0" value={selNeed === null ? "" : selNeed} onChange={e => setNeed(sel, e.target.value)} style={{ ...S.inp, width:70, padding:"4px 8px" }} />
              {!readOnly && <button onClick={() => suggestMascot(sel)} style={{ ...S.btn, ...S.btnS, padding:"5px 10px", fontSize:11 }}>🌳 Suggérer la mascotte (20 min)</button>}
            </div>
          </div>
          {readOnly && <div style={{ fontSize:11, color:"#9E9E9E", marginBottom:6 }}>Lecture seule : pour placer ou modifier les horaires, utilisez l'onglet « Planning équipe ».</div>}
          {readOnly && selItems.map((it, i) => (
            <div key={"ro"+i} style={{ display:"flex", alignItems:"center", gap:8, fontSize:12, marginTop:4 }}>
              <span style={{ background: colorOf(it.e), color:"#fff", borderRadius:5, padding:"2px 8px", minWidth:90 }}>{nameOf(it.e)}</span>
              <span>{it.deb || "?"} → {it.fin || "?"} · {it.h} h</span>
              <span style={{ color:"#9E9E9E" }}>{it.p}</span>
            </div>
          ))}
          {!readOnly && empsOn(sel).length === 0 && <div style={{ fontSize:12, color:"#9E9E9E" }}>Personne sous contrat ce jour-là. Vérifiez les dates de contrat dans l'onglet Équipe.</div>}
          {!readOnly && empsOn(sel).map(e => (
            <div key={e.id} style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", padding:"5px 0", borderTop:"1px solid #F1F8E9" }}>
              <span style={{ width:14, height:14, borderRadius:"50%", background:e.color, display:"inline-block" }}></span>
              <b style={{ minWidth:80, fontSize:12 }}>{e.prenom || e.nom}</b>
              {Object.keys(P27_SLOTS).map(s => {
                const on = selItems.some(it => it.e === e.id && it.s === s);
                return <button key={s} onClick={() => toggleSlot(sel, e.id, s)} style={{ ...S.btn, padding:"4px 9px", fontSize:11, background: on ? e.color : "#F5F5F5", color: on ? "#fff" : "#616161" }}>{P27_SLOTS[s].ic} {P27_SLOTS[s].lab}</button>;
              })}
            </div>
          ))}
          {!readOnly && selItems.length > 0 && <div style={{ ...S.lbl, marginTop:10 }}>Détail des postes</div>}
          {!readOnly && selItems.map((it, i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", fontSize:12, marginTop:4 }}>
              <span style={{ background: colorOf(it.e), color:"#fff", borderRadius:5, padding:"2px 8px", minWidth:110 }}>{P27_SLOTS[it.s] ? P27_SLOTS[it.s].ic : ""} {nameOf(it.e)}</span>
              <input type="time" value={it.deb || ""} onChange={e => patchItem(sel, i, { deb: e.target.value, h: p27Hours(e.target.value, it.fin) || it.h })} style={{ ...S.inp, width:96, padding:"4px 6px" }} />
              <span>→</span>
              <input type="time" value={it.fin || ""} onChange={e => patchItem(sel, i, { fin: e.target.value, h: p27Hours(it.deb, e.target.value) || it.h })} style={{ ...S.inp, width:96, padding:"4px 6px" }} />
              <input type="number" min="0" step="0.25" value={it.h} onChange={e => patchItem(sel, i, { h: Number(e.target.value) })} style={{ ...S.inp, width:64, padding:"4px 6px" }} /> h
              <select value={it.p} onChange={e => patchItem(sel, i, { p: e.target.value })} style={{ ...S.inp, width:140, padding:"4px 6px" }}>
                {P27_POSTES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <label style={{ cursor:"pointer" }}>
                <input type="checkbox" checked={Number(it.m) > 0} onChange={e => patchItem(sel, i, { m: e.target.checked ? 20 : 0 })} /> 🌳 mascotte
              </label>
              {Number(it.m) > 0 && <input type="number" min="5" step="5" value={it.m} onChange={e => patchItem(sel, i, { m: Number(e.target.value) })} style={{ ...S.inp, width:60, padding:"4px 6px" }} />}
              {Number(it.m) > 0 && <span style={{ color:"#9E9E9E" }}>min</span>}
              <button onClick={() => setItems(sel, selItems.filter((_, j) => j !== i))} style={{ ...S.btn, ...S.btnD, padding:"3px 8px", fontSize:11 }}>✕</button>
            </div>
          ))}
          {dayMascot(sel) > mascotMax && <div style={{ fontSize:11, color:"#C62828", marginTop:6 }}>⛔ Mascotte : {dayMascot(sel)} min ce jour-là, au-dessus du maximum de {mascotMax} min.</div>}
        </div>
      )}

      <AvenantsPanel team={team} setTeam={setTeam} year={year} />

      <div style={{ fontSize:10, color:"#9E9E9E" }}>
        🎯 = nombre de personnes conseillé (moyenne réelle 2026 pour ce mois et ce jour de semaine) · Fond orange = moins de personnes placées que le besoin · horaires types = ceux de la saison 2026 (30 min de pause déduites) · ☀️ journée · 🌙 après-midi/soir · 🌳 mascotte · alertes : plus de 10 h par jour, repos de moins de 11 h, plus de 42 h/48 h par semaine · VERSION BÊTA : ces données sont des données de test.
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Envoi du planning à l'équipe : un mail PAR salarié (ses horaires seulement)
// ───────────────────────────────────────────────────────────────────────────
function abrNotifyLines(emp, shifts, fromDs, toDs) {
  var lines = [], total = 0, d = new Date(fromDs + "T12:00");
  var end = new Date(toDs + "T12:00");
  while (d <= end) {
    var ds = fmtLocal(d), sh = shifts[emp.id + "_" + ds];
    if (sh && sh.type === "travail" && ds >= emp.debut && ds <= emp.fin) {
      var lab = d.toLocaleDateString("fr-FR", { weekday: "long", day: "2-digit", month: "long" });
      lines.push("  " + lab + " : " + sh.deb + " → " + sh.fin + " (" + Number(sh.h).toFixed(1).replace(".", ",") + " h)");
      total += Number(sh.h) || 0;
    } else if (sh && sh.type === "conges") {
      lines.push("  " + d.toLocaleDateString("fr-FR", { weekday: "long", day: "2-digit", month: "long" }) + " : congé payé");
    }
    d.setDate(d.getDate() + 1);
  }
  return { lines: lines, total: total };
}

function AbrNotifyPanel(props) {
  var team = props.team, shifts = props.shifts, onClose = props.onClose;
  var mon = getMondayOf(props.monday);
  var _s = React.useState("week"), scope = _s[0], setScope = _s[1];
  var _d = React.useState({}), done = _d[0], setDone = _d[1];
  var _n = React.useState(""), note = _n[0], setNote = _n[1];
  var fromDs = fmtLocal(mon), toDs = fmtLocal(addDaysLocal(mon, 6));
  if (scope === "month") {
    var y = mon.getFullYear(), m = mon.getMonth();
    fromDs = fmtLocal(new Date(y, m, 1, 12)); toDs = fmtLocal(new Date(y, m + 1, 0, 12));
  }
  var label = scope === "week"
    ? "la semaine du " + new Date(fromDs + "T12:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "long" }) + " au " + new Date(toDs + "T12:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "long" })
    : new Date(fromDs + "T12:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  var rows = team.filter(function (e) { return e.actif; }).map(function (e) {
    return { emp: e, r: abrNotifyLines(e, shifts, fromDs, toDs) };
  }).filter(function (x) { return x.r.lines.length > 0; });

  function body(x) {
    var prenom = x.emp.prenom || x.emp.nom;
    return "Bonjour " + prenom + ",\n\nVoici ton planning pour " + label + " :\n\n" + x.r.lines.join("\n") +
      "\n\nTotal : " + x.r.total.toFixed(1).replace(".", ",") + " h\n" +
      (note ? "\n" + note + "\n" : "") +
      "\nSi tu as une question ou une indisponibilité, réponds simplement à ce mail.\n\nBonne journée,\nVanessa Schweitzer\nAbracadaParc — Goussainville";
  }
  function send(x) {
    var url = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(x.emp.email || "") +
      "&su=" + encodeURIComponent("AbracadaParc — ton planning (" + label + ")") + "&body=" + encodeURIComponent(body(x));
    window.open(url, "_blank");
    var c = {}; for (var k in done) c[k] = done[k]; c[x.emp.id] = true; setDone(c);
  }
  function copy(x) { try { navigator.clipboard.writeText(body(x)); } catch (e) {} }

  var box = { position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 12 };
  var card = { background: "#fff", borderRadius: 14, maxWidth: 560, width: "100%", maxHeight: "90vh", overflow: "auto", padding: 18, fontFamily: "inherit" };
  var b = { border: "none", borderRadius: 8, padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" };
  return (
    <div style={box} onClick={onClose}>
      <div style={card} onClick={function (e) { e.stopPropagation(); }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div style={{ fontSize: 16, fontWeight: 800, color: "#2E7D32" }}>✉️ Envoyer la mise à jour à l'équipe</div>
          <button onClick={onClose} style={{ ...b, background: "#EEE" }}>Fermer</button>
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <button onClick={function () { setScope("week"); }} style={{ ...b, background: scope === "week" ? "#2E7D32" : "#E8F5E9", color: scope === "week" ? "#fff" : "#1B5E20" }}>Cette semaine</button>
          <button onClick={function () { setScope("month"); }} style={{ ...b, background: scope === "month" ? "#2E7D32" : "#E8F5E9", color: scope === "month" ? "#fff" : "#1B5E20" }}>Ce mois</button>
        </div>
        <textarea value={note} onChange={function (e) { setNote(e.target.value); }} placeholder="Message en plus (facultatif) : ex. changement d'horaire, réunion…" rows={2}
          style={{ width: "100%", boxSizing: "border-box", border: "1.5px solid #C8E6C9", borderRadius: 8, padding: 8, fontSize: 12, marginBottom: 10, fontFamily: "inherit" }} />
        <div style={{ fontSize: 11, color: "#757575", marginBottom: 8 }}>Un mail par personne, avec ses horaires seulement. Gmail s'ouvre avec le brouillon prêt : tu vérifies et tu cliques sur Envoyer.</div>
        {rows.length === 0 && <div style={{ fontSize: 13, color: "#9E9E9E", padding: 12 }}>Aucun horaire placé sur cette période.</div>}
        {rows.map(function (x) {
          return (
            <div key={x.emp.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderTop: "1px solid #EEE" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{x.emp.prenom ? x.emp.prenom + " " : ""}{x.emp.nom} {done[x.emp.id] && <span style={{ color: "#2E7D32" }}>✅ ouvert</span>}</div>
                <div style={{ fontSize: 11, color: x.emp.email ? "#757575" : "#C62828" }}>{x.emp.email || "⚠️ email manquant (onglet Équipe)"} · {x.r.lines.length} ligne(s) · {x.r.total.toFixed(1)} h</div>
              </div>
              <button onClick={function () { copy(x); }} style={{ ...b, background: "#F3E5F5", color: "#6A1B9A" }}>Copier</button>
              <button onClick={function () { send(x); }} disabled={!x.emp.email} style={{ ...b, background: x.emp.email ? "#FFB300" : "#DDD", color: "#fff" }}>✉️ Écrire</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

window.abrOpenNotify = function (team, shifts, monday) {
  var host = document.createElement("div");
  document.body.appendChild(host);
  var root = ReactDOM.createRoot(host);
  function close() { root.unmount(); document.body.removeChild(host); }
  root.render(<AbrNotifyPanel team={team} shifts={shifts} monday={monday} onClose={close} />);
};

// ───────────────────────────────────────────────────────────────────────────
// Dossier paie simplifié : 1 mois, 1 bouton, vérifications avant envoi
// ───────────────────────────────────────────────────────────────────────────
function PaieSimple(props) {
  var team = props.team, shifts = props.shifts;
  var now = new Date();
  var prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  var _y = React.useState(prev.getFullYear()), year = _y[0], setYear = _y[1];
  var _m = React.useState(prev.getMonth() + 1), month = _m[0], setMonth = _m[1];
  var NOMS = ["", "Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
  var first = year + "-" + String(month).padStart(2, "0") + "-01";
  var last = fmtLocal(new Date(year, month, 0, 12));
  var active = team.filter(function (e) { return e.debut <= last && e.fin >= first; });
  var alerts = [];
  active.forEach(function (e) {
    var nom = (e.prenom ? e.prenom + " " : "") + e.nom;
    if (!e.ss) alerts.push(nom + " : n° de sécurité sociale manquant");
    if (!e.iban) alerts.push(nom + " : IBAN manquant");
    var n = 0, h = 0, noTime = 0;
    Object.keys(shifts).forEach(function (k) {
      if (k.indexOf(e.id + "_") !== 0) return;
      var ds = k.slice(e.id.length + 1);
      if (ds < first || ds > last) return;
      var sh = shifts[k];
      if (sh && sh.type === "travail") { n++; h += Number(sh.h) || 0; if (!sh.deb || !sh.fin || !(Number(sh.h) > 0)) noTime++; }
    });
    if (n === 0 && e.actif) alerts.push(nom + " : aucun horaire ce mois-ci (normal si absent)");
    if (noTime > 0) alerts.push(nom + " : " + noTime + " jour(s) sans horaires complets");
  });
  var d5 = new Date(year, month, 5);
  var card = { background: "#FFF8E1", border: "1px solid #FFD54F", borderRadius: 14, padding: 16, marginBottom: 18 };
  var sel = { padding: "8px 10px", borderRadius: 8, border: "1.5px solid #FFD54F", fontSize: 13 };
  return (
    <div style={card}>
      <div style={{ fontSize: 15, fontWeight: 800, color: "#E65100", marginBottom: 4 }}>📊 Dossier paie du mois — pour Endrix</div>
      <div style={{ fontSize: 12, color: "#E65100", marginBottom: 10 }}>À envoyer avant le 5 {NOMS[(month % 12) + 1].toLowerCase()} {month === 12 ? year + 1 : year}. Un seul fichier Excel : 1 onglet par salarié + synthèse.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        <select value={month} onChange={function (e) { setMonth(Number(e.target.value)); }} style={sel}>
          {NOMS.slice(1).map(function (n, i) { return <option key={n} value={i + 1}>{n}</option>; })}
        </select>
        <select value={year} onChange={function (e) { setYear(Number(e.target.value)); }} style={sel}>
          {[2026, 2027, 2028, 2029].map(function (y) { return <option key={y} value={y}>{y}</option>; })}
        </select>
        <button onClick={function () { exportPaieColored(month, year, team, shifts); }}
          style={{ background: "#2D7A8C", color: "#fff", border: "none", borderRadius: 10, padding: "10px 18px", fontSize: 14, fontWeight: 800, cursor: "pointer" }}>
          📥 Télécharger le dossier paie {NOMS[month]} {year}
        </button>
      </div>
      <div style={{ fontSize: 12, fontWeight: 700, color: alerts.length ? "#C62828" : "#2E7D32", marginBottom: 4 }}>
        {alerts.length ? "À vérifier avant l'envoi (" + alerts.length + ") :" : "✅ Rien à signaler : le dossier est prêt à partir."}
      </div>
      {alerts.map(function (a, i) { return <div key={i} style={{ fontSize: 12, color: "#B71C1C" }}>⚠️ {a}</div>; })}
      <details style={{ marginTop: 10 }}>
        <summary style={{ cursor: "pointer", fontSize: 11, color: "#BF360C", fontWeight: 600 }}>Autres formats (ancien Excel, version imprimable)</summary>
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          <button onClick={function () { exportPaieXLSX(team, shifts, year, month); }} style={{ background: "#EEE", border: "none", borderRadius: 8, padding: "7px 12px", fontSize: 11, cursor: "pointer" }}>📥 Excel classique</button>
          <button onClick={function () { exportPaie(team, shifts, year, month); }} style={{ background: "#EEE", border: "none", borderRadius: 8, padding: "7px 12px", fontSize: 11, cursor: "pointer" }}>🖨️ Imprimable</button>
        </div>
      </details>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────────────────
// ANNÉES : onglets d'années glissants, vacances officielles automatiques,
// fréquentation de l'an dernier, brouillon généré, saisie rapide
// ───────────────────────────────────────────────────────────────────────────
var ANN_MOIS = ["", "Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
var ANN_JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function annParisDate(iso) {
  try { return new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }); } catch (e) { return String(iso).slice(0, 10); }
}
function annParseNum(s) { var n = parseFloat(String(s).replace(/\s/g, "").replace(",", ".").replace(/[^0-9.\-]/g, "")); return isNaN(n) ? 0 : n; }
function annParseDate(s) {
  s = String(s).trim();
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + "-" + m[2] + "-" + m[3];
  m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/); if (m) return m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
  return null;
}
function annShiftDate(ds, days) { var d = new Date(ds + "T12:00"); d.setDate(d.getDate() + days); return fmtLocal(d); }
function annClamp(deb, fin) {
  var a = p27Min(deb), b = p27Min(fin), o = p27Min(P27_OPEN), c = p27Min(P27_CLOSE);
  if (a === null || b === null) return { deb: deb, fin: fin };
  var len = b - a;
  if (b > c) { b = c; a = Math.max(o, b - len); }
  if (a < o) { a = o; b = Math.min(c, a + len); }
  function f(m) { return p27Pad(Math.floor(m / 60)) + ":" + p27Pad(m % 60); }
  return { deb: f(a), fin: f(b) };
}
function annLabel(ds) { return new Date(ds + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }

var BIL_MONTHS = ["", "Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

function BilanSection(props) {
  var year = props.year, freq = props.freq, shifts = props.shifts;
  var _r = React.useState(function () { try { return Number(localStorage.getItem("abr_rate27")) || 15; } catch (e) { return 15; } }), rate = _r[0], setRate = _r[1];
  function changeRate(v) { setRate(v); try { localStorage.setItem("abr_rate27", String(v)); } catch (e) {} }
  function agg(y, m) {
    var pre = y + "-" + (m < 10 ? "0" : "") + m + "-", e = 0, ca = 0, h = 0, d = 0, hasF = false, hasH = false;
    Object.keys(freq).forEach(function (k) { if (k.indexOf(pre) === 0) { e += freq[k].e || 0; ca += freq[k].ca || 0; d++; hasF = true; } });
    Object.keys(shifts).forEach(function (k) { var sh = shifts[k]; if (sh && sh.type === "travail" && k.slice(-10).indexOf(pre) === 0) { h += Number(sh.h) || 0; hasH = true; } });
    return { e: e, ca: ca, h: h, d: d, hasF: hasF, hasH: hasH, cost: h * rate };
  }
  function delta(a, b) { if (!b) return null; return Math.round((a / b - 1) * 100); }
  function col(dl) { if (dl === null) return "#F5F5F5"; if (dl >= 3) return "#C8E6C9"; if (dl <= -3) return "#FFCDD2"; return "#FFF9C4"; }
  function cell(val, dl, suffix) {
    return <td style={{ padding: "6px 8px", textAlign: "right", background: col(dl), borderBottom: "1px solid #EEE", whiteSpace: "nowrap" }}>
      <b>{val}</b>{dl !== null && <span style={{ fontSize: 10, color: dl >= 3 ? "#2E7D32" : (dl <= -3 ? "#C62828" : "#8D6E00"), marginLeft: 4 }}>{dl > 0 ? "+" : ""}{dl} %{suffix || ""}</span>}
    </td>;
  }
  var months = [3, 4, 5, 6, 7, 8, 9, 10, 11];
  var rows = months.map(function (m) { return { m: m, a: agg(year, m), b: agg(year - 1, m), c: agg(year - 2, m) }; });
  var prevTotal = 0; rows.forEach(function (r) { prevTotal += r.b.ca; });
  var _o = React.useState(function () { try { return Number(localStorage.getItem("abr_obj_" + year)) || 0; } catch (e) { return 0; } }), objState = _o[0], setObjState = _o[1];
  var target = objState || (prevTotal ? Math.round(prevTotal * 1.1 / 1000) * 1000 : 0);
  function changeObj(v) { setObjState(v); try { localStorage.setItem("abr_obj_" + year, String(v)); } catch (e) {} }
  var cumA = 0, cumObj = 0, lastIdx = -1;
  rows.forEach(function (r, i) {
    r.obj = prevTotal ? target * r.b.ca / prevTotal : 0;
    if (r.a.hasF) lastIdx = i;
  });
  rows.forEach(function (r, i) { if (i <= lastIdx) { cumA += r.a.ca; cumObj += r.obj; } });
  var remainObj = 0; rows.forEach(function (r, i) { if (i > lastIdx) remainObj += r.obj; });
  var objLine = "";
  if (target && lastIdx >= 0) {
    var pct = cumObj ? Math.round(cumA / cumObj * 100) : 0, left = target - cumA;
    objLine = "Depuis l'ouverture : " + Math.round(cumA) + " € pour " + Math.round(cumObj) + " € visés à ce stade (" + pct + " %). " + (pct >= 100 ? "Tu es en avance sur ton objectif." : "Il manque " + Math.round(cumObj - cumA) + " €.") + " Reste " + Math.round(left) + " € à faire sur l'année" + (remainObj > 0 ? ", soit " + Math.round(left / remainObj * 100) + " % de ce qui était prévu sur les mois restants." : ".");
  }
  var lastData = null;
  rows.forEach(function (r) { if (r.a.hasF) lastData = r; });
  var summary = "Aucune fréquentation enregistrée pour " + year + " : le bilan se remplit dès que tu importes tes entrées Popina du mois.";
  if (lastData) {
    var de = delta(lastData.a.e, lastData.b.e), dc = delta(lastData.a.ca, lastData.b.ca);
    summary = BIL_MONTHS[lastData.m] + " " + year + " : " + lastData.a.e + " entrées";
    if (de !== null) summary += " (" + (de >= 0 ? "+" : "") + de + " % vs " + (year - 1) + ")";
    summary += ", " + Math.round(lastData.a.ca) + " € de CA";
    if (dc !== null) summary += " (" + (dc >= 0 ? "+" : "") + dc + " %)";
    if (lastData.a.hasH && lastData.a.ca > 0) summary += ". Personnel placé : " + Math.round(lastData.a.h) + " h ≈ " + Math.round(lastData.a.cost) + " € soit " + Math.round(lastData.a.cost / lastData.a.ca * 100) + " % du CA.";
    if (de !== null && de <= -3) summary += " Tu es en dessous de l'an dernier : les mois suivants, regarde les jours où il y avait des groupes et la météo avant d'ajouter du personnel.";
    if (de !== null && de >= 3 && lastData.a.hasH && lastData.b.hasH && lastData.a.h > lastData.b.h * (1 + de / 100)) summary += " Attention : les heures augmentent plus vite que la fréquentation.";
  }
  var groupRows = Object.keys(freq).filter(function (k) { return freq[k].g && (k.slice(0, 4) === String(year) || k.slice(0, 4) === String(year - 1)); }).sort();
  var th = { padding: "6px 8px", textAlign: "right", background: "#ECEFF1", fontSize: 11, whiteSpace: "nowrap" };
  return (
    <div style={{ background: "#fff", border: "1px solid #CFD8DC", borderRadius: 14, padding: 16, marginBottom: 18 }}>
      <div style={{ fontSize: 13, fontWeight: 800, color: "#37474F", marginBottom: 4 }}>📈 Bilan {year} par mois, comparé à {year - 1} et {year - 2}</div>
      <div style={{ fontSize: 12, padding: 8, borderRadius: 8, background: "#E3F2FD", color: "#0D47A1", marginBottom: 8 }}>{summary}</div>
      <label style={{ fontSize: 12 }}>Coût horaire chargé estimé (€/h) : <input type="number" value={rate} onChange={function (e) { changeRate(Number(e.target.value) || 0); }} style={{ width: 60, padding: 4, borderRadius: 6, border: "1px solid #B0BEC5" }} /></label>
      <span style={{ fontSize: 11, color: "#757575", marginLeft: 8 }}>estimation à ajuster avec Endrix ; sert seulement à comparer.</span>
      <div style={{ marginTop: 8 }}>
        <label style={{ fontSize: 12, fontWeight: 700 }}>🎯 Objectif de CA {year} (€) : <input type="number" value={target} onChange={function (e) { changeObj(Number(e.target.value) || 0); }} style={{ width: 100, padding: 4, borderRadius: 6, border: "1px solid #B0BEC5" }} /></label>
        <span style={{ fontSize: 11, color: "#757575", marginLeft: 8 }}>{prevTotal ? "Par défaut : " + Math.round(prevTotal) + " € réalisés en " + (year - 1) + " + 10 %. Réparti sur les mois comme l'an dernier." : "Importe la fréquentation de l'an dernier pour répartir l'objectif par mois."}</span>
        {objLine && <div style={{ fontSize: 12, padding: 8, borderRadius: 8, background: "#F3E5F5", color: "#4A148C", marginTop: 6 }}>{objLine}</div>}
      </div>
      <div style={{ overflowX: "auto", marginTop: 8 }}>
        <table style={{ borderCollapse: "collapse", fontSize: 12, width: "100%" }}>
          <thead><tr>
            <th style={{ ...th, textAlign: "left" }}>Mois</th>
            <th style={th}>Entrées {year}</th><th style={th}>Entrées {year - 1}</th><th style={th}>Entrées {year - 2}</th>
            <th style={th}>CA {year}</th><th style={th}>CA {year - 1}</th>
            <th style={th}>Objectif CA</th><th style={th}>Atteint</th><th style={th}>Heures {year}</th><th style={th}>Coût perso {year}</th><th style={th}>Perso / CA</th>
          </tr></thead>
          <tbody>
            {rows.map(function (r) {
              var de = r.a.hasF ? delta(r.a.e, r.b.e) : null, dc = r.a.hasF ? delta(r.a.ca, r.b.ca) : null;
              var ratio = r.a.hasF && r.a.hasH && r.a.ca > 0 ? Math.round(r.a.cost / r.a.ca * 100) : null, ratioB = r.b.hasH && r.b.ca > 0 ? Math.round(r.b.cost / r.b.ca * 100) : null;
              var dr = ratio !== null && ratioB ? -(ratio - ratioB) * 3 : null;
              var dh = r.a.hasH && r.b.hasH ? delta(r.a.h, r.b.h) : null;
              return (
                <tr key={r.m}>
                  <td style={{ padding: "6px 8px", fontWeight: 700, borderBottom: "1px solid #EEE" }}>{BIL_MONTHS[r.m]}</td>
                  {cell(r.a.hasF ? r.a.e : "—", de)}
                  <td style={{ padding: "6px 8px", textAlign: "right", color: "#757575", borderBottom: "1px solid #EEE" }}>{r.b.hasF ? r.b.e : "—"}</td>
                  <td style={{ padding: "6px 8px", textAlign: "right", color: "#757575", borderBottom: "1px solid #EEE" }}>{r.c.hasF ? r.c.e : "—"}</td>
                  {cell(r.a.hasF ? Math.round(r.a.ca) + " €" : "—", dc)}
                  <td style={{ padding: "6px 8px", textAlign: "right", color: "#757575", borderBottom: "1px solid #EEE" }}>{r.b.hasF ? Math.round(r.b.ca) + " €" : "—"}</td>
                  <td style={{ padding: "6px 8px", textAlign: "right", color: "#757575", borderBottom: "1px solid #EEE" }}>{r.obj ? Math.round(r.obj) + " €" : "—"}</td>
                  {(function () { var pc = r.obj && r.a.hasF ? Math.round(r.a.ca / r.obj * 100) : null; return cell(pc !== null ? pc + " %" : "—", pc !== null ? pc - 100 : null); })()}
                  <td style={{ padding: "6px 8px", textAlign: "right", borderBottom: "1px solid #EEE" }}>{r.a.hasH ? Math.round(r.a.h) + " h" : "—"}{dh !== null && <span style={{ fontSize: 10, color: "#757575", marginLeft: 4 }}>({dh > 0 ? "+" : ""}{dh} %)</span>}</td>
                  <td style={{ padding: "6px 8px", textAlign: "right", borderBottom: "1px solid #EEE" }}>{r.a.hasH ? Math.round(r.a.cost) + " €" : "—"}</td>
                  {cell(ratio !== null ? ratio + " %" : "—", dr)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 11, color: "#757575", marginTop: 6 }}>Vert : mieux que l'an dernier (+3 % ou plus). Rouge : en retrait (−3 % ou moins). Jaune : stable. Pour « Perso / CA », vert = la part du personnel baisse.</div>
      {groupRows.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#37474F", marginBottom: 4 }}>👥 Jours avec groupes</div>
          <div style={{ fontSize: 12 }}>
            {groupRows.map(function (k) {
              return <div key={k} style={{ padding: "3px 0", borderBottom: "1px solid #F0F0F0" }}>{annLabel(k)} : <b>{freq[k].g}</b>{freq[k].e ? " · " + freq[k].e + " entrées" : ""}{freq[k].ca ? " · " + Math.round(freq[k].ca) + " €" : ""}</div>;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function AlertSection(props) {
  var year = props.year, shifts = props.shifts, team = props.team, freq = props.freq, today = props.today;
  var nameOf = function (id) { var e = team.find(function (x) { return x.id === id; }); return e ? (e.prenom || e.nom) : "?"; };
  var start = year + "-03-25", end = year + "-11-10";
  var byEmp = {}, byDay = {};
  Object.keys(shifts).forEach(function (k) {
    var sh = shifts[k]; if (!sh || sh.type !== "travail") return;
    var ds = k.slice(-10), eid = k.slice(0, -11);
    if (ds < start || ds > end) return;
    (byEmp[eid] = byEmp[eid] || {})[ds] = sh;
    byDay[ds] = (byDay[ds] || 0) + 1;
  });
  var out = [];
  var oMin = p27Min(P27_OPEN), cMin = p27Min(P27_CLOSE);
  Object.keys(byEmp).forEach(function (eid) {
    var days = byEmp[eid], emp = team.find(function (x) { return x.id === eid; });
    var weeks = {}, weekDays = {};
    Object.keys(days).sort().forEach(function (ds) {
      var sh = days[ds], a = p27Min(sh.deb), b = p27Min(sh.fin), h = Number(sh.h) || 0;
      if (a !== null && a < oMin) out.push({ ds: ds, lvl: 2, txt: nameOf(eid) + " commence à " + sh.deb + " (avant " + P27_OPEN + ")." });
      if (b !== null && b > cMin) out.push({ ds: ds, lvl: 2, txt: nameOf(eid) + " finit à " + sh.fin + " (après " + P27_CLOSE + ")." });
      if (h > 10) out.push({ ds: ds, lvl: 2, txt: nameOf(eid) + " : " + h + " h dans la journée (maximum 10 h)." });
      var nx = annShiftDate(ds, 1);
      if (days[nx] && b !== null && p27Min(days[nx].deb) !== null) {
        var rest = (24 * 60 - b + p27Min(days[nx].deb)) / 60;
        if (rest < 11) out.push({ ds: nx, lvl: 2, txt: nameOf(eid) + " : seulement " + (Math.round(rest * 10) / 10) + " h de repos avant ce jour (minimum 11 h)." });
      }
      var dow = (new Date(ds + "T12:00").getDay() + 6) % 7, mon = annShiftDate(ds, -dow);
      weeks[mon] = (weeks[mon] || 0) + h;
      (weekDays[mon] = weekDays[mon] || {})[ds] = 1;
      if (emp && p27IsMinor(emp, ds)) {
        if (h > 8) out.push({ ds: ds, lvl: 2, txt: nameOf(eid) + " (moins de 18 ans) : " + h + " h dans la journée (maximum 8 h)." });
        if (days[nx] && b !== null && p27Min(days[nx].deb) !== null && (24 * 60 - b + p27Min(days[nx].deb)) / 60 < 12) out.push({ ds: nx, lvl: 2, txt: nameOf(eid) + " (moins de 18 ans) : moins de 12 h de repos avant ce jour (minimum 12 h)." });
      }
    });
    // jours consécutifs : au moins 1 jour de repos par semaine, jamais plus de 6 jours de suite
    var all = Object.keys(days).sort(), streak = 0, prev = null;
    all.forEach(function (ds) {
      streak = prev && annShiftDate(prev, 1) === ds ? streak + 1 : 1; prev = ds;
      if (streak === 7) out.push({ ds: ds, lvl: 2, txt: nameOf(eid) + " : 7 jours travaillés d'affilée (repos hebdomadaire obligatoire : au moins 1 jour libre par semaine, et 35 h de repos d'affilée)." });
    });
    Object.keys(weekDays).forEach(function (mon) {
      var e2 = emp; if (e2 && Object.keys(weekDays[mon]).some(function (d) { return p27IsMinor(e2, d); }) && Object.keys(weekDays[mon]).length > 5) out.push({ ds: mon, lvl: 2, txt: nameOf(eid) + " (moins de 18 ans) : plus de 5 jours travaillés la semaine du " + annLabel(mon) + " (2 jours de repos consécutifs requis)." });
    });
    Object.keys(weeks).sort().forEach(function (mon) {
      var tot = weeks[mon];
      var minorWeek = emp && Object.keys(weekDays[mon] || {}).some(function (d) { return p27IsMinor(emp, d); });
      if (minorWeek && tot > 35) out.push({ ds: mon, lvl: 2, txt: nameOf(eid) + " (moins de 18 ans) : " + tot + " h la semaine du " + annLabel(mon) + " (maximum 35 h)." });
      if (tot > 48) out.push({ ds: mon, lvl: 2, txt: nameOf(eid) + " : " + tot + " h la semaine du " + annLabel(mon) + " (maximum 48 h)." });
      var ct = emp ? p27Contract(emp, mon) : null, sun = annShiftDate(mon, 6);
      if (ct && Number(ct.hs) > 0 && (!ct.debut || ct.debut <= mon) && (!ct.fin || ct.fin >= sun) && mon >= (today || "")) {
        var diff = Math.round((tot - Number(ct.hs)) * 4) / 4;
        if (diff > 1 && !ct.modulable) out.push({ ds: mon, lvl: 1, txt: nameOf(eid) + " : " + tot + " h pour un contrat de " + ct.hs + " h (+" + diff + " h)." });
        if (diff < -1) out.push({ ds: mon, lvl: 1, txt: nameOf(eid) + " : " + tot + " h pour un contrat de " + ct.hs + " h (" + diff + " h)." });
      }
    });
  });
  var lim = annShiftDate(today || fmtLocal(new Date()), 28);
  var d = today || fmtLocal(new Date());
  while (d <= lim) {
    if (d >= start && d <= end) {
      var ref = annShiftDate(d, -364), n1 = 0;
      Object.keys(shifts).forEach(function (k) { if (k.slice(-10) === ref && shifts[k] && shifts[k].type === "travail") n1++; });
      if (n1 > 0 && !byDay[d]) out.push({ ds: d, lvl: 1, txt: "Personne n'est placé ce jour-là alors que " + n1 + " personne(s) travaillaient le même jour l'an dernier." });
    }
    d = annShiftDate(d, 1);
  }
  out.sort(function (x, y) { return x.ds < y.ds ? -1 : (x.ds > y.ds ? 1 : y.lvl - x.lvl); });
  var shown = out.slice(0, 40);
  return (
    <div style={{ background: out.length ? "#FFF3E0" : "#E8F5E9", border: "1px solid " + (out.length ? "#FFB74D" : "#A5D6A7"), borderRadius: 14, padding: 16, marginBottom: 18 }}>
      <div style={{ fontSize: 13, fontWeight: 800, color: out.length ? "#E65100" : "#2E7D32", marginBottom: 6 }}>
        🔔 Contrôles {year} : {out.length ? out.length + " point(s) à regarder" : "tout est conforme"}
      </div>
      <div style={{ fontSize: 11, color: "#757575", marginBottom: 6 }}>Horaires entre {P27_OPEN} et {P27_CLOSE}, 11 h de repos, 10 h par jour, 48 h par semaine, heures du contrat, jours vides des 4 prochaines semaines. À faire valider par Endrix.</div>
      {shown.map(function (a, i) {
        return <div key={i} style={{ fontSize: 12, padding: "3px 0", borderTop: i ? "1px solid #FFE0B2" : "none", color: a.lvl === 2 ? "#B71C1C" : "#6D4C41" }}>{a.lvl === 2 ? "🔴" : "🟠"} {annLabel(a.ds)} : {a.txt}</div>;
      })}
      {out.length > shown.length && <div style={{ fontSize: 11, color: "#757575", marginTop: 4 }}>… et {out.length - shown.length} autre(s).</div>}
    </div>
  );
}

function AnneesTab(props) {
  var team = props.team, shifts = props.shifts, setShifts = props.setShifts;
  var freq = props.freq, setFreq = props.setFreq, draft = props.draft, setDraft = props.setDraft;
  var today = new Date(), todayStr = fmtLocal(today);
  var afterSeason = todayStr > (today.getFullYear() + "-11-08");
  var maxYear = (afterSeason ? today.getFullYear() + 1 : today.getFullYear()) + 2;
  var years = []; for (var yy = 2026; yy <= maxYear; yy++) years.push(yy);
  var isHistory = function (y) { return todayStr > (y + "-11-08"); };

  var _y = React.useState(afterSeason ? today.getFullYear() + 1 : today.getFullYear()), year = _y[0], setYear = _y[1];
  var _m = React.useState(4), month = _m[0], setMonth = _m[1];
  var _s = React.useState(null), sel = _s[0], setSel = _s[1];
  var _v = React.useState({}), vac = _v[0], setVac = _v[1];
  var _vs = React.useState("…"), vacStatus = _vs[0], setVacStatus = _vs[1];
  var _q = React.useState({ emp: "", from: "", to: "", days: [true, true, true, true, true, true, true], deb: "09:30", fin: "17:00" }), q = _q[0], setQ = _q[1];
  var _f = React.useState(""), freqTxt = _f[0], setFreqTxt = _f[1];
  var _fm = React.useState(""), freqMsg = _fm[0], setFreqMsg = _fm[1];
  var _mv = React.useState(""), moveTo = _mv[0], setMoveTo = _mv[1];
  var readOnly = isHistory(year);
  var _h = React.useState({ shifts: {}, team: [], status: "chargement…" }), hist = _h[0], setHist = _h[1];
  React.useEffect(function () {
    // Lecture SEULE (GET) de l'historique 2026 ; les prénoms sont remplacés avant tout affichage, rien n'est recopié ni écrit.
    var B = "https://abracadaparc-rh-5dd09-default-rtdb.europe-west1.firebasedatabase.app/abracadaparc/";
    function get(k) { return fetch(B + k + ".json").then(function (r) { return r.json(); }).then(function (v) { return typeof v === "string" ? JSON.parse(v) : v; }); }
    Promise.all([get("abr26_shifts_v4"), get("abr26_team_v2")]).then(function (res) {
      var sh = res[0] || {}, tm = res[1] || {};
      var list = (Array.isArray(tm) ? tm : Object.keys(tm).map(function (k) { return tm[k]; })).filter(function (e) { return e && e.id; })
        .sort(function (a, b) { return String(a.debut).localeCompare(String(b.debut)); });
      var map = {}, ht = [];
      list.forEach(function (e, i) { var id = "h26_" + (i + 1); map[e.id] = id; ht.push({ id: id, prenom: "Salarié " + (i + 1), nom: "", color: e.color || "#9E9E9E", actif: false, debut: e.debut, fin: e.fin, hist: true }); });
      var out = {};
      Object.keys(sh).forEach(function (k) {
        var ds = k.slice(-10), eid = k.slice(0, -11);
        if (!map[eid] || !sh[k] || !sh[k].type) return;
        var o = { type: sh[k].type, deb: sh[k].deb, fin: sh[k].fin, h: sh[k].h }; // pas de notes, pas d'infos personnelles
        out[map[eid] + "_" + ds] = o;
      });
      setHist({ shifts: out, team: ht, status: "historique 2026 chargé (" + ht.length + " salariés, noms remplacés)" });
    }).catch(function () { setHist({ shifts: {}, team: [], status: "historique 2026 indisponible" }); });
  }, []);
  var fullTeam = team.concat(hist.team.filter(function (h) { return !team.some(function (t) { return t.id === h.id; }); }));
  var allShifts = React.useMemo(function () { return Object.assign({}, hist.shifts, shifts); }, [hist, shifts]);

  // Vacances scolaires officielles (zone C), mises à jour automatiquement quand l'État les publie
  React.useEffect(function () {
    var cached = {}; try { cached = JSON.parse(localStorage.getItem("abr_vac_v1") || "{}"); } catch (e) {}
    setVac(cached);
    var school = [year - 1 + "-" + year, year + "-" + (year + 1)], got = 0, pending = school.length;
    school.forEach(function (a) {
      var url = "https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records?limit=40&where=" +
        encodeURIComponent('zones="Zone C" and annee_scolaire="' + a + '"') + "&select=description,start_date,end_date";
      fetch(url).then(function (r) { return r.json(); }).then(function (j) {
        var list = (j.results || []).filter(function (x) { return !/^D.but des/i.test(x.description) && !/^Rentr/i.test(x.description) && x.start_date && x.end_date; })
          .map(function (x) { return { label: x.description, start: annParisDate(x.start_date), end: annParisDate(x.end_date) }; });
        if (list.length) { cached[a] = list; got++; }
      }).catch(function () {}).then(function () {
        pending--;
        if (pending === 0) {
          try { localStorage.setItem("abr_vac_v1", JSON.stringify(cached)); } catch (e) {}
          setVac(Object.assign({}, cached));
          setVacStatus(got > 0 ? "à jour (calendrier officiel)" : "hors ligne ou non publié");
        }
      });
    });
  }, [year]);

  var vacList = [].concat(vac[(year - 1) + "-" + year] || [], vac[year + "-" + (year + 1)] || []);
  function vacOf(ds) { for (var i = 0; i < vacList.length; i++) if (ds >= vacList[i].start && ds < vacList[i].end) return vacList[i].label; return ""; }
  var vacKnown = vacList.length > 0;

  var empById = function (id) { return fullTeam.find(function (e) { return e.id === id; }); };
  var colorOf = function (id) { var e = empById(id); return e && e.color ? e.color : "#9E9E9E"; };
  var nameOf = function (id) { var e = empById(id); return e ? (e.prenom || e.nom) : "?"; };
  function shiftsOn(ds) {
    var out = [];
    Object.keys(allShifts).forEach(function (k) {
      if (k.slice(-10) !== ds) return;
      var sh = allShifts[k]; if (!sh || sh.type !== "travail") return;
      out.push({ key: k, e: k.slice(0, -11), deb: sh.deb, fin: sh.fin, h: Number(sh.h) || 0, note: sh.note || "" });
    });
    return out;
  }
  function putShift(eid, ds, deb, fin, note) {
    setShifts(function (p) { var n = Object.assign({}, p); n[eid + "_" + ds] = { type: "travail", deb: deb, fin: fin, h: p27Hours(deb, fin), note: note || "" }; return n; });
  }
  function delShift(key) { setShifts(function (p) { var n = Object.assign({}, p); delete n[key]; return n; }); }

  var yd = draft[year] || { days: {}, coef: 0 };
  function setCoef(c) { var n = Object.assign({}, draft); n[year] = Object.assign({}, yd, { coef: c }); setDraft(n); }
  function genDraft() {
    var days = {}, d = year + "-03-25";
    while (d <= year + "-11-10") {
      var have = shiftsOn(d).length;
      var ref = annShiftDate(d, -364), items = shiftsOn(ref).map(function (x) { var c = annClamp(x.deb, x.fin); return { deb: c.deb, fin: c.fin, p: x.note }; });
      if (have === 0 && items.length) {
        var extra = Math.round(items.length * (yd.coef || 0) / 100);
        for (var i = 0; i < extra; i++) items.push({ deb: items[i % items.length].deb, fin: items[i % items.length].fin, p: "renfort" });
        days[d] = items;
      }
      d = annShiftDate(d, 1);
    }
    var n = Object.assign({}, draft); n[year] = { days: days, coef: yd.coef || 0, gen: todayStr }; setDraft(n);
    setFreqMsg(Object.keys(days).length + " jour(s) préparés en brouillon à partir de " + (year - 1));
  }
  function placeDraft(ds, idx, empId) {
    if (!empId) return;
    var items = (yd.days[ds] || []).slice(), it = items.splice(idx, 1)[0];
    putShift(empId, ds, it.deb, it.fin, it.p);
    var nd = Object.assign({}, yd.days); if (items.length) nd[ds] = items; else delete nd[ds];
    var n = Object.assign({}, draft); n[year] = Object.assign({}, yd, { days: nd }); setDraft(n);
  }
  function importFreq() {
    var lines = freqTxt.split(/\r?\n/), n = Object.assign({}, freq), c = 0;
    lines.forEach(function (ln) {
      var p = ln.split(/[;\t]/); if (p.length < 2) p = ln.split(",");
      var d = annParseDate(p[0]); if (!d) return;
      n[d] = { e: Math.round(annParseNum(p[1])), ca: p.length > 2 ? annParseNum(p[2]) : 0, p: p.length > 3 ? Math.round(annParseNum(p[3])) : 0, g: p.length > 4 ? String(p[4]).trim() : "" }; c++;
    });
    setFreq(n); setFreqMsg(c + " jour(s) importés (date ; entrées ; CA)"); setFreqTxt("");
  }
  function quickFill() {
    if (!q.emp || !q.from || !q.deb || !q.fin) { setFreqMsg("Choisis une personne, une date de début et des horaires."); return; }
    var to = q.to || q.from, d = q.from, c = 0;
    while (d <= to) {
      var wd = (new Date(d + "T12:00").getDay() + 6) % 7;
      if (q.days[wd]) { putShift(q.emp, d, q.deb, q.fin, ""); c++; }
      d = annShiftDate(d, 1);
    }
    setFreqMsg(c + " jour(s) placés pour " + nameOf(q.emp) + " (" + q.deb + "→" + q.fin + ").");
  }

  function refInfo(ds) {
    var r = annShiftDate(ds, -364), f = freq[r], sh = shiftsOn(r);
    var n = sh.length ? sh.length : (f && f.p ? f.p : 0);
    var hrs = sh.reduce(function (a, x) { return a + x.h; }, 0);
    return { date: r, entrees: f ? f.e : 0, ca: f ? f.ca : 0, n: n, hrs: hrs, shifts: sh, hasPlan: sh.length > 0 };
  }
  function advice(ds) {
    var ri = refInfo(ds), coef = (yd.coef || 0) / 100, cur = shiftsOn(ds).length + (yd.days[ds] || []).length;
    var msg = [];
    if (ri.n) msg.push("L'an dernier (" + annLabel(ri.date) + ") : " + ri.n + " personne(s)" + (ri.hrs ? " pour " + ri.hrs + " h" : "") + (ri.entrees ? ", " + ri.entrees + " entrées" : "") + (ri.ca ? ", " + Math.round(ri.ca) + " € de CA" : "") + ".");
    else msg.push("Pas de référence l'an dernier pour ce jour (planning ou fréquentation absents).");
    var target = ri.n;
    if (ri.n && ri.entrees && coef) target = Math.max(1, Math.round(ri.n * (1 + coef)));
    var rule = "";
    if (ri.n) {
      if (cur === 0) rule = "Rien n'est encore placé : vise " + target + " personne(s).";
      else if (cur < target) rule = "Tu as " + cur + " personne(s) placée(s) : il en manque " + (target - cur) + " par rapport à l'an dernier" + (coef ? " (avec " + Math.round(coef * 100) + " % de hausse)" : "") + ".";
      else if (cur > target) rule = "Tu as " + cur + " personne(s) placée(s) pour " + target + " l'an dernier : tu peux peut-être en retirer " + (cur - target) + " si la fréquentation reste la même.";
      else rule = "Même effectif que l'an dernier (" + cur + "). Si tu attends plus de monde, pense à ajouter une personne.";
    }
    return { text: msg.join(" "), rule: rule };
  }

  var first = new Date(year, month - 1, 1, 12), nDays = new Date(year, month, 0).getDate();
  var offset = (first.getDay() + 6) % 7, cells = [];
  for (var i = 0; i < offset; i++) cells.push(null);
  for (var dd = 1; dd <= nDays; dd++) cells.push(year + "-" + ("0" + month).slice(-2) + "-" + ("0" + dd).slice(-2));

  var card = { background: "#fff", borderRadius: 12, padding: 12, marginBottom: 12, border: "1px solid #E0E8E0" };
  var b = { border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" };
  var inp = { padding: "6px 8px", borderRadius: 8, border: "1.5px solid #C8E6C9", fontSize: 12 };
  var activeTeam = team.filter(function (e) { return e.actif; });
  var selShifts = sel ? shiftsOn(sel) : [];
  var selDraft = sel ? (yd.days[sel] || []) : [];
  var selRef = sel ? annShiftDate(sel, -364) : "";

  return (
    <div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10, alignItems: "center" }}>
        {years.map(function (y) {
          var h = isHistory(y), on = y === year;
          return <button key={y} onClick={function () { setYear(y); setSel(null); }}
            style={{ ...b, fontSize: 14, padding: "8px 18px", background: on ? (h ? "#757575" : "#2E7D32") : (h ? "#EEEEEE" : "#E8F5E9"), color: on ? "#fff" : (h ? "#9E9E9E" : "#1B5E20") }}>
            {y}{h ? " (historique)" : ""}</button>;
        })}
        <span style={{ fontSize: 11, color: "#757575" }}>Les onglets avancent tout seuls chaque année. Vacances scolaires : {vacStatus} · {hist.status}{vacKnown ? "" : " — pas encore publiées pour " + year}</span>
      </div>

      {readOnly && <div style={{ ...card, background: "#F5F5F5", color: "#616161", fontSize: 12 }}>Année passée : consultation seulement. Elle sert de référence pour préparer les années suivantes.</div>}

      {!readOnly && (
        <div style={card}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#2E7D32", marginBottom: 6 }}>⚡ Saisie rapide : une personne, des dates, des horaires</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <select value={q.emp} onChange={function (e) { setQ({ ...q, emp: e.target.value }); }} style={inp}>
              <option value="">Personne…</option>
              {activeTeam.map(function (e) { return <option key={e.id} value={e.id}>{e.prenom || e.nom}</option>; })}
            </select>
            du <input type="date" value={q.from} onChange={function (e) { setQ({ ...q, from: e.target.value }); }} style={inp} />
            au <input type="date" value={q.to} onChange={function (e) { setQ({ ...q, to: e.target.value }); }} style={inp} />
            de <input type="time" value={q.deb} onChange={function (e) { setQ({ ...q, deb: e.target.value }); }} style={inp} />
            à <input type="time" value={q.fin} onChange={function (e) { setQ({ ...q, fin: e.target.value }); }} style={inp} />
            <span style={{ fontSize: 11, color: "#757575" }}>= {p27Hours(q.deb, q.fin)} h</span>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap", alignItems: "center" }}>
            {ANN_JOURS.map(function (j, i) {
              return <label key={j} style={{ fontSize: 12 }}><input type="checkbox" checked={q.days[i]} onChange={function () { var d2 = q.days.slice(); d2[i] = !d2[i]; setQ({ ...q, days: d2 }); }} /> {j}</label>;
            })}
            <button onClick={quickFill} style={{ ...b, background: "#2E7D32", color: "#fff" }}>Placer</button>
          </div>
        </div>
      )}

      <div style={card}>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
          {ANN_MOIS.slice(1).map(function (mn, i) {
            return <button key={mn} onClick={function () { setMonth(i + 1); setSel(null); }} style={{ ...b, background: month === i + 1 ? "#2E7D32" : "#E8F5E9", color: month === i + 1 ? "#fff" : "#1B5E20", padding: "5px 9px", fontSize: 11 }}>{mn.slice(0, 4)}</button>;
          })}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 4 }}>
          {ANN_JOURS.map(function (w) { return <div key={w} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "#9E9E9E" }}>{w}</div>; })}
          {cells.map(function (ds, i) {
            if (!ds) return <div key={"b" + i}></div>;
            var items = shiftsOn(ds), dr = yd.days[ds] || [], v = vacOf(ds), ref = refInfo(ds);
            var tot = items.reduce(function (a, x) { return a + x.h; }, 0);
            return (
              <div key={ds} onClick={function () { setSel(ds); setMoveTo(""); }}
                style={{ minHeight: 64, padding: 3, borderRadius: 8, cursor: "pointer", background: v ? "#FFF8E1" : "#FAFAFA", border: sel === ds ? "2px solid #2E7D32" : "1px solid #E0E0E0" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#616161" }}>{Number(ds.slice(8))}{v ? " 🏖" : ""}{tot ? " · " + tot + "h" : ""}</div>
                {items.map(function (x) { return <div key={x.key} style={{ background: colorOf(x.e), color: "#fff", borderRadius: 4, fontSize: 9, padding: "1px 3px", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nameOf(x.e)} {x.deb}</div>; })}
                {dr.length > 0 && <div style={{ border: "1px dashed #9E9E9E", borderRadius: 4, fontSize: 9, color: "#757575", padding: "1px 3px", marginTop: 2 }}>brouillon {dr.length}</div>}
                {ref && ref.n > 0 && year !== 2026 && <div style={{ fontSize: 9, color: "#E65100", marginTop: 2 }}>N-1 : {ref.n} pers.{ref.entrees ? " · " + ref.entrees + " ent." : ""}</div>}
              </div>
            );
          })}
        </div>
      </div>

      {sel && (
        <div style={card}>
          <div style={{ fontSize: 14, fontWeight: 800, color: "#2E7D32", textTransform: "capitalize" }}>{annLabel(sel)} {vacOf(sel) && <span style={{ fontSize: 11, color: "#E65100", textTransform: "none" }}>· {vacOf(sel)}</span>}</div>
          {(function () { var ad = advice(sel); return (
            <div style={{ fontSize: 12, margin: "6px 0", padding: 8, borderRadius: 8, background: "#FFF3E0", color: "#BF360C" }}>
              <div>📊 {ad.text}</div>
              {ad.rule && <div style={{ fontWeight: 700, marginTop: 4 }}>💡 {ad.rule}</div>}
              {freq[annShiftDate(sel, -364)] && freq[annShiftDate(sel, -364)].g && <div style={{ marginTop: 4 }}>👥 Groupes l'an dernier : {freq[annShiftDate(sel, -364)].g}</div>}
            </div>); })()}
          {selShifts.map(function (x) {
            return (
              <div key={x.key} style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4, flexWrap: "wrap" }}>
                <span style={{ background: colorOf(x.e), color: "#fff", borderRadius: 5, padding: "2px 8px", minWidth: 80, fontSize: 12 }}>{nameOf(x.e)}</span>
                <input type="time" value={x.deb} disabled={readOnly} onChange={function (e) { putShift(x.e, sel, e.target.value, x.fin, x.note); }} style={inp} />
                <input type="time" value={x.fin} disabled={readOnly} onChange={function (e) { putShift(x.e, sel, x.deb, e.target.value, x.note); }} style={inp} />
                <span style={{ fontSize: 11, color: "#757575" }}>{x.h} h</span>
                {!readOnly && <button onClick={function () { delShift(x.key); }} style={{ ...b, background: "#FFEBEE", color: "#C62828" }}>Supprimer</button>}
                {!readOnly && <span>
                  <input type="date" value={moveTo} onChange={function (e) { setMoveTo(e.target.value); }} style={inp} />
                  <button disabled={!moveTo} onClick={function () { putShift(x.e, moveTo, x.deb, x.fin, x.note); }} style={{ ...b, background: "#E3F2FD", color: "#1565C0", marginLeft: 4 }}>Copier ici</button>
                  <button disabled={!moveTo} onClick={function () { putShift(x.e, moveTo, x.deb, x.fin, x.note); delShift(x.key); setSel(moveTo); }} style={{ ...b, background: "#FFF3E0", color: "#E65100", marginLeft: 4 }}>Déplacer</button>
                </span>}
              </div>
            );
          })}
          {selShifts.length === 0 && selDraft.length === 0 && <div style={{ fontSize: 12, color: "#9E9E9E", marginTop: 6 }}>Rien de placé ce jour-là.</div>}
          {selDraft.map(function (it, idx) {
            return (
              <div key={"d" + idx} style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4, border: "1px dashed #9E9E9E", borderRadius: 8, padding: "4px 6px", flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, color: "#616161" }}>Brouillon : {it.deb} → {it.fin} ({p27Hours(it.deb, it.fin)} h) {it.p}</span>
                {!readOnly && <select defaultValue="" onChange={function (e) { placeDraft(sel, idx, e.target.value); }} style={inp}>
                  <option value="">Placer…</option>
                  {activeTeam.map(function (e) { return <option key={e.id} value={e.id}>{e.prenom || e.nom}</option>; })}
                </select>}
              </div>
            );
          })}
        </div>
      )}

      {!readOnly && (
        <div style={card}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#2E7D32", marginBottom: 6 }}>🧩 Brouillon {year} à partir de {year - 1}</div>
          <div style={{ fontSize: 12, color: "#616161", marginBottom: 6 }}>Reprend, jour pour jour (même jour de la semaine), les horaires de l'an dernier sans nom de personne. Tu choisis ensuite qui travaille. Les jours déjà placés ne sont pas touchés.</div>
          <label style={{ fontSize: 12 }}>Hausse de fréquentation prévue : <input type="number" value={yd.coef || 0} onChange={function (e) { setCoef(Number(e.target.value)); }} style={{ ...inp, width: 60 }} /> % </label>
          <button onClick={genDraft} style={{ ...b, background: "#2E7D32", color: "#fff", marginLeft: 8 }}>Préparer le brouillon</button>
          {yd.gen && <span style={{ fontSize: 11, color: "#757575", marginLeft: 8 }}>préparé le {yd.gen}</span>}
        </div>
      )}

      {!readOnly && <AlertSection year={year} shifts={allShifts} team={fullTeam} freq={freq} today={todayStr} />}
      <BilanSection year={year} freq={freq} shifts={allShifts} />

      <div style={card}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "#E65100", marginBottom: 6 }}>📊 Fréquentation (export de Popina)</div>
        <div style={{ fontSize: 12, color: "#616161", marginBottom: 6 }}>Colle ici une ligne par jour : date ; entrées ; chiffre d'affaires ; (facultatif) nombre de personnes en poste, utile pour 2025 (ex. 01/05/2025 ; 120 ; 1900 ; 3). Cinquième colonne facultative : les groupes du jour, ex. 2x50 ou 1x250 (01/05/2025 ; 120 ; 1900 ; 3 ; 2x50). Chaque jour affichera ensuite « N-1 » avec les entrées de l'an dernier.</div>
        <textarea value={freqTxt} onChange={function (e) { setFreqTxt(e.target.value); }} rows={3} style={{ width: "100%", boxSizing: "border-box", ...inp }} placeholder={"01/05/2026 ; 143 ; 2310,50\n02/05/2026 ; 98 ; 1500"} />
        <button onClick={importFreq} disabled={!freqTxt.trim()} style={{ ...b, background: "#FFB300", color: "#fff", marginTop: 4 }}>Importer</button>
        <span style={{ fontSize: 11, color: "#757575", marginLeft: 8 }}>{Object.keys(freq).length} jour(s) en mémoire</span>
      </div>
      {freqMsg && <div style={{ fontSize: 12, color: "#2E7D32", fontWeight: 700 }}>{freqMsg}</div>}
    </div>
  );
}


// Import UNIQUE du planning 2026 de la production dans la bêta, noms remplacés ("Salarié 1"…), sans aucune donnée personnelle.
window.abrImport2026 = function (setTeam, setShifts, done) {
  var B = "https://abracadaparc-rh-5dd09-default-rtdb.europe-west1.firebasedatabase.app/abracadaparc/";
  function get(k) { return fetch(B + k + ".json").then(function (r) { return r.json(); }).then(function (v) { return typeof v === "string" ? JSON.parse(v) : v; }); }
  return Promise.all([get("abr26_shifts_v4"), get("abr26_team_v2")]).then(function (res) {
    var sh = res[0] || {}, tm = res[1] || {};
    var list = (Array.isArray(tm) ? tm : Object.keys(tm).map(function (k) { return tm[k]; })).filter(function (e) { return e && e.id; })
      .sort(function (a, b) { return String(a.debut).localeCompare(String(b.debut)); });
    // Une même personne peut avoir plusieurs fiches (CDD puis apprentissage, doublons) : on la regroupe par nom
    function pkey(e) { return String((e.prenom || "") + " " + (e.nom || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "") || ("id" + e.id); }
    var map = {}, ht = [], byKey = {};
    list.forEach(function (e) {
      var kk = pkey(e), cur = byKey[kk];
      if (!cur) {
        var n = ht.length + 1;
        cur = { id: "h26_" + n, prenom: "Salarié " + n, nom: "", color: e.color || "#9E9E9E", actif: true, hist26: true, debut: e.debut || "2026-01-01", fin: e.fin || "2026-12-31", contrat: "Historique 2026", poste: "Polyvalent", heures_mois: 0, avenants: [], hv: 2 };
        byKey[kk] = cur; ht.push(cur);
      } else {
        if (e.debut && e.debut < cur.debut) cur.debut = e.debut;
        if (e.fin && e.fin > cur.fin) cur.fin = e.fin;
      }
      map[e.id] = cur.id;
    });
    var out = {};
    Object.keys(sh).forEach(function (k) {
      var ds = k.slice(-10), eid = k.slice(0, -11);
      if (!map[eid] || !sh[k] || !sh[k].type) return;
      var ok = map[eid] + "_" + ds;
      if (out[ok] && out[ok].type === "travail" && sh[k].type !== "travail") return;
      out[ok] = { type: sh[k].type, deb: sh[k].deb, fin: sh[k].fin, h: sh[k].h };
    });
    setTeam(function (p) { var base = (p || []).filter(function (e) { return !(e && e.hist26); }); return base.concat(ht); });
    setShifts(function (p) { var keep = {}; Object.keys(p || {}).forEach(function (k) { if (k.indexOf("h26_") !== 0) keep[k] = p[k]; }); return Object.assign(keep, out); });
    if (done) done(ht.length, Object.keys(out).length);
  });
};


// ═══ Assistante RH : alertes automatiques + liste 2027 ═══
var P27_SMIC = 12.51; // depuis le 1er décembre 2026
var ALERTES_INIT27 = [
  { id: "b1", type: "rh", done: false, titre: "Avenant du contrat de février : heures à confirmer", detail: "À faire signer avant la reprise. Confirmer avec Endrix le type de contrat, la modulation et le délai de prévenance.", echeance: "2027-01-25" },
  { id: "b2", type: "legal", done: false, titre: "Vérifier avec Endrix que tous les contrats 2027 respectent le SMIC à 12,51 €/h", detail: "Le SMIC est passé de 12,31 € à 12,51 € le 1er décembre 2026. L'assistante signale aussi les taux inférieurs.", echeance: "2027-01-31" },
  { id: "b3", type: "rh", done: false, titre: "Demander à Endrix le coût global employeur mensuel", detail: "Pour remplacer l'estimation à 15 €/h du bilan et calculer la vraie rentabilité.", echeance: "2027-02-15" },
  { id: "b4", type: "rh", done: false, titre: "Recruter et signer les contrats de la saison", detail: "Prévoir les postes de la saison 2027, les contrats et les avenants. Les DPAE se font avant le premier jour de travail de chacun.", echeance: "2027-03-10" },
  { id: "b5", type: "rh", done: false, titre: "Envoyer le planning d'ouverture à l'équipe", detail: "Bouton « Envoyer la mise à jour à l'équipe » dans Planning équipe. Pour les CDD modulables, remettre le planning au moins 3 semaines à l'avance.", echeance: "2027-03-10" },
  { id: "b6", type: "rh", done: false, titre: "Solder les congés payés des contrats terminés", detail: "Vérifier avec Endrix ce qui a été payé en indemnité de congés à la fin des contrats 2026.", echeance: "2027-02-28" },
  { id: "b8", type: "comm", done: false, titre: "Fixer les objectifs 2027 mois par mois", detail: "Onglet Années 2027+ > Bilan : objectif de CA annuel réparti comme l'an dernier, suivi à chaque fin de mois.", echeance: "2027-03-15" }
];

function p27Ym(ds) { return ds.slice(0, 7); }
function p27CP(emp, shifts, today) {
  var curKey = p27Ym(today), end = emp.fin && emp.fin < today ? emp.fin : today;
  var months = {}, pris = 0;
  Object.keys(shifts).forEach(function (k) {
    if (k.slice(0, -11) !== emp.id) return;
    var ds = k.slice(-10), sh = shifts[k];
    if (!sh || ds < emp.debut || (emp.fin && ds > emp.fin)) return;
    if ((sh.type === "travail" || sh.type === "ecole") && (p27Ym(ds) < curKey || (emp.fin && emp.fin < today))) months[p27Ym(ds)] = 1;
    if (sh.type === "conges") pris++;
  });
  var acquis = Object.keys(months).length * 2.5 + Number(emp.cp_acquis_initial || 0);
  var total = pris + Number(emp.cp_ajustement || 0);
  return { acquis: acquis, pris: total, restants: Math.round((acquis - total) * 10) / 10 };
}

// ═══ Modulation : compteur d'heures sur toute la durée du contrat ═══
function p27DaysIn(ym) { var y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)); return new Date(y, m, 0).getDate(); }
var P27_PLAN = {};
function p27SetPlan(sh) { if (sh && typeof sh === "object") P27_PLAN = sh; }
function p27Opts(emp, ds) {
  var sh = P27_PLAN[(emp && emp.id) + "_" + ds], deb = sh && sh.type === "travail" && /^\d{1,2}:\d{2}$/.test(String(sh.deb || "")) ? String(sh.deb) : null;
  return { minor: p27IsMinor(emp, ds), planDeb: deb };
}
function p27RealH(empId, ds, punches, minor) {
  var l = punches && punches[empId + "_" + ds]; if (!l) return null;
  var r = p27PunchDay(l, typeof minor === "object" && minor ? minor : { minor: minor }); return r.complete ? Math.round(r.workedMin / 6) / 10 : null;
}
function p27Modul(emp, shifts, today, punches) {
  var res = [];
  (emp.avenants || []).forEach(function (av) {
    if (!av || !av.modulable || !(Number(av.hs) > 0) || !av.debut || !av.fin) return;
    var months = [], cur = av.debut.slice(0, 7), last = av.fin.slice(0, 7), totL = 0, totD = 0, totP = 0, guard = 0;
    while (cur <= last && guard++ < 30) {
      var dim = p27DaysIn(cur), first = cur + "-01", lastD = cur + "-" + (dim < 10 ? "0" + dim : dim);
      var a = av.debut > first ? av.debut : first, z = av.fin < lastD ? av.fin : lastD;
      var overlap = Math.round((new Date(z + "T12:00") - new Date(a + "T12:00")) / 86400000) + 1;
      var lisse = Number(av.hs) * 52 / 12 * (overlap / dim), done = 0, plan = 0;
      for (var i = 0; i < overlap; i++) {
        var ds = annShiftDate(a, i), sh = shifts[emp.id + "_" + ds], rh = ds <= today ? p27RealH(emp.id, ds, punches, p27Opts(emp, ds)) : null;
        if (rh != null) { done += rh; continue; }
        if (sh && sh.type === "travail") { var h = Number(sh.h) || (sh.deb && sh.fin ? p27Hours(sh.deb, sh.fin) : 0); if (ds <= today) done += h; else plan += h; }
      }
      months.push({ ym: cur, lisse: Math.round(lisse * 10) / 10, done: Math.round(done * 10) / 10, plan: Math.round(plan * 10) / 10 });
      totL += lisse; totD += done; totP += plan;
      var yy = Number(cur.slice(0, 4)), mm = Number(cur.slice(5, 7)) + 1; if (mm > 12) { mm = 1; yy++; }
      cur = yy + "-" + (mm < 10 ? "0" + mm : mm);
    }
    res.push({ av: av, months: months, totL: Math.round(totL * 10) / 10, totD: Math.round(totD * 10) / 10, totP: Math.round(totP * 10) / 10, ecart: Math.round((totD + totP - totL) * 10) / 10 });
  });
  return res;
}

function p27Cell(v) { var t = String(v == null ? "" : v).replace(/[\r\n;"]/g, " "); return /^[=+\-@\t]/.test(t) && isNaN(Number(t.replace(",", "."))) ? "'" + t : t; }
function p27CsvDownload(name, text) {
  var blob = new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" });
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { document.body.removeChild(a); }, 500);
}


// ═══ Export mensuel pour l'expert-comptable (heures, présences, congés, modulation) ═══
function p27Num(x) { return String(Math.round(x * 10) / 10).replace(".", ","); }
function p27PayrollCsv(team, shifts, punches, month, today) {
  shifts = shifts || {}; punches = punches || {};
  var first = month + "-01", dim = p27DaysIn(month), last = month + "-" + p27Pad(dim);
  var head = ["Salarié", "Mois", "Jours travaillés", "Heures travaillées", "Dont heures pointées", "Dont heures du planning", "Heures lissées payées (modulation)", "Écart cumulé modulation (h)", "Jours de congés pris dans le mois", "Congés acquis cumulés (j)", "Congés restants (j)", "Jours d'école", "Pointages incomplets", "Observations"];
  var sum = [head.join(";")], det = ["Salarié;Date;Nature;Début;Fin;Heures;Source"];
  (team || []).forEach(function (e) {
    if (!e || !e.id) return;
    if (e.debut && e.debut > last) return; if (e.fin && e.fin < first) return;
    var nom = p27Cell(e.prenom || e.nom || e.id), jours = 0, hp = 0, hpl = 0, cong = 0, ecole = 0, inc = 0, obs = [];
    for (var d = 1; d <= dim; d++) {
      var ds = month + "-" + p27Pad(d), k = e.id + "_" + ds, sh = shifts[k], pl = punches[k];
      var pr = pl && p27Norm(pl).length ? p27PunchDay(pl, p27Opts(e, ds)) : null;
      if (pr && pr.complete) { var h1 = Math.round(pr.workedMin / 6) / 10; hp += h1; jours++; det.push([nom, ds, "Travail", p27TimeOf(pr.in), p27TimeOf(pr.out), p27Num(h1), "pointage"].join(";")); continue; }
      if (pr && !pr.complete) inc++;
      if (!sh) continue;
      if (sh.type === "travail") { var h = Number(sh.h) || (sh.deb && sh.fin ? p27Hours(sh.deb, sh.fin) : 0); hpl += h; jours++; det.push([nom, ds, "Travail", p27Cell(sh.deb), p27Cell(sh.fin), p27Num(h), pr ? "planning (pointage incomplet)" : (ds > today ? "planning (à venir)" : "planning")].join(";")); }
      else if (sh.type === "conges") { cong++; det.push([nom, ds, "Congé payé", "", "", "", "planning"].join(";")); }
      else if (sh.type === "ecole") { ecole++; det.push([nom, ds, "École", "", "", "", "planning"].join(";")); }
    }
    var lis = 0, cum = 0;
    p27Modul(e, shifts, today, punches).forEach(function (m) { m.months.forEach(function (x) { if (x.ym === month) lis += x.lisse; if (x.ym <= month) cum += (x.done + x.plan) - x.lisse; }); });
    if (!jours && !cong && !ecole && !lis && !inc) { var keep = det.length; return; }
    var cp = p27CP(e, shifts, today);
    if (inc) obs.push(inc + " jour(s) à corriger avant la paie");
    if (hpl > 0) obs.push("heures du planning : à remplacer par les pointages si disponibles");
    sum.push([nom, month, jours, p27Num(hp + hpl), p27Num(hp), p27Num(hpl), lis ? p27Num(lis) : "", lis || cum ? p27Num(cum) : "", cong, p27Num(cp.acquis), p27Num(cp.restants), ecole, inc, p27Cell(obs.join(" / "))].join(";"));
  });
  return "RÉCAPITULATIF " + month + " (généré le " + today + ")\n" + sum.join("\n") + "\n\nDÉTAIL PAR JOUR\n" + det.join("\n") + "\n";
}

function ExportEndrix(props) {
  var team = props.team || [], today = props.today;
  var pm = new Date(today + "T12:00"); pm.setDate(1); pm.setMonth(pm.getMonth() - 1);
  var st = React.useState(fmtLocal(pm).slice(0, 7)), month = st[0], setMonth = st[1];
  function go() { if (!/^\d{4}-\d{2}$/.test(month)) return; p27CsvDownload("export_paie_" + month + ".csv", p27PayrollCsv(team, props.shifts, props.punches, month, today)); }
  return (
    <div style={{ background: "#fff", border: "1px solid #E0E0E0", borderRadius: 10, padding: 14, marginBottom: 14 }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: "#37474F" }}>📤 Export mensuel pour Endrix</div>
      <div style={{ fontSize: 12, color: "#616161", margin: "4px 0 8px" }}>Un fichier par mois : heures travaillées de chaque salarié (pointées, sinon planning), congés pris et restants, jours d'école, compteur de modulation. Tu l'envoies toi-même à Endrix : il n'a pas besoin d'accès à l'outil.</div>
      <input type="month" value={month} onChange={function (ev) { setMonth(ev.target.value); }} style={{ padding: 6, border: "1px solid #CFD8DC", borderRadius: 6 }} />
      <button onClick={go} style={{ marginLeft: 8, padding: "7px 12px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 6, fontWeight: 700, cursor: "pointer" }}>Télécharger l'export</button>
    </div>
  );
}

function ModulationPanel(props) {
  var team = props.team || [], shifts = props.shifts || {}, today = props.today;
  p27SetPlan(shifts);
  var pm = new Date(today + "T12:00"); pm.setDate(1); pm.setMonth(pm.getMonth() - 1);
  var defMonth = fmtLocal(pm).slice(0, 7);
  var st = React.useState(defMonth), month = st[0], setMonth = st[1];
  var list = [];
  var punches = props.punches || {};
  team.forEach(function (e) { p27Modul(e, shifts, today, punches).forEach(function (m) { list.push({ e: e, m: m }); }); });
  function exportMonth() {
    var lines = ["Salarié;Date;Début;Fin;Heures travaillées;Source"], sums = [];
    team.forEach(function (e) {
      var tot = 0;
      var keys = {}; Object.keys(shifts).forEach(function (k) { if (k.slice(0, -11) === e.id) keys[k] = 1; });
      Object.keys(punches).forEach(function (k) { if (k.slice(0, -11) === e.id) keys[k] = 1; });
      Object.keys(keys).sort().forEach(function (k) {
        var ds = k.slice(-10), sh = shifts[k];
        if (ds.slice(0, 7) !== month) return;
        var pl = punches[k], pr = pl ? p27PunchDay(pl, p27Opts(e, ds)) : null;
        if (pr && pr.complete) { var hp = Math.round(pr.workedMin / 6) / 10; tot += hp; lines.push([p27Cell(e.prenom || e.nom), ds, p27TimeOf(pr.in), p27TimeOf(pr.out), String(hp).replace(".", ","), "pointage"].join(";")); return; }
        if (!sh || sh.type !== "travail") return;
        var h = Number(sh.h) || (sh.deb && sh.fin ? p27Hours(sh.deb, sh.fin) : 0); tot += h;
        lines.push([p27Cell(e.prenom || e.nom), ds, p27Cell(sh.deb), p27Cell(sh.fin), String(h).replace(".", ","), pr ? "planning (pointage incomplet)" : "planning"].join(";"));
      });
      var lis = 0; p27Modul(e, shifts, today, punches).forEach(function (m) { m.months.forEach(function (x) { if (x.ym === month) lis += x.lisse; }); });
      if (tot > 0 || lis > 0) sums.push([p27Cell(e.prenom || e.nom), "TOTAL " + month, "", "", String(Math.round(tot * 10) / 10).replace(".", ",") + " (lissé payé : " + String(Math.round(lis * 10) / 10).replace(".", ",") + ")"].join(";"));
    });
    p27CsvDownload("heures_travaillees_" + month + ".csv", lines.concat([""]).concat(sums).join("\n"));
  }
  return (
    <div style={{ background: "#fff", border: "1px solid #E0E0E0", borderRadius: 10, padding: 14, marginBottom: 14 }}>
      <div style={{ fontSize: 15, fontWeight: 800, color: "#37474F" }}>⏱️ Compteur de modulation (heures sur toute la durée du contrat)</div>
      <div style={{ fontSize: 12, color: "#616161", margin: "4px 0 8px" }}>Pour chaque CDD saisonnier modulable : heures lissées payées chaque mois, heures réellement travaillées (réalisées + prévues au planning), écart cumulé. À la fin du contrat, un solde positif = heures supplémentaires à payer, un solde négatif = heures payées en trop.</div>
      {list.length === 0 && <div style={{ fontSize: 12, color: "#9E9E9E" }}>Aucun contrat modulable avec dates et heures par semaine. Dans « Contrats et avenants », choisis « CDD saisonnier modulable », renseigne les dates et les heures par semaine.</div>}
      {list.map(function (x, i) {
        var m = x.m, cum = 0, cumL = 0;
        var tot = Math.round((m.totD + m.totP) * 10) / 10;
        return <div key={i} style={{ borderTop: "1px solid #F1F1F1", padding: "8px 0" }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{x.e.prenom || x.e.nom} · {m.av.hs} h/sem du {m.av.debut} au {m.av.fin} · total à faire {m.totL} h</div>
          <table style={{ fontSize: 11, borderCollapse: "collapse", marginTop: 4 }}><thead><tr style={{ color: "#757575" }}><th style={{ textAlign: "left", padding: "2px 8px" }}>Mois</th><th>Lissé payé</th><th>Réalisé</th><th>Prévu</th><th>Écart du mois</th><th>Écart cumulé</th></tr></thead><tbody>
            {m.months.map(function (r) {
              var real = r.done + r.plan; cum += real - r.lisse; cumL += r.lisse;
              var c = Math.round(cum * 10) / 10, d = Math.round((real - r.lisse) * 10) / 10;
              return <tr key={r.ym} style={{ textAlign: "center" }}><td style={{ textAlign: "left", padding: "2px 8px" }}>{r.ym}</td><td>{r.lisse}</td><td>{r.done}</td><td>{r.plan}</td><td style={{ color: d > 0 ? "#E65100" : d < 0 ? "#1565C0" : "#616161" }}>{d > 0 ? "+" : ""}{d}</td><td style={{ fontWeight: 700, color: c > 0 ? "#E65100" : c < 0 ? "#1565C0" : "#616161" }}>{c > 0 ? "+" : ""}{c}</td></tr>;
            })}
          </tbody></table>
          <div style={{ fontSize: 12, marginTop: 4, fontWeight: 700, color: m.ecart > 0 ? "#E65100" : m.ecart < 0 ? "#1565C0" : "#2E7D32" }}>
            Fin de contrat prévue : {tot} h au planning pour {m.totL} h à faire → {m.ecart > 0 ? "+" + m.ecart + " h en plus à payer (heures complémentaires si le contrat est à moins de 35 h par semaine, majorées d'au moins 10 % : à confirmer par Endrix)" : m.ecart < 0 ? m.ecart + " h : payées en trop (ou à placer au planning)" : "pile les heures du contrat"}
            {m.ecart < 0 && Number(x.e.taux) > 0 ? " (≈ " + Math.round(-m.ecart * Number(x.e.taux)) + " € brut)" : ""}
          </div>
        </div>;
      })}
      <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 12 }}>
        <span>Export pour le service paie, mois :</span>
        <input type="month" value={month} onChange={function (ev) { setMonth(ev.target.value); }} style={{ padding: "3px 6px" }} />
        <button onClick={exportMonth} style={{ padding: "5px 12px", borderRadius: 6, border: "1px solid #2E7D32", background: "#E8F5E9", cursor: "pointer", fontWeight: 700 }}>⬇ Heures réellement travaillées (CSV)</button>
      </div>
    </div>
  );
}

function AssistanteRH(props) {
  var punchesA = useStorage(P27_PUNCH_KEY, {})[0] || {};
  p27SetPlan(props.shifts);
  var team = props.team || [], shifts = props.shifts || {};
  var today = fmtLocal(new Date()), y = new Date().getFullYear();
  var seasonYear = today > y + "-11-10" ? y + 1 : y;
  var cur = team.filter(function (e) { return e && e.actif && !e.hist26; });
  var items = [];
  function add(lvl, cat, txt) { items.push({ lvl: lvl, cat: cat, txt: txt }); }
  var in30 = annShiftDate(today, 30), in21 = annShiftDate(today, 21), in45 = annShiftDate(today, 45);
  cur.forEach(function (e) {
    var nom = e.prenom || e.nom;
    var cp = p27CP(e, shifts, today);
    if (cp.restants < 0) add(2, "Congés payés", nom + " : solde négatif de " + Math.abs(cp.restants) + " jour(s) (acquis " + cp.acquis + ", pris " + cp.pris + "). À corriger ou à vérifier avec Endrix.");
    if (e.fin && e.fin >= today && e.fin <= in45 && cp.restants > 0.5) add(1, "Congés payés", nom + " : contrat fini le " + e.fin + " avec " + cp.restants + " jour(s) de congés restants. À poser avant la fin, sinon indemnité à payer au solde de tout compte.");
    if (e.fin && e.fin < today && e.fin >= annShiftDate(today, -30) && cp.restants > 0.5) add(1, "Congés payés", nom + " : contrat terminé le " + e.fin + ", " + cp.restants + " jour(s) de congés restants à régler en indemnité. À vérifier avec Endrix.");
    if (e.fin && e.fin >= today && e.fin <= in30) add(1, "Contrats", nom + " : fin de contrat le " + e.fin + ". Prévoir solde de tout compte, attestation France Travail, ou renouvellement par avenant.");
    if (e.debut && e.debut > today && e.debut <= in21) add(1, "Contrats", nom + " : démarre le " + e.debut + ". La DPAE doit être faite avant le premier jour de travail.");
    p27Modul(e, shifts, today, punchesA).forEach(function (m) {
      if (m.av.fin < today) return;
      if (m.ecart >= 10) add(1, "Modulation", nom + " : le planning prévoit " + m.ecart + " h de plus que le contrat (" + m.totL + " h). Ces heures en plus seront à payer (heures complémentaires majorées si le contrat est à moins de 35 h par semaine) : retire des heures au planning ou prévois un avenant.");
      if (m.ecart > 0.1 * m.totL && m.ecart >= 10 && Number(m.av.hs) < 35) add(2, "Modulation", nom + " : l'écart (" + m.ecart + " h) dépasse 10 % des " + m.totL + " h du contrat. La limite légale des heures complémentaires est en principe de 10 % (jusqu'à un tiers si un accord le prévoit) : avenant ou accord à prévoir avec Endrix.");
      if (m.ecart <= -10) add(1, "Modulation", nom + " : il manque " + (-m.ecart) + " h au planning pour atteindre les " + m.totL + " h du contrat (heures payées en trop sinon). Ajoute des heures aux périodes chargées.");
    });
    var ct = p27Contract(e, today > (e.debut || "") ? today : (e.debut || today));
    var taux = Number(e.taux) || 0, isApp = /apprenti|stage|stagiaire/i.test((e.contrat || "") + " " + (e.type || ""));
    if (taux > 0 && taux < P27_SMIC && !isApp && (!e.fin || e.fin >= today)) add(1, "Paie", nom + " : taux horaire " + taux + " € inférieur au SMIC actuel (" + P27_SMIC + " €).");
    if (ct && ct.modulable && (!e.fin || e.fin >= in21) && (!e.debut || e.debut <= in21)) {
      var has = false; for (var i = 0; i < 7; i++) { var k = e.id + "_" + annShiftDate(in21, i); if (shifts[k]) has = true; }
      if (!has) add(1, "Planning", nom + " (modulation) : aucun planning saisi pour la semaine du " + annLabel(in21) + ". À remettre 3 semaines à l'avance.");
    }
  });
  cur.forEach(function (e) {
    for (var di = 1; di <= 7; di++) {
      var pds = annShiftDate(today, -di), pl = punchesA[e.id + "_" + pds]; if (!pl) continue;
      var pr = p27PunchDay(pl, p27Opts(e, pds));
      if (!p27Norm(pl).length) add(2, "Pointage", (e.prenom || e.nom) + " le " + pds + " : données de pointage illisibles. À vérifier ou ressaisir dans l'onglet Pointage.");
      else if (!pr.complete) add(2, "Pointage", (e.prenom || e.nom) + " le " + pds + " : pointage incomplet (" + pr.anomalies.join(" ") + ") À corriger dans l'onglet Pointage avant la paie.");
      else if (pr.anomalies.length) add(1, "Pointage", (e.prenom || e.nom) + " le " + pds + " : " + pr.anomalies.join(" "));
    }
  });
  var lastMonA = annShiftDate(p27Mon(today), -7), validsA = useStorage(P27_VAL_KEY, {})[0] || {}, dowA = new Date(today + "T12:00").getDay();
  cur.forEach(function (e) {
    var rc = p27Recap(e, lastMonA, punchesA); if (!rc.days.length || rc.incomplete) return;
    var v = validsA[p27ValidKey(e.id, lastMonA)];
    if (v && v.sig === rc.sig && !v.ok) add(2, "Pointage", (e.prenom || e.nom) + " a contesté ses heures de la semaine du " + lastMonA + " : « " + (v.note || "") + " ». À régler avant la paie.");
    else if (!(v && v.sig === rc.sig) && dowA !== 1) add(1, "Pointage", (e.prenom || e.nom) + " n'a pas encore validé ses heures de la semaine du " + lastMonA + " (" + p27HM(rc.totalMin) + ").");
  });
  var open = seasonYear + "-03-31", dleft = Math.round((new Date(open + "T12:00") - new Date(today + "T12:00")) / 86400000);
  var hdr = dleft > 0 ? "Ouverture dans " + dleft + " jours (" + annLabel(open) + ")." : "Saison en cours.";
  var cats = {}; items.forEach(function (it) { (cats[it.cat] = cats[it.cat] || []).push(it); });
  return (
    <div>
      <div style={{ background: "#fff", border: "1px solid #CFD8DC", borderRadius: 14, padding: 16, marginBottom: 14 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: "#37474F" }}>🧑‍💼 Ton assistante RH</div>
        <div style={{ fontSize: 12, color: "#616161", marginBottom: 8 }}>{hdr} Les alertes ci-dessous se recalculent toutes seules à partir de tes plannings, contrats et congés. À faire valider par Endrix pour les points juridiques.</div>
        {items.length === 0 && <div style={{ fontSize: 13, color: "#2E7D32", fontWeight: 700 }}>Aucune alerte automatique pour le moment.</div>}
        {Object.keys(cats).map(function (c) {
          return <div key={c} style={{ marginTop: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#455A64" }}>{c}</div>
            {cats[c].map(function (it, i) { return <div key={i} style={{ fontSize: 12, padding: "3px 0", color: it.lvl === 2 ? "#B71C1C" : "#6D4C41" }}>{it.lvl === 2 ? "🔴" : "🟠"} {it.txt}</div>; })}
          </div>;
        })}
      </div>
      <ModulationPanel team={cur} shifts={shifts} today={today} punches={punchesA} />
      <ExportEndrix team={team} shifts={shifts} today={today} punches={punchesA} />
      <AlertSection year={seasonYear} shifts={shifts} team={cur} freq={props.freq || {}} today={today} />
      <NotesAlertes alertes={props.alertes} setAlertes={props.setAlertes} />
    </div>
  );
}

/* ============================================================
   POINTAGE (beta) — tablette du parc, code personnel + badge
   Stockage : abracadaparc/<ABR_ROOT>/abr27_pointages_v1/<empId>_<date> = [{t,ts,src,note}]
   t : in | ps (début pause) | pe (fin pause) | out
   ============================================================ */
var P27_PAUSE = 30, P27_TOL = 5, P27_REMIND_H = 5, P27_CODES_KEY = "abr27_pointage_codes_v1", P27_DEV_KEY = "abr27_pointage_devices_v1", P27_PUNCH_KEY = "abr27_pointages_v1";
var P27_PUNCH_LABEL = { in: "Prise de poste", ps: "Début de pause", pe: "Fin de pause", out: "Fin de poste" };

function p27DateOf(ts) { return fmtLocal(new Date(ts)); }
function p27TimeOf(ts) { var d = new Date(ts); return p27Pad(d.getHours()) + ":" + p27Pad(d.getMinutes()); }

// Nettoie une liste de pointages venant de Firebase (tableau, objet indexé ou donnée corrompue)
// Moins de 18 ans à la date ds (date de naissance ddn, sinon case mineur)
function p27IsMinor(emp, ds) {
  if (!emp) return false;
  if (emp.ddn && /^\d{4}-\d{2}-\d{2}$/.test(emp.ddn) && ds) { var b = emp.ddn.split("-"), d = ds.split("-"), age = Number(d[0]) - Number(b[0]); if (Number(d[1]) < Number(b[1]) || (Number(d[1]) === Number(b[1]) && Number(d[2]) < Number(b[2]))) age--; return age < 18; }
  return !!emp.mineur;
}
function p27Norm(list) {
  var arr = Array.isArray(list) ? list : (list && typeof list === "object" ? Object.keys(list).map(function (k) { return list[k]; }) : []);
  return arr.filter(function (p) { return p && typeof p === "object" && (p.t === "in" || p.t === "ps" || p.t === "pe" || p.t === "out") && typeof p.ts === "number" && isFinite(p.ts); });
}
// Prochaines actions autorisées d'après la séquence déjà pointée (anti-incohérence)
function p27Next(punches) {
  var last = null; p27Norm(punches).sort(function (a, b) { return a.ts - b.ts; }).forEach(function (p) { last = p.t; });
  if (!last || last === "out") return last === "out" ? [] : ["in"];
  if (last === "in") return ["ps", "out"];
  if (last === "ps") return ["pe"];
  if (last === "pe") return ["out"];
  return [];
}

// Calcul d'une journée. opts : {minor, pause, tol, noPunchDeduct}
function p27PunchDay(punches, opts) {
  opts = opts || {}; var pause = opts.pause == null ? P27_PAUSE : opts.pause, tol = opts.tol == null ? P27_TOL : opts.tol;
  var list = p27Norm(punches).slice().sort(function (a, b) { return a.ts - b.ts; });
  var res = { in: null, out: null, grossMin: 0, pauseMin: 0, deductMin: 0, workedMin: 0, anomalies: [], complete: false };
  var inP = list.filter(function (p) { return p.t === "in"; })[0];
  var outP = list.filter(function (p) { return p.t === "out"; }).slice(-1)[0];
  if (!inP) { if (list.length) res.anomalies.push("Pas de prise de poste pointée."); return res; }
  res.in = inP.ts;
  var open = null;
  list.forEach(function (p) {
    if (p.t === "ps") { if (open != null) res.anomalies.push("Deux débuts de pause de suite."); open = p.ts; }
    if (p.t === "pe") { if (open == null) res.anomalies.push("Fin de pause sans début."); else { res.pauseMin += Math.round((p.ts - open) / 60000); open = null; } }
  });
  if (open != null) res.anomalies.push("Début de pause sans fin de pause.");
  if (!outP || outP.ts <= inP.ts) { res.anomalies.push(outP ? "Fin de poste avant la prise de poste." : "Fin de poste non pointée."); return res; }
  res.out = outP.ts;
  var effIn = inP.ts;
  if (opts.planDeb) {
    var pm = /^(\d{1,2}):(\d{2})$/.exec(opts.planDeb), d0 = new Date(inP.ts);
    if (pm) { var pt = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), Number(pm[1]), Number(pm[2]), 0, 0).getTime(), late = inP.ts - pt; if (late > 0 && late <= tol * 60000 + 59999) { effIn = pt; res.graceMin = Math.round(late / 60000); } }
  }
  res.grossMin = Math.round((outP.ts - effIn) / 60000);
  var needAfter = opts.minor ? 270 : 360, hadPause = res.pauseMin > 0 || list.some(function (p) { return p.t === "ps"; });
  if (res.grossMin >= needAfter && !hadPause) {
    res.deductMin = opts.noPunchDeduct == null ? pause : opts.noPunchDeduct;
    res.anomalies.push("Pause non pointée : " + res.deductMin + " min retirées d'office. À faire confirmer par le salarié.");
  } else if (hadPause) {
    if (res.pauseMin > pause + tol) { res.deductMin = res.pauseMin; res.anomalies.push("Pause de " + res.pauseMin + " min (plus de " + (pause + tol) + " min) : retirée en totalité."); }
    else { res.deductMin = pause; if (res.pauseMin < 20) res.anomalies.push("Pause de " + res.pauseMin + " min : moins de 20 min (obligation légale à partir de 6 h)."); }
  }
  if (res.deductMin > res.grossMin) res.deductMin = res.grossMin;
  if (res.grossMin > 13 * 60) res.anomalies.push("Journée de plus de 13 h : oubli probable de fin de poste.");
  res.workedMin = res.grossMin - res.deductMin; res.complete = true;
  return res;
}

function p27Sha(str) {
  try {
    if (window.crypto && window.crypto.subtle) {
      return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      });
    }
  } catch (e) {}
  return Promise.reject(new Error("crypto indisponible"));
}
function p27RandCode(n) { var a = new Uint32Array(n), s = ""; (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 1e9); }); for (var i = 0; i < n; i++) s += a[i] % 10; return s; }

// File d'attente persistante : un pointage n'est retiré de la file que quand Firebase l'a confirmé
var P27_QUEUE_KEY = "abr27_punch_queue";
function p27QueueGet() { try { var q = JSON.parse(localStorage.getItem(P27_QUEUE_KEY) || "[]"); return Array.isArray(q) ? q.filter(function (x) { return x && x.emp && x.punch && typeof x.punch.ts === "number"; }) : []; } catch (e) { return []; } }
function p27QueueSet(q) { try { localStorage.setItem(P27_QUEUE_KEY, JSON.stringify(q)); } catch (e) {} }
function p27AddPunch(list, punch) {
  list = p27Norm(list);
  if (list.some(function (p) { return p.t === punch.t && p.ts === punch.ts; })) return list;
  list.push(punch); return list;
}
function p27SendFb(item, done) {
  try {
    var db = typeof getFbDb === "function" ? getFbDb() : null;
    if (!db) { return; }
    var k = item.emp + "_" + p27DateOf(item.punch.ts), root = (window.ABR_ROOT || "abracadaparc/");
    db.ref(root + P27_PUNCH_KEY + "/" + k).transaction(function (cur) { return p27AddPunch(cur, item.punch); }, function (err, committed) { if (!err && committed && done) done(item); });
  } catch (e) { console.error("pointage fb", e); }
}
function p27Flush() {
  p27QueueGet().forEach(function (it) {
    p27SendFb(it, function (ok) { p27QueueSet(p27QueueGet().filter(function (x) { return !(x.emp === ok.emp && x.punch.ts === ok.punch.ts && x.punch.t === ok.punch.t); })); });
  });
}
// Heure du serveur Firebase (corrige une tablette mal réglée)
function p27ServerOffset() { return Number(window.__abrOffset || 0); }
function p27InitOffset() {
  try {
    var db = typeof getFbDb === "function" ? getFbDb() : null;
    if (db && !window.__abrOffsetInit) { window.__abrOffsetInit = true; db.ref(".info/serverTimeOffset").on("value", function (sn) { var v = Number(sn.val()); if (isFinite(v)) window.__abrOffset = v; }); }
  } catch (e) {}
}
function p27Now() { return Date.now() + p27ServerOffset(); }

// Écriture d'un pointage : local tout de suite, file persistante, puis Firebase (transaction)
function p27WritePunch(emp, punch, localSet) {
  var k = emp + "_" + p27DateOf(punch.ts);
  localSet(function (prev) { var n = Object.assign({}, prev || {}); n[k] = p27AddPunch(n[k], punch); try { localStorage.setItem(P27_PUNCH_KEY, JSON.stringify(n)); } catch (e) {} return n; });
  var q = p27QueueGet(); q.push({ emp: emp, punch: punch }); p27QueueSet(q);
  p27Flush();
}

function p27DeletePunch(emp, ds, ts, localSet) {
  var k = emp + "_" + ds;
  function flt(list) { return p27Norm(list).filter(function (p) { return p.ts !== ts; }); }
  localSet(function (prev) { var n = Object.assign({}, prev || {}); n[k] = flt(n[k]); try { localStorage.setItem(P27_PUNCH_KEY, JSON.stringify(n)); } catch (e) {} return n; });
  try {
    var db = typeof getFbDb === "function" ? getFbDb() : null;
    if (db) db.ref((window.ABR_ROOT || "abracadaparc/") + P27_PUNCH_KEY + "/" + k).transaction(function (cur) { return flt(cur); });
  } catch (e) { console.error("pointage fb", e); }
}

var P27_VAL_KEY = "abr27_pointage_valid_v1";
// Récapitulatif d'une semaine (lundi -> dimanche) pour un salarié
function p27Recap(emp, monday, punches) {
  var days = [], tot = 0, sig = [], incomplete = false;
  for (var i = 0; i < 7; i++) {
    var ds = annShiftDate(monday, i), l = (punches || {})[emp.id + "_" + ds];
    if (!l || !p27Norm(l).length) continue;
    var r = p27PunchDay(l, p27Opts(emp, ds));
    if (!r.complete) incomplete = true;
    days.push({ ds: ds, r: r }); tot += r.workedMin; sig.push(ds + ":" + r.workedMin + ":" + r.in + ":" + r.out);
  }
  return { days: days, totalMin: tot, sig: sig.join("|"), incomplete: incomplete };
}
function p27ValidKey(empId, monday) { return empId + "_" + monday; }
function p27WriteValid(key, rec, localSet) {
  localSet(function (prev) { var n = Object.assign({}, prev || {}); n[key] = rec; try { localStorage.setItem(P27_VAL_KEY, JSON.stringify(n)); } catch (e) {} return n; });
  try {
    var db = typeof getFbDb === "function" ? getFbDb() : null;
    if (db) db.ref((window.ABR_ROOT || "abracadaparc/") + P27_VAL_KEY + "/" + key).set(rec);
  } catch (e) { console.error("validation fb", e); }
}
function p27HM(min) { var h = Math.floor(min / 60), m = Math.round(min % 60); return h + " h " + p27Pad(m); }

function Pointage27Kiosk(props) {
  var team = props.team, punches = props.punches, setPunches = props.setPunches, codes = props.codes, valids = props.valids || {}, setValids = props.setValids || function () {};
  var st = React.useState({ badge: "", pin: "", msg: "", who: null, fails: 0, lockUntil: (function () { try { return Number(localStorage.getItem("abr27_lock") || 0); } catch (e) { return 0; } })(), now: Date.now() }), s = st[0], setS = st[1];
  React.useEffect(function () { p27InitOffset(); p27Flush(); var f = setInterval(p27Flush, 30000); var on = function () { p27Flush(); }; window.addEventListener && window.addEventListener("online", on); return function () { clearInterval(f); window.removeEventListener && window.removeEventListener("online", on); }; }, []);
  React.useEffect(function () { var i = setInterval(function () { setS(function (x) { return Object.assign({}, x, { now: p27Now() }); }); }, 1000); return function () { clearInterval(i); }; }, []);
  React.useEffect(function () { if (!s.who && !s.msg) return; var t = setTimeout(function () { setS(function (x) { return Object.assign({}, x, { who: null, msg: "", badge: "", pin: "" }); }); }, 12000); return function () { clearTimeout(t); }; }, [s.who, s.msg]);
  function login() {
    if (s.now < s.lockUntil) { setS(Object.assign({}, s, { msg: "Trop d'essais. Réessaie dans " + Math.ceil((s.lockUntil - s.now) / 1000) + " s." })); return; }
    var found = null, bad = "Code ou badge incorrect.";
    var ids = Object.keys(codes || {});
    Promise.all(ids.map(function (id) { return Promise.all([p27Sha("b|" + id + "|" + s.badge.trim()), p27Sha("p|" + id + "|" + s.pin.trim())]).then(function (h) { return { id: id, b: h[0] === codes[id].badge, p: h[1] === codes[id].pin }; }); })).then(function (rs) {
      var m = rs.filter(function (r) { return r.b && r.p; })[0];
      if (m) found = team.filter(function (e) { return e.id === m.id && e.actif; })[0];
      if (!found) { var f = s.fails + 1; setS(Object.assign({}, s, { msg: bad, fails: f, lockUntil: f >= 5 ? Date.now() + 300000 : 0, pin: "" })); if (f >= 5) { try { localStorage.setItem("abr27_lock", String(Date.now() + 300000)); } catch (e) {} } return; }
      setS(Object.assign({}, s, { who: found, skipRecap: false, msg: "", fails: 0, pin: "", badge: "" }));
    }).catch(function () { setS(Object.assign({}, s, { msg: "Erreur technique : pointage impossible. Préviens Vanessa." })); });
  }
  function punch(t) {
    var ts = p27Now(), emp = s.who;
    p27WritePunch(emp.id, { t: t, ts: ts, src: "tablette" }, setPunches);
    var extra = "";
    if (t === "out") {
      var dl = p27Norm((punches || {})[emp.id + "_" + p27DateOf(ts)]).sort(function (a, b) { return a.ts - b.ts; });
      var di = dl.filter(function (p) { return p.t === "in"; })[0];
      if (di && !dl.some(function (p) { return p.t === "ps"; }) && (ts - di.ts) / 3600000 >= 6) extra = " — Attention : aucune pause pointée, 30 min seront retirées. Si tu n'as pas pu la prendre, préviens Vanessa aujourd'hui.";
    }
    setS(Object.assign({}, s, { who: null, badge: "", pin: "", msg: "✅ " + (emp.prenom || emp.nom) + " : " + P27_PUNCH_LABEL[t] + " à " + p27TimeOf(ts) + extra }));
  }
  var big = { fontSize: 22, padding: "14px 16px", borderRadius: 12, border: "2px solid #90A4AE", width: "100%", boxSizing: "border-box", marginBottom: 10 };
  if (s.who) {
    var k = s.who.id + "_" + p27DateOf(s.now), list = p27Norm((punches || {})[k]).sort(function (a, b) { return a.ts - b.ts; }), nx = p27Next(list);
    var inP = list.filter(function (p) { return p.t === "in"; })[0], hadPs = list.some(function (p) { return p.t === "ps"; });
    var remind = inP && !hadPs && nx.indexOf("ps") >= 0 && (s.now - inP.ts) / 3600000 >= P27_REMIND_H;
    var lastMon = annShiftDate(p27Mon(p27DateOf(s.now)), -7), rc = p27Recap(s.who, lastMon, punches), vk = p27ValidKey(s.who.id, lastMon), vrec = valids[vk];
    var needVal = rc.days.length > 0 && !rc.incomplete && !(vrec && vrec.sig === rc.sig);
    if (needVal && !s.skipRecap) {
      return <div style={{ maxWidth: 520, margin: "0 auto" }}>
        <div style={{ fontSize: 22, fontWeight: 800, textAlign: "center" }}>Bonjour {s.who.prenom || s.who.nom}</div>
        <div style={{ fontSize: 14, margin: "8px 0", textAlign: "center" }}>Tes heures de la semaine du {annLabel(lastMon)} :</div>
        <div style={{ background: "#fff", border: "1px solid #CFD8DC", borderRadius: 10, padding: 10, fontSize: 14 }}>
          {rc.days.map(function (d) { return <div key={d.ds} style={{ padding: "2px 0" }}>{annLabel(d.ds)} : {p27TimeOf(d.r.in)} → {p27TimeOf(d.r.out)}, pause retirée {d.r.deductMin} min, <b>{p27HM(d.r.workedMin)}</b></div>; })}
          <div style={{ marginTop: 6, fontWeight: 800 }}>Total : {p27HM(rc.totalMin)}</div>
        </div>
        <div style={{ fontSize: 12, color: "#616161", margin: "8px 0" }}>Si c'est exact, valide. Sinon, conteste : Vanessa corrigera avec toi avant la paie.</div>
        <button onClick={function () { p27WriteValid(vk, { at: p27Now(), sig: rc.sig, ok: true }, setValids); setS(Object.assign({}, s, { who: null, msg: "✅ Merci " + (s.who.prenom || s.who.nom) + ", ta semaine est validée." })); }} style={{ width: "100%", fontSize: 20, padding: 14, marginBottom: 8, borderRadius: 12, border: "none", background: "#2E7D32", color: "#fff", fontWeight: 800 }}>Je valide mes heures</button>
        <button onClick={function () { var note = window.prompt ? window.prompt("Qu'est-ce qui est faux ? (jour, heure)") : ""; if (!note) return; p27WriteValid(vk, { at: p27Now(), sig: rc.sig, ok: false, note: String(note).slice(0, 300) }, setValids); setS(Object.assign({}, s, { who: null, msg: "Contestation enregistrée. Vanessa va te répondre." })); }} style={{ width: "100%", fontSize: 18, padding: 12, marginBottom: 8, borderRadius: 12, border: "2px solid #E65100", background: "#fff", color: "#E65100", fontWeight: 800 }}>Je conteste</button>
        <button onClick={function () { setS(Object.assign({}, s, { skipRecap: true })); }} style={{ fontSize: 13, border: "none", background: "none", color: "#607D8B" }}>Plus tard (pointer d'abord)</button>
      </div>;
    }
    return <div style={{ maxWidth: 480, margin: "0 auto", textAlign: "center" }}>
      <div style={{ fontSize: 26, fontWeight: 800 }}>Bonjour {s.who.prenom || s.who.nom}</div>
      <div style={{ fontSize: 14, color: "#616161", marginBottom: 12 }}>{p27TimeOf(s.now)}{list.length ? " — dernier pointage : " + P27_PUNCH_LABEL[list[list.length - 1].t] + " à " + p27TimeOf(list[list.length - 1].ts) : ""}</div>
      {remind && <div style={{ background: "#FFF3E0", border: "2px solid #FB8C00", borderRadius: 10, padding: 10, marginBottom: 10, fontWeight: 700 }}>Pense à pointer ta pause (5 h de travail).</div>}
      {nx.length === 0 && <div style={{ fontSize: 16, padding: 12 }}>Ta journée est terminée. À demain !</div>}
      {nx.map(function (t) { return <button key={t} onClick={function () { punch(t); }} style={{ display: "block", width: "100%", fontSize: 22, padding: 18, marginBottom: 10, borderRadius: 12, border: "none", background: t === "out" ? "#C62828" : "#2E7D32", color: "#fff", fontWeight: 800 }}>{P27_PUNCH_LABEL[t]}</button>; })}
      <button onClick={function () { setS(Object.assign({}, s, { who: null })); }} style={{ fontSize: 14, padding: 8, border: "none", background: "none", color: "#607D8B" }}>Annuler</button>
    </div>;
  }
  return <div style={{ maxWidth: 420, margin: "0 auto", textAlign: "center" }}>
    <div style={{ fontSize: 40, fontWeight: 800 }}>{p27TimeOf(s.now)}</div>
    <div style={{ fontSize: 13, color: "#78909C", marginBottom: 14 }}>{annLabel(p27DateOf(s.now))}</div>
    {s.msg && <div style={{ fontSize: 17, fontWeight: 700, margin: "0 0 12px", color: s.msg.indexOf("✅") === 0 ? "#2E7D32" : "#B71C1C" }}>{s.msg}</div>}
    <input autoFocus value={s.badge} onChange={function (e) { setS(Object.assign({}, s, { badge: e.target.value })); }} placeholder="Badge (scanner ou saisir)" style={big} autoComplete="off" />
    <input value={s.pin} onChange={function (e) { setS(Object.assign({}, s, { pin: e.target.value.replace(/\D/g, "").slice(0, 4) })); }} placeholder="Code à 4 chiffres" type="password" inputMode="numeric" style={big} autoComplete="off" onKeyDown={function (e) { if (e.key === "Enter") login(); }} />
    <button onClick={login} disabled={!s.badge || s.pin.length !== 4} style={{ width: "100%", fontSize: 20, padding: 14, borderRadius: 12, border: "none", background: s.badge && s.pin.length === 4 ? "#1565C0" : "#B0BEC5", color: "#fff", fontWeight: 800 }}>Valider</button>
  </div>;
}

function Pointage27Tab(props) {
  var team = props.team || [];
  var pst = useStorage(P27_PUNCH_KEY, {}), punches = pst[0], setPunches = pst[1];
  p27SetPlan(useStorage("abr26_shifts_v4", {})[0]);
  var cst = useStorage(P27_CODES_KEY, {}), codes = cst[0], setCodes = cst[1];
  var dst = useStorage(P27_DEV_KEY, {}), devs = dst[0], setDevs = dst[1];
  var vst = useStorage(P27_VAL_KEY, {}), valids = vst[0] || {}, setValids = vst[1];
  React.useEffect(function () { p27InitOffset(); p27Flush(); }, []);
  var ms = React.useState({ mode: "gestion", ym: fmtLocal(new Date()).slice(0, 7), shown: {}, tabletOk: false, msg: "" }), m = ms[0], setM = ms[1];
  var cur = team.filter(function (e) { return e && e.actif && !e.hist26; });
  React.useEffect(function () {
    var tok = null; try { tok = localStorage.getItem("abr27_tablet_token"); } catch (e) {}
    if (!tok) { setM(function (x) { return Object.assign({}, x, { tabletOk: false }); }); return; }
    p27Sha("dev|" + tok).then(function (h) { setM(function (x) { return Object.assign({}, x, { tabletOk: !!(devs && devs[h]) }); }); }).catch(function () {});
  }, [devs]);
  function registerTablet() {
    var tok = p27RandCode(24);
    p27Sha("dev|" + tok).then(function (h) {
      try { localStorage.setItem("abr27_tablet_token", tok); } catch (e) {}
      var n = Object.assign({}, devs || {}); n[h] = { name: "Tablette billetterie", at: Date.now() }; setDevs(n);
      setM(function (x) { return Object.assign({}, x, { msg: "Cet appareil est maintenant la tablette de pointage." }); });
    });
  }
  function unregister() { try { localStorage.removeItem("abr27_tablet_token"); } catch (e) {} setM(function (x) { return Object.assign({}, x, { tabletOk: false, mode: "gestion" }); }); }
  function genCodes(e) {
    var pin = p27RandCode(4), badge = "BDG" + p27RandCode(6);
    Promise.all([p27Sha("p|" + e.id + "|" + pin), p27Sha("b|" + e.id + "|" + badge)]).then(function (h) {
      var n = Object.assign({}, codes || {}); n[e.id] = { pin: h[0], badge: h[1], at: Date.now() }; setCodes(n);
      setM(function (x) { var sh = Object.assign({}, x.shown); sh[e.id] = { pin: pin, badge: badge }; return Object.assign({}, x, { shown: sh }); });
    });
  }
  function fix(e, ds, t, hhmm) {
    var ts = new Date(ds + "T" + hhmm + ":00").getTime(); if (isNaN(ts)) return;
    p27WritePunch(e.id, { t: t, ts: ts, src: "gestion", note: "correction manuelle" }, setPunches);
  }
  var fs = React.useState({ emp: "", ds: fmtLocal(new Date()), t: "in", hh: "09:00", msg: "" }), f = fs[0], setF = fs[1];
  function addFix() {
    var e = cur.filter(function (x) { return x.id === f.emp; })[0];
    if (!e) { setF(Object.assign({}, f, { msg: "Choisis un salarié." })); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.ds) || !/^\d{2}:\d{2}$/.test(f.hh)) { setF(Object.assign({}, f, { msg: "Date ou heure invalide." })); return; }
    fix(e, f.ds, f.t, f.hh);
    setF(Object.assign({}, f, { msg: "Pointage ajouté (correction manuelle tracée)." }));
  }
  var ym = m.ym, days = p27DaysIn(ym), rows = [];
  cur.forEach(function (e) {
    var tot = 0;
    for (var d = 1; d <= days; d++) {
      var ds = ym + "-" + p27Pad(d), list = (punches || {})[e.id + "_" + ds];
      if (!list) continue;
      var r = p27PunchDay(list, p27Opts(e, ds)); tot += r.workedMin;
      rows.push({ e: e, ds: ds, r: r, list: list });
    }
  });
  if (m.mode === "tablette" && m.tabletOk) return <div style={{ padding: 16 }}><Pointage27Kiosk team={cur} punches={punches} setPunches={setPunches} codes={codes} valids={valids} setValids={setValids} /><div style={{ textAlign: "center", marginTop: 20 }}><button onClick={function () { setM(Object.assign({}, m, { mode: "gestion" })); }} style={{ fontSize: 11, color: "#90A4AE", border: "none", background: "none" }}>Quitter le mode tablette</button></div></div>;
  var card = { background: "#fff", border: "1px solid #CFD8DC", borderRadius: 14, padding: 16, marginBottom: 14 };
  return <div>
    <div style={card}>
      <div style={{ fontSize: 15, fontWeight: 800 }}>⏱️ Pointage des heures (beta, faux salariés)</div>
      <div style={{ fontSize: 12, color: "#616161", margin: "6px 0 10px" }}>On pointe la prise de poste (pas l'arrivée), le début et la fin de pause, et la fin de poste. La pause standard est de 30 min non payées ; au-delà de {P27_PAUSE + P27_TOL} min elle est retirée en totalité. Sans pause pointée après 6 h, 30 min sont retirées d'office.</div>
      <div style={{ fontSize: 12, marginBottom: 8 }}>{m.tabletOk ? "✅ Cet appareil est la tablette de pointage." : "Cet appareil n'est pas enregistré comme tablette de pointage : le pointage y est refusé."}</div>
      <button onClick={registerTablet} style={{ marginRight: 8, padding: "6px 10px" }}>Enregistrer cet appareil comme tablette</button>
      {m.tabletOk && <button onClick={function () { setM(Object.assign({}, m, { mode: "tablette" })); }} style={{ marginRight: 8, padding: "6px 10px" }}>Ouvrir le mode tablette</button>}
      {m.tabletOk && <button onClick={unregister} style={{ padding: "6px 10px" }}>Désenregistrer</button>}
      {m.msg && <div style={{ fontSize: 12, color: "#2E7D32", marginTop: 6 }}>{m.msg}</div>}
    </div>
    <div style={card}>
      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>Validation des heures de la semaine passée</div>
      {cur.map(function (e) {
        var lm = annShiftDate(p27Mon(fmtLocal(new Date())), -7), rc = p27Recap(e, lm, punches), v = valids[p27ValidKey(e.id, lm)];
        if (!rc.days.length) return null;
        var st = rc.incomplete ? "⚠ pointage incomplet à corriger" : !v || v.sig !== rc.sig ? "⏳ en attente de validation du salarié" : v.ok ? "✅ validé" : "🔴 contesté : " + (v.note || "");
        return <div key={e.id} style={{ fontSize: 12, padding: "3px 0" }}>{e.prenom || e.nom} · {p27HM(rc.totalMin)} · {st}</div>;
      })}
      <div style={{ fontSize: 11, color: "#78909C", marginTop: 4 }}>Pointages en attente d'envoi (hors ligne) : {p27QueueGet().length} · Décalage horloge tablette / serveur : {Math.round(p27ServerOffset() / 1000)} s (l'heure du serveur est utilisée)</div>
    </div>
    <div style={card}>
      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>Codes personnels et badges</div>
      {cur.map(function (e) { var sh = m.shown[e.id]; return <div key={e.id} style={{ fontSize: 12, padding: "3px 0" }}>{e.prenom || e.nom} : {codes && codes[e.id] ? "code créé" : "pas de code"} <button onClick={function () { genCodes(e); }} style={{ marginLeft: 6 }}>{codes && codes[e.id] ? "Renouveler" : "Créer"}</button>{sh && <b style={{ marginLeft: 8 }}>Badge {sh.badge} · Code {sh.pin} (à noter maintenant, non récupérable)</b>}</div>; })}
    </div>
    <div style={card}>
      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>Récapitulatif <input type="month" value={m.ym} onChange={function (ev) { setM(Object.assign({}, m, { ym: ev.target.value })); }} /></div>
      <div style={{ fontSize: 12, margin: "6px 0", padding: 8, background: "#F5F5F5", borderRadius: 8 }}>
        <b>Ajouter un pointage oublié</b> :{" "}
        <select value={f.emp} onChange={function (ev) { setF(Object.assign({}, f, { emp: ev.target.value })); }}><option value="">Salarié…</option>{cur.map(function (e) { return <option key={e.id} value={e.id}>{e.prenom || e.nom}</option>; })}</select>{" "}
        <input type="date" value={f.ds} onChange={function (ev) { setF(Object.assign({}, f, { ds: ev.target.value })); }} />{" "}
        <select value={f.t} onChange={function (ev) { setF(Object.assign({}, f, { t: ev.target.value })); }}>{Object.keys(P27_PUNCH_LABEL).map(function (t) { return <option key={t} value={t}>{P27_PUNCH_LABEL[t]}</option>; })}</select>{" "}
        <input type="time" value={f.hh} onChange={function (ev) { setF(Object.assign({}, f, { hh: ev.target.value })); }} />{" "}
        <button onClick={addFix}>Ajouter</button> <span style={{ color: "#2E7D32" }}>{f.msg}</span>
      </div>
      {rows.length === 0 && <div style={{ fontSize: 12, color: "#78909C" }}>Aucun pointage ce mois-ci.</div>}
      {rows.map(function (x, i) { return <div key={i} style={{ fontSize: 12, padding: "3px 0", borderBottom: "1px solid #ECEFF1" }}>{x.ds} · {x.e.prenom || x.e.nom} · {x.r.in ? p27TimeOf(x.r.in) : "?"} → {x.r.out ? p27TimeOf(x.r.out) : "?"} · pause {x.r.pauseMin} min · <b>{(x.r.workedMin / 60).toFixed(2)} h</b>{x.r.anomalies.map(function (a, j) { return <div key={j} style={{ color: "#B71C1C" }}>⚠ {a}</div>; })}
        <div style={{ color: "#78909C" }}>{p27Norm(x.list).sort(function (a, b) { return a.ts - b.ts; }).map(function (p, j) { return <span key={j} style={{ marginRight: 8 }}>{P27_PUNCH_LABEL[p.t]} {p27TimeOf(p.ts)}{p.src === "gestion" ? " (corrigé)" : ""} <button title="Supprimer ce pointage" onClick={function () { p27DeletePunch(x.e.id, x.ds, p.ts, setPunches); }} style={{ border: "none", background: "none", cursor: "pointer", color: "#B71C1C" }}>✕</button></span>; })}</div></div>; })}
    </div>
  </div>;
}
window.p27PunchDay = p27PunchDay;

// ═══ Connexion sécurisée (lien envoyé par e-mail, sans mot de passe) ═══
var P27_ALLOWED = ["contact@abracadaparc.fr", "contact+tablette@abracadaparc.fr"];
function p27Allowed(email) { return P27_ALLOWED.indexOf(String(email || "").trim().toLowerCase()) >= 0; }
function Secure27Gate(props) {
  var us = React.useState(undefined), user = us[0], setUser = us[1];
  var es = React.useState(""), email = es[0], setEmail = es[1];
  var ms = React.useState(""), msg = ms[0], setMsg = ms[1];
  var ss = React.useState(false), sent = ss[0], setSent = ss[1];
  var auth = null; try { auth = window.abr_getFbAuth ? window.abr_getFbAuth() : null; } catch (e) {}
  React.useEffect(function () {
    if (!auth) { setUser(null); return; }
    var unsub = auth.onAuthStateChanged(function (u) { setUser(u || null); });
    try {
      var href = window.location.href;
      if (auth.isSignInWithEmailLink(href)) {
        var em = ""; try { em = localStorage.getItem("abrinviteemail") || ""; } catch (e) {}
        if (!em) { setMsg("Ouvre le lien depuis l'appareil où tu l'as demandé, ou redemande un lien ici."); }
        else auth.signInWithEmailLink(em.trim().toLowerCase(), href).then(function () {
          try { localStorage.removeItem("abrinviteemail"); window.history.replaceState({}, document.title, window.location.pathname); } catch (e) {}
        }).catch(function () { setMsg("Lien expiré ou déjà utilisé. Redemande un lien."); });
      }
    } catch (e) {}
    return unsub;
  }, []);
  function send() {
    var em = email.trim().toLowerCase();
    if (!p27Allowed(em)) { setMsg("Cette adresse n'est pas autorisée."); return; }
    auth.sendSignInLinkToEmail(em, { url: window.location.origin + window.location.pathname, handleCodeInApp: true }).then(function () {
      try { localStorage.setItem("abrinviteemail", em); } catch (e) {}
      setSent(true); setMsg("");
    }).catch(function (e) { setMsg("Envoi impossible : " + (e && e.code ? e.code : "erreur")); });
  }
  var box = { maxWidth: 380, margin: "12vh auto", background: "#fff", border: "1px solid #CFD8DC", borderRadius: 14, padding: 22, fontFamily: "system-ui, sans-serif" };
  if (user === undefined) return <div style={box}>Chargement…</div>;
  if (user && p27Allowed(user.email)) return props.children;
  return (
    <div style={box}>
      <div style={{ fontSize: 18, fontWeight: 800, color: "#37474F" }}>🔒 Connexion sécurisée</div>
      {user && !p27Allowed(user.email) && <div style={{ color: "#B71C1C", fontSize: 13, margin: "10px 0" }}>Le compte {user.email} n'est pas autorisé. <button onClick={function () { auth.signOut(); }}>Se déconnecter</button></div>}
      {!sent && <div>
        <div style={{ fontSize: 13, color: "#616161", margin: "8px 0" }}>Entre ton adresse : tu recevras un lien de connexion par e-mail. Pas de mot de passe.</div>
        <input type="email" value={email} onChange={function (ev) { setEmail(ev.target.value); }} placeholder="adresse e-mail" style={{ width: "100%", boxSizing: "border-box", padding: 9, border: "1px solid #CFD8DC", borderRadius: 8 }} />
        <button onClick={send} disabled={!auth} style={{ marginTop: 10, width: "100%", padding: 10, background: "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>Recevoir le lien</button>
      </div>}
      {sent && <div style={{ fontSize: 14, margin: "10px 0" }}>Lien envoyé. Ouvre le message sur cet appareil et clique sur le lien.</div>}
      {msg && <div style={{ color: "#B71C1C", fontSize: 13, marginTop: 8 }}>{msg}</div>}
    </div>
  );
}
window.Secure27Gate = Secure27Gate;


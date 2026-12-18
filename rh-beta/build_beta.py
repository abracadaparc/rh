#!/usr/bin/env python3
"""Génère rh-beta/index.html à partir de ../index.html (production) + src/Planning27.jsx.

La production n'est JAMAIS modifiée. Relancer ce script après toute évolution de index.html
pour re-synchroniser la beta :   python3 rh-beta/build_beta.py
Chaque remplacement est vérifié : le script s'arrête si un motif attendu est introuvable.
"""
import os, re, sys, json

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "index.html")
OUT = os.path.join(HERE, "index.html")
COMP = os.path.join(HERE, "src", "Planning27.jsx")

html = open(SRC, encoding="utf-8").read()
comp = open(COMP, encoding="utf-8").read()


def must_replace(text, old, new, count=None, label=""):
    n = text.count(old)
    if n == 0 or (count is not None and n != count):
        sys.exit("ERREUR build: motif attendu %s fois, trouvé %d : %s %s" % (count, n, label, old[:70]))
    return text.replace(old, new)


# 1. Isolation Firebase : tout passe sous abracadaparc/beta27/ (la prod n'est pas touchée)
SHIM = """<script>
/* ===== BETA 2027+ : ISOLATION =====
   - Firebase : chemin racine séparé (abracadaparc/beta27/) → aucune lecture/écriture des données de production.
   - Stockage navigateur : toutes les clés sont préfixées "b27_" → pas de mélange avec la prod (même domaine). */
window.ABR_ROOT = "abracadaparc/beta27/";
(function(){
  var P = "b27_";
  ["localStorage","sessionStorage"].forEach(function(n){
    try {
      var st = window[n], g = st.getItem.bind(st), s = st.setItem.bind(st), r = st.removeItem.bind(st);
      Storage.prototype.getItem = (function(orig){ return function(k){ return orig.call(this, P + k); }; })(Storage.prototype.getItem);
      Storage.prototype.setItem = (function(orig){ return function(k, v){ return orig.call(this, P + k, v); }; })(Storage.prototype.setItem);
      Storage.prototype.removeItem = (function(orig){ return function(k){ return orig.call(this, P + k); }; })(Storage.prototype.removeItem);
    } catch (e) {}
  });
})();
</script>
"""
# le shim s'applique une seule fois sur Storage.prototype (les deux boucles ci-dessus l'enveloppent deux fois :
# on le corrige en n'exécutant qu'un tour)
SHIM = SHIM.replace('["localStorage","sessionStorage"].forEach', '["localStorage"].forEach')
n_dq = html.count('"abracadaparc/')
n_sq = html.count("'abracadaparc/")
html = html.replace('"abracadaparc/', 'ABR_ROOT+"')
html = html.replace("'abracadaparc/", "ABR_ROOT+'")
assert "<head>" in html
html = html.replace("<head>", "<head>\n" + SHIM, 1)
print("chemins Firebase redirigés :", n_dq + n_sq)
if (n_dq + n_sq) < 10:
    sys.exit("ERREUR build: trop peu de chemins Firebase trouvés")

# 2. Équipe de départ de la beta : uniquement Sally (aucune donnée personnelle de la prod)
m = re.search(r"const TEAM_INIT = \[.*?\n\];", html, re.S)
if not m:
    sys.exit("ERREUR build: TEAM_INIT introuvable")
TEAM_BETA = """const TEAM_INIT = [
  {
    id:"sally", nom:"", prenom:"Sally", color:"#9E9E9E",
    type:"saisonnier", contrat:"CDD (à définir)",
    debut:"2027-02-01", fin:"2027-08-31", heures_mois:130, taux:12.31,
    disponibilite:"Pas disponible en janvier (contrat de 30 h en centre de loisirs + un contrat le dimanche). Jamais disponible le dimanche. Reprend ses études (import-export) après l'été.",
    ecole_periodes:[], poste:"Prospection, communication, accueil", actif:true,
    email:"", tel:"", note:"Données de test bêta — contrat à définir avec Endrix (hypothèse : CDD à date de fin fixe fin août).",
    avenants:[
      { id:"av-sally-2", type:"CDD heures fixes", signe:"", debut:"2027-02-01", fin:"2027-03-30", hs:24, modulable:false, note:"Février-mars : prospection, 3 jours de 8 h" },
      { id:"av-sally-3", type:"CDD heures fixes", signe:"", debut:"2027-03-31", fin:"2027-08-31", hs:30, modulable:false, note:"Saison : 30 h (4 jours de 7,5 h, du mercredi au samedi, jamais le dimanche). Modulation à demander à Endrix." }
    ]
  }
];"""
html = html[:m.start()] + TEAM_BETA + html[m.end():]

# 2b. Projet Firebase de TEST séparé (jamais la prod)
OLD_CFG = {
 'apiKey:"AIzaSyCPE1KzlK-bnjlFIKh68TlOtmqK7PKwkvg"':'apiKey:"AIzaSyD15U0mPYc9psqZupe2yQjvnol14gJwCmg"',
 'authDomain:"abracadaparc-rh-5dd09.firebaseapp.com"':'authDomain:"abracadaparc-rh-test.firebaseapp.com"',
 'databaseURL:"https://abracadaparc-rh-5dd09-default-rtdb.europe-west1.firebasedatabase.app"':'databaseURL:"https://abracadaparc-rh-test-default-rtdb.europe-west1.firebasedatabase.app"',
 'projectId:"abracadaparc-rh-5dd09"':'projectId:"abracadaparc-rh-test"',
 'storageBucket:"abracadaparc-rh-5dd09.firebasestorage.app"':'storageBucket:"abracadaparc-rh-test.firebasestorage.app"',
 'messagingSenderId:"468321623779"':'messagingSenderId:"318894348867"',
 'appId:"1:468321623779:web:1dc21a8c981572d880efd6"':'appId:"1:318894348867:web:6ba8c500874d7602a052f6"',
}
for _o,_n in OLD_CFG.items():
    html = must_replace(html, _o, _n, 2)

# 2c. Corrections de l'outil (appliquées aussi à la version finale)
html = must_replace(html, "const YEAR = 2026;", "const YEAR = Math.max(2026, new Date().getFullYear());", 2)
html = must_replace(html, 'db.ref(ABR_ROOT+"" + path).set(obj);',
  'db.ref(ABR_ROOT+"" + path).set(obj, function(err){ if (err) window.abrFbError(path, err); });', 1)
html = must_replace(html, "    console.error('fbSave error:', e);",
  "    console.error('fbSave error:', e); if (window.abrFbError) window.abrFbError(path, e);", 1)
ERR_BANNER = """<script>
window.abrFbError = function(path, err){
  try {
    var b = document.getElementById('abr-fb-error');
    if (!b) { b = document.createElement('div'); b.id = 'abr-fb-error';
      b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#C62828;color:#fff;padding:10px 14px;border-radius:10px;font:13px sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.3)';
      b.onclick = function(){ b.remove(); }; document.body.appendChild(b); }
    b.textContent = "⚠️ Sauvegarde NON enregistrée (" + path + ") : " + (err && err.message ? err.message : err) + " — vos modifications risquent d'être perdues. Rechargez la page ou prévenez Vanessa. (cliquer pour fermer)";
  } catch(e) {}
};
</script>"""
html = html.replace("<head>", "<head>" + ERR_BANNER, 1)

# 3. Libellés et dates 2027
html = must_replace(html, "AbracadaParc · Saison 2026", "AbracadaParc · BÊTA 2027+ (données de test)", 1)
html = must_replace(html, 'new Date("2026-04-01T08:00")', 'new Date("2027-03-31T08:00")', 1)
html = must_replace(html, "Équipe Saison 2026", "Équipe (bêta 2027+)", 1)
html = must_replace(html, 'debut:"2026-04-01", fin:"2026-11-02", heures_mois:104', 'debut:"2027-03-31", fin:"2027-11-07", heures_mois:104', 1)
html = must_replace(html, 'background:"linear-gradient(135deg,#1B5E20 0%,#2E7D32 60%,#388E3C 100%)",padding:"13px 20px 11px"',
                    'background:"linear-gradient(135deg,#E65100 0%,#EF6C00 60%,#F57C00 100%)",padding:"13px 20px 11px"', 1, "bandeau orange beta")

html = must_replace(html, 'Saison 2026 · Goussainville (95)', 'BÊTA 2027+ (données de test) · Goussainville (95)', 1, "accueil")

# 4. Accès : un contrat terminé n'apparaît plus dans la liste de connexion salarié
html = must_replace(html, "{team.filter(e=>e.actif).map(e=>(\n              <button key={e.id} onClick={()=>{setSelEmp(e)",
                    "{team.filter(e=>e.actif&&(!e.fin||e.fin>=new Date().toISOString().slice(0,10))).map(e=>(\n              <button key={e.id} onClick={()=>{setSelEmp(e)", 1, "liste connexion")

# 5. Nouvel onglet Planning 2027+ (premier onglet, ouvert par défaut)
html = must_replace(html, 'const [dayLevels, setDayLevels, dReady] = useStorage("abr26_levels_v1", {});',
                    'const [dayLevels, setDayLevels, dReady] = useStorage("abr26_levels_v1", {});\n  const [plan27, setPlan27] = useStorage("abr27_plan_v1", {});\n  const [freq27, setFreq27] = useStorage("abr27_freq_v1", {});\n  const [draft27, setDraft27] = useStorage("abr27_draft_v2", {});', 1)
# planning équipe (existant) : démarre sur Sally avec ses horaires de test, saison 2027
SEED = json.load(open(os.path.join(HERE,"src","seed_sally.json"),encoding="utf-8"))["days"]
SHIFTS = {}
for _ds, _it in SEED.items():
    _x = _it[0]
    SHIFTS["sally_"+_ds] = {"type":"travail","deb":_x["deb"],"fin":_x["fin"],"h":_x["h"],"note":_x["p"]}
html = must_replace(html, 'useStorage("abr26_shifts_v4", {});', 'useStorage("abr26_shifts_v4", ' + json.dumps(SHIFTS, separators=(",",":")) + ');', 1)
html = must_replace(html, 'const SEASON_START = "2026-04-01";', 'const SEASON_START = "2027-03-31";', 1)
html = must_replace(html, 'const SEASON_END   = "2026-11-02";', 'const SEASON_END   = "2027-11-07";', 1)
html = must_replace(html, 'const PUBLIC_HOLIDAYS_100 = ["2026-05-01"];', 'const PUBLIC_HOLIDAYS_100 = ["2027-05-01"];', 1)
html = must_replace(html, '  { start:"2026-04-18", end:"2026-05-04", label:"Vacances Printemps" },\n  { start:"2026-07-04", end:"2026-08-31", label:"Grandes Vacances" },\n  { start:"2026-10-17", end:"2026-11-02", label:"Vacances Toussaint" },'.replace("\\n","\n"),
  '  { start:"2027-04-03", end:"2027-04-19", label:"Vacances Printemps" },\n  { start:"2027-07-03", end:"2027-09-01", label:"Grandes Vacances" },\n  { start:"2027-10-23", end:"2027-11-08", label:"Vacances Toussaint" },'.replace("\\n","\n"), 1, "vacances 2027 zone C")
# heures attendues par semaine : celles du contrat/avenant en vigueur (sinon heures_mois / 4,33)
html = must_replace(html, 'const theo=emp.heures_mois/4.33,delta=h-theo;', 'const _ct=p27Contract(emp,fmtLocal(weeks[wi].mon)),theo=(_ct&&Number(_ct.hs)>0)?Number(_ct.hs):emp.heures_mois/4.33,delta=h-theo;', 1)

html = must_replace(html, '    {id:"equipe_planning",icon:"📅",label:"Planning équipe"},\n',
                    '    {id:"equipe_planning",icon:"📅",label:"Planning équipe"},\n    {id:"plan27",icon:"🗓️",label:"Années 2027+"},\n    {id:"pointage27",icon:"⏱️",label:"Pointage"},\n', 1)
html = must_replace(html, "      return next;\n    });\n  }, [setShiftsRaw]);\n  const undoShift", "      return next;\n    });\n  }, [setShiftsRaw]);\n  React.useEffect(() => { if (!tReady || !sReady) return; if ((team || []).some(e => e && e.hist26 && e.hv === 2)) return; if (window.abrImport2026) window.abrImport2026(setTeam, setShifts); }, [tReady, sReady, (team || []).length]);\n  const undoShift", 1)
html = must_replace(html, 'const activeTeam=team.filter(e=>e.actif);\n  const displayTeam=filterEmp==="equipe"?activeTeam', 'const activeTeam=team.filter(e=>e.actif&&(!e.hist26||(e.debut<=fmtLocal(week[6])&&e.fin>=fmtLocal(week[0]))));\n  const displayTeam=filterEmp==="equipe"?activeTeam', 1)
html = must_replace(html, 'useStorage("abr26_notes_v1", ALERTES_INIT)', 'useStorage("abr27_notes_v1", ALERTES_INIT27)', 1)
html = must_replace(html, '{tab==="notes"        &&<NotesAlertes alertes={alertes} setAlertes={setAlertes}/>}', '{tab==="notes"        &&<AssistanteRH team={team} shifts={shifts} alertes={alertes} setAlertes={setAlertes} freq={freq27}/>}', 1)
html = must_replace(html, 'SMIC 12,02€/h', 'SMIC 12,51€/h', 1)
html = must_replace(html, '  const start = emp.debut > season.start ? emp.debut : season.start;\n  const end   = emp.fin   < season.end   ? emp.fin   : season.end;', '  const start = emp.debut || season.start; // CP : on compte depuis l\'entrée réelle, pas depuis le début de saison\n  const end   = emp.fin || season.end;', 1)
html = must_replace(html, 'const lastCompletedMonth = `${today.getFullYear()}-${String(today.getMonth()).padStart(2,"0")}`;', 'const _pm = new Date(today.getFullYear(), today.getMonth() - 1, 1); const lastCompletedMonth = (emp.fin && emp.fin < `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-01`) ? emp.fin.slice(0,7) : `${_pm.getFullYear()}-${String(_pm.getMonth()+1).padStart(2,"0")}`;', 1)
html = must_replace(html, '  const acquis = Math.round(months.size * 2.5 * 10) / 10;', '  const acquis = Math.round((months.size * 2.5 + Number(emp.cp_acquis_initial || 0)) * 10) / 10;', 1)
html = must_replace(html, '    {id:"validation",    icon:"✅",label:"Validation paie"},\n', '', 1)
html = html.replace("abracadaparc-rh.netlify.app", "abracadaparc.github.io/rh/")
html = html.replace("Re-déployer sur Netlify (drag & drop du nouveau fichier — 30 secondes)", "Publier la nouvelle version sur GitHub Pages (dépôt abracadaparc/rh)")
html = html.replace("Hébergement — Alternatives à Netlify", "Hébergement — GitHub Pages (actuel) et alternatives")
html = must_replace(html, 'const CA_TARGET       = 300000;', 'const CA_TARGET       = 290000;   // objectif 2027 (encaissements TTC) : seuil ~257 k€ + ~33 k€ de marge\nconst CA_2026         = 262000;   // 2026 : 257 336 € encaissés au 30/11 + ~5 k€ estimés en décembre (banque, TTC)', 1)
html = must_replace(html, 'const ca2026Growth = Math.round((CA_TARGET/CA_2025 - 1)*100);', 'const ca2026Growth = Math.round((CA_TARGET/CA_2026 - 1)*100);', 1)
html = must_replace(html, 'ton CA cible de 300k€ est en-dessous de', 'ton CA cible de {Math.round(CA_TARGET/1000)}k€ est en-dessous de', 1)
html = must_replace(html, '<Kpi label="CA cible (ambition)"       val="300 000 €" sub={`+${ca2026Growth}% vs 2025`}', '<Kpi label="CA cible 2027"       val={`${CA_TARGET.toLocaleString("fr")} €`} sub={`+${ca2026Growth}% vs 2026 (caisse)`}', 1)
html = must_replace(html, '{caBar(CA_2025, "#1565C0", "2025 — Réel", false)}', '{caBar(CA_2025, "#1565C0", "2025 — saisi (caisse : 149 k€, à vérifier)", false)}\n          {caBar(CA_2026, "#0277BD", "2026 — Réel (caisse TTC)", false)}', 1)
html = must_replace(html, '"2026 — Cible ambition"', '"2027 — Objectif"', 1)
html = must_replace(html, '"2026 — Seuil rentabilité réel"', '"2027 — Seuil rentabilité"', 1)
html = must_replace(html, 'Répartition recommandée 2026 :', 'Répartition recommandée 2027 :', 1)
html = must_replace(html, 'const T1_WINTER    = 1207;', 'const T1_WINTER    = 1207;', 1)
html = must_replace(html, 'const CA_2024         = 114000;', 'const CA_2024         = 139600;   // encaissements clients 2024 (banque, TTC, ouverture mi-juin)', 1)
html = must_replace(html, 'const CA_2025         = 192000;', 'const CA_2025         = 214700;   // encaissements clients 2025 (banque, TTC) ; ~188 k€ HT selon l\'expert-comptable', 1)
html = must_replace(html, 'const CHARGES_OPEN    = 43000;', 'const CHARGES_OPEN    = 26500;', 1)
html = must_replace(html, '<strong>Charges saison (7 mois) :</strong> 43 000 € × 7 = <strong>301 000 €</strong>', '<strong>Charges saison (7 mois) :</strong> {CHARGES_OPEN.toLocaleString("fr")} € × 7 = <strong>{TOTAL_OPEN.toLocaleString("fr")} €</strong> (moyenne réelle avril-octobre 2026 relevée sur la banque : ~25,6 k€)', 1)
html = must_replace(html, '"2025 — saisi (caisse : 149 k€, à vérifier)"', '"2025 — Encaissé (banque, TTC)"', 1)
html = must_replace(html, '"2026 — Réel (caisse TTC)"', '"2026 — Encaissé (banque, TTC)"', 1)
html = must_replace(html, '"2024 — Réel"', '"2024 — Encaissé (banque, TTC)"', 1)
html = must_replace(html, 'sub={`+${ca2026Growth}% vs 2026 (caisse)`}', 'sub={`+${ca2026Growth}% vs 2026`}', 1)
html = must_replace(html, '        {tab==="equipe_planning"&&<PlanningEquipeTab team={team} shifts={shifts} setShifts={setShifts} calEvents={calEvents} setCalEvents={setCalEvents}/>}\n        {tab==="mois_admin"',
                    '        {tab==="pointage27"&&<Pointage27Tab team={team}/>}\n        {tab==="plan27"&&<AnneesTab team={team} shifts={shifts} setShifts={setShifts} freq={freq27} setFreq={setFreq27} draft={draft27} setDraft={setDraft27}/>}\n        {tab==="equipe_planning"&&<PlanningEquipeTab team={team} shifts={shifts} setShifts={setShifts} calEvents={calEvents} setCalEvents={setCalEvents}/>}\n        {tab==="mois_admin"', 1)
html = must_replace(html, "function App() {", comp + "\n\nfunction App() {", 1)


# 7. Envoi du planning par mail (un mail par salarié) + dossier paie simplifié + fériés 2027
html = must_replace(html, '<button onClick={()=>notifierEquipe(team,shifts,safeMon)} style={{...S.btn,background:"#FFF8E1",color:"#E65100",border:"1px solid #FFD54F",fontSize:11}} className="no-print">✉️ Notifier l\'équipe</button>',
                    '<button onClick={()=>window.abrOpenNotify(team,shifts,safeMon)} style={{...S.btn,background:"#FFB300",color:"#fff",border:"none",fontSize:12,fontWeight:700}} className="no-print">✉️ Envoyer la mise à jour à l\'équipe</button>', 1)
_a = html.index("      {/* Export paie mensuelle */}")
_b = html.index("      {/* Export planning mensuel */}")
html = html[:_a] + "      <PaieSimple team={team} shifts={shifts}/>\n\n" + html[_b:]
html = must_replace(html, 'var FERIES_2026 = [', 'var FERIES_2026 = ["2027-01-01","2027-03-29","2027-05-01","2027-05-06","2027-05-08","2027-05-17","2027-07-14","2027-08-15","2027-11-01","2027-11-11","2027-12-25",', 1)
html = must_replace(html, 'var FERIES_MAJORES = ["2026-05-01"];', 'var FERIES_MAJORES = ["2026-05-01","2027-05-01"];', 1)

# 6. Titre de l'onglet navigateur
html = re.sub(r"<title>.*?</title>", "<title>BÊTA 2027+ — AbracadaParc RH</title>", html, count=1, flags=re.S)

open(OUT, "w", encoding="utf-8").write(html)
print("OK ->", OUT, len(html), "octets")

# 7. Page de démonstration (sans connexion, sans Firebase, données fictives en mémoire)
DEMO = """<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DÉMO — Planning 2027+ (données fictives)</title>
<script src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"></script>
<script src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script src="https://unpkg.com/@babel/standalone@7.26.4/babel.min.js"></script>
</head><body style="margin:0;background:#F4F8F4;font-family:system-ui,-apple-system,'Segoe UI',sans-serif">
<div id="root"></div>
<script type="text/babel">
const { useState } = React;
const S = {
  card: { background:"#fff", borderRadius:12, border:"1px solid #E8F5E9", padding:"16px 20px" },
  btn:  { padding:"8px 16px", borderRadius:8, border:"none", cursor:"pointer", fontSize:13, fontWeight:600, fontFamily:"inherit" },
  btnG: { background:"#2E7D32", color:"#fff" },
  btnS: { background:"#F1F8E9", color:"#2E7D32", border:"1px solid #C8E6C9" },
  btnD: { background:"#FFEBEE", color:"#C62828" },
  inp:  { width:"100%", padding:"8px 12px", borderRadius:8, border:"1.5px solid #C8E6C9", fontSize:13, outline:"none", boxSizing:"border-box", fontFamily:"inherit" },
  lbl:  { display:"block", fontSize:11, fontWeight:700, color:"#558B2F", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:4 },
};
__COMP__
const DEMO_TEAM = [
  { id:"sally", prenom:"Sally", nom:"", color:"#F9A825", actif:true, contrat:"CDD (à définir)", debut:"2027-01-01", fin:"2027-11-07",
    avenants:[
      { id:"a1", type:"CDD heures fixes", signe:"", debut:"2027-01-01", fin:"2027-01-31", hs:7, modulable:false, note:"Janvier" },
      { id:"a2", type:"CDD heures fixes", signe:"", debut:"2027-02-01", fin:"2027-03-30", hs:24, modulable:false, note:"Prospection" },
      { id:"a3", type:"CDD saisonnier modulable", signe:"", debut:"2027-03-31", fin:"2027-11-07", hs:35, modulable:true, note:"Saison" } ] },
  { id:"p2", prenom:"Camille (fictive)", nom:"", color:"#2E7D32", actif:true, contrat:"CDD saisonnier", debut:"2027-03-31", fin:"2027-11-07",
    avenants:[ { id:"b1", type:"CDD heures fixes", signe:"", debut:"2027-03-31", fin:"2027-11-07", hs:20, modulable:false, note:"" } ] },
  { id:"p3", prenom:"Noa (fictif)", nom:"", color:"#1565C0", actif:true, contrat:"CDD saisonnier", debut:"2027-03-31", fin:"2027-11-07", avenants:[] }
];
const DEMO_PLAN = { days:{
  "2027-01-12":[{e:"sally",s:"J",h:7,p:"Prospection",m:0}],
  "2027-03-25":[{e:"sally",s:"S",h:5,p:"Communication",m:0}],
  "2027-04-03":[{e:"sally",s:"J",h:7,p:"Billetterie",m:20},{e:"p2",s:"J",h:7,p:"Snack",m:0},{e:"p3",s:"M",h:4,p:"Anniversaires",m:0}],
  "2027-04-04":[{e:"sally",s:"J",h:7,p:"Polyvalent",m:0},{e:"p2",s:"J",h:7,p:"Snack",m:20}],
  "2027-04-07":[{e:"sally",s:"J",h:11,p:"Animation",m:0}]
}, mascotExclu:{} };
function Demo() {
  const [team, setTeamRaw] = useState(DEMO_TEAM);
  const [plan, setPlanRaw] = useState(DEMO_PLAN);
  const setTeam = f => setTeamRaw(p => typeof f === "function" ? f(p) : f);
  const setPlan = f => setPlanRaw(p => typeof f === "function" ? f(p) : f);
  return (
    <div>
      <div style={{background:"#E65100",color:"#fff",padding:"10px 16px",fontWeight:700,fontSize:13}}>DÉMO — données fictives en mémoire, rien n'est enregistré. Rechargez la page pour repartir de zéro.</div>
      <div style={{padding:16,maxWidth:1150,margin:"0 auto"}}>
        <Planning27Tab team={team} setTeam={setTeam} plan={plan} setPlan={setPlan} />
      </div>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById("root")).render(<Demo />);
</script></body></html>
"""
open(os.path.join(HERE, "demo.html"), "w", encoding="utf-8").write(DEMO.replace("__COMP__", comp))
print("OK -> demo.html")

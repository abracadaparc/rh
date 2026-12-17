#!/usr/bin/env python3
"""Génère rh-beta/index.html à partir de ../index.html (production) + src/Planning27.jsx.

La production n'est JAMAIS modifiée. Relancer ce script après toute évolution de index.html
pour re-synchroniser la beta :   python3 rh-beta/build_beta.py
Chaque remplacement est vérifié : le script s'arrête si un motif attendu est introuvable.
"""
import os, re, sys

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
    debut:"2027-01-01", fin:"2027-11-07", heures_mois:30, taux:12.31,
    disponibilite:"1 jour de semaine disponible en janvier-mars (contrat de 30 h en centre de loisirs jusqu'à fin janvier).",
    ecole_periodes:[], poste:"Prospection, communication, accueil", actif:true,
    email:"", tel:"", note:"Données de test bêta — contrat à définir avec Endrix.",
    avenants:[
      { id:"av-sally-1", type:"CDD heures fixes", signe:"", debut:"2027-01-01", fin:"2027-01-31", hs:7, modulable:false, note:"Janvier : 1 jour par semaine" },
      { id:"av-sally-2", type:"CDD heures fixes", signe:"", debut:"2027-02-01", fin:"2027-03-30", hs:24, modulable:false, note:"Février-mars : prospection (24 h/sem recommandé)" },
      { id:"av-sally-3", type:"CDD saisonnier modulable", signe:"", debut:"2027-03-31", fin:"2027-11-07", hs:35, modulable:true, note:"Saison : 35 h modulable" }
    ]
  }
];"""
html = html[:m.start()] + TEAM_BETA + html[m.end():]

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
html = must_replace(html, 'const [tab,          setTab]          = useState("equipe_planning");',
                    'const [tab,          setTab]          = useState("plan27");', 1)
html = must_replace(html, 'const [dayLevels, setDayLevels, dReady] = useStorage("abr26_levels_v1", {});',
                    'const [dayLevels, setDayLevels, dReady] = useStorage("abr26_levels_v1", {});\n  const [plan27, setPlan27] = useStorage("abr27_plan_v1", {});', 1)
html = must_replace(html, '  const TABS=[\n    {id:"equipe_planning"',
                    '  const TABS=[\n    {id:"plan27",icon:"📆",label:"Planning 2027+"},\n    {id:"equipe_planning"', 1)
html = must_replace(html, '        {tab==="equipe_planning"&&<PlanningEquipeTab team={team} shifts={shifts} setShifts={setShifts} calEvents={calEvents} setCalEvents={setCalEvents}/>}\n        {tab==="mois_admin"',
                    '        {tab==="plan27"&&<Planning27Tab team={team} setTeam={setTeam} plan={plan27} setPlan={setPlan27}/>}\n        {tab==="equipe_planning"&&<PlanningEquipeTab team={team} shifts={shifts} setShifts={setShifts} calEvents={calEvents} setCalEvents={setCalEvents}/>}\n        {tab==="mois_admin"', 1)
html = must_replace(html, "function App() {", comp + "\n\nfunction App() {", 1)

# 6. Titre de l'onglet navigateur
html = re.sub(r"<title>.*?</title>", "<title>BÊTA 2027+ — AbracadaParc RH</title>", html, count=1, flags=re.S)

open(OUT, "w", encoding="utf-8").write(html)
print("OK ->", OUT, len(html), "octets")

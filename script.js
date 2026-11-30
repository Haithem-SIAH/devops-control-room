
const fichiersInitiaux = {
  "index.html": `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mon application</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<main class="conteneur">
<h1>Bienvenue dans mon application !</h1>
<p>Mon premier projet avec DEVOPS LAB.</p>
<button id="bouton">Cliquez ici</button>
<p id="message"></p>
</main>
<script src="script.js"><\/script>
</body>
</html>`,
  "style.css": `body {
  background: #eef4ff;
  font-family: Arial, sans-serif;
  text-align: center;
  padding: 80px 20px;
}
.conteneur {
  background: white;
  padding: 40px;
  border-radius: 15px;
  max-width: 600px;
  margin: auto;
  box-shadow: 0 10px 30px #0001;
}
h1 { color: #174b8b; }
button {
  background: #2879d0;
  color: white;
  border: 0;
  padding: 12px 20px;
  border-radius: 7px;
  cursor: pointer;
}`,
  "script.js": `const bouton = document.getElementById("bouton");
const message = document.getElementById("message");

bouton.addEventListener("click", () => {
  message.textContent = "Bonjour depuis mon application !";
});`
};

let fichiers = {...fichiersInitiaux};
let fichierActuel = "index.html";
let modifie = false;
let prepare = false;
let commitCree = false;
let envoye = false;
let enCours = false;
let publie = false;
let nombreCommits = 0;
let nombreExecutions = 0;
let nombreSucces = 0;
let commits = [];
let executions = [];
let historiqueCommandes = [];
let indexCommande = 0;

const $ = id => document.getElementById(id);

const nomsPages = {
  overview:"Vue générale",
  editor:"Éditeur de code",
  preview:"Aperçu de l'application",
  terminal:"Terminal Git",
  repository:"Dépôt Git",
  pipeline:"Pipeline CI/CD",
  deployment:"Déploiement",
  history:"Historique"
};

function naviguer(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav").forEach(b => b.classList.remove("active"));

  $(page)?.classList.add("active");
  document.querySelector(`[data-page="${page}"]`)?.classList.add("active");
  $("pageTitle").textContent = nomsPages[page] || "Vue générale";
  window.scrollTo({top:0,behavior:"smooth"});
}

document.querySelectorAll("[data-page]").forEach(b => {
  b.addEventListener("click", () => naviguer(b.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(b => {
  b.addEventListener("click", () => naviguer(b.dataset.go));
});

function actualiserStatistiques() {
  $("commitCount").textContent = nombreCommits;
  $("pipelineCount").textContent = nombreExecutions;
  $("successRate").textContent = nombreExecutions
    ? Math.round(nombreSucces / nombreExecutions * 100) + " %"
    : "0 %";

  $("deployStatus").textContent = publie ? "Publié" : "En attente";
  $("repoCommits").textContent = nombreCommits;
  $("remoteStatus").textContent = envoye ? "Synchronisé" : "Non synchronisé";
}

/* ÉDITEUR */

function chargerFichier(nom) {
  fichierActuel = nom;
  $("currentFilename").textContent = nom;
  $("codeEditor").value = fichiers[nom];

  document.querySelectorAll(".file").forEach(b => {
    b.classList.toggle("active",b.dataset.file === nom);
  });

  $("fileState").textContent = "● Enregistré";
  $("fileState").style.color = "var(--green)";
}

document.querySelectorAll(".file").forEach(b => {
  b.addEventListener("click", () => chargerFichier(b.dataset.file));
});

$("codeEditor").addEventListener("input", () => {
  modifie = true;
  commitCree = false;
  envoye = false;
  publie = false;
  $("fileState").textContent = "● Modifications non enregistrées";
  $("fileState").style.color = "var(--orange)";
  actualiserStatistiques();
});

$("saveBtn").addEventListener("click", () => {
  fichiers[fichierActuel] = $("codeEditor").value;
  modifie = true;
  commitCree = false;
  envoye = false;
  publie = false;

  $("fileState").textContent = "● Enregistré localement";
  $("fileState").style.color = "var(--green)";

  ecrireTerminal("Fichier enregistré : " + fichierActuel,"success");
  actualiserApercu();
  actualiserStatistiques();
});

/* APERÇU DE L'APPLICATION */

function actualiserApercu() {
  const html = fichiers["index.html"];
  const css = fichiers["style.css"];
  const js = fichiers["script.js"];

  const style = "<style>" + css + "</style>";
  const script = "<script>" + js + "<\/script>";

  let resultat = html.replace(
    /<link[^>]*href=["']style\.css["'][^>]*>/i,
    style
  );

  resultat = resultat.replace(
    /<script[^>]*src=["']script\.js["']><\/script>/i,
    script
  );

  $("appPreview").srcdoc = resultat;
}

$("refreshPreview").addEventListener("click", () => {
  fichiers[fichierActuel] = $("codeEditor").value;
  actualiserApercu();
});

/* TERMINAL */

function ecrireTerminal(message,type="") {
  const p = document.createElement("p");
  p.textContent = message;
  if(type) p.className = "terminal-" + type;

  $("terminalOutput").appendChild(p);
  $("terminalOutput").scrollTop = $("terminalOutput").scrollHeight;
}

function executerCommande(commande) {
  const cmd = commande.trim();
  if(!cmd) return;

  ecrireTerminal("developpeur@devops-lab:~$ " + cmd);

  if(cmd === "help") {
    [
      "Commandes disponibles :",
      "git status",
      "git add .",
      'git commit -m "message"',
      "git push origin main",
      "git log",
      "git branch",
      "git remote -v",
      "clear"
    ].forEach(x => ecrireTerminal(x,"info"));
  }

  else if(cmd === "clear") {
    $("terminalOutput").innerHTML = "";
  }

  else if(cmd === "git status") {
    if(modifie && !prepare) {
      ecrireTerminal("Modifications non préparées :", "warning");
      ecrireTerminal("  modified: " + fichierActuel);
    }
    else if(prepare) {
      ecrireTerminal("Modifications prêtes à être validées :", "success");
      ecrireTerminal("  Fichiers du projet ajoutés à la zone de préparation.");
    }
    else if(commitCree && !envoye) {
      ecrireTerminal("Votre branche contient un commit non envoyé vers origin/main.","warning");
    }
    else {
      ecrireTerminal("Aucune modification à valider. Répertoire de travail propre.","success");
    }
  }

  else if(cmd === "git add .") {
    if(!modifie) {
      ecrireTerminal("Aucun fichier modifié à ajouter.","warning");
    } else {
      prepare = true;
      commitCree = false;
      ecrireTerminal("Les modifications ont été ajoutées à la zone de préparation.","success");
      ecrireTerminal("✓ Préparation terminée.");
    }
  }

  else if(cmd.startsWith("git commit -m")) {
    const correspondance = cmd.match(/^git commit -m\s+["'](.+)["']$/);

    if(!correspondance) {
      ecrireTerminal('Syntaxe correcte : git commit -m "Votre message"',"error");
    }
    else if(!prepare) {
      ecrireTerminal("Aucune modification préparée. Exécutez git add . d'abord.","error");
    }
    else {
      nombreCommits++;
      const hash = Math.random().toString(16).slice(2,9);
      const message = correspondance[1];

      commits.unshift({
        hash,
        message,
        date:new Date().toLocaleString("fr-FR")
      });

      prepare = false;
      commitCree = true;
      envoye = false;
      publie = false;

      ecrireTerminal(`[main ${hash}] ${message}`,"success");
      ecrireTerminal("Commit créé avec succès.","success");

      afficherCommits();
      actualiserStatistiques();
    }
  }

  else if(cmd === "git log") {
    if(!commits.length) ecrireTerminal("Aucun commit pour le moment.");
    commits.forEach(c => ecrireTerminal(`commit ${c.hash} - ${c.message}`));
  }

  else if(cmd === "git branch") {
    ecrireTerminal("* main","success");
  }

  else if(cmd === "git remote -v") {
    ecrireTerminal("origin https://github.com/etudiant/mon-application.git (simulation)");
  }

  else if(cmd === "git push origin main") {
    if(enCours) {
      ecrireTerminal("Un pipeline est déjà en cours. Veuillez patienter.","warning");
    }
    else if(!commitCree || envoye) {
      ecrireTerminal("Aucun nouveau commit à envoyer. Créez d'abord un commit.","error");
    }
    else {
      envoye = true;

      ecrireTerminal("Décompte des objets : terminé.","info");
      ecrireTerminal("Envoi des objets : 100 %, terminé.","success");
      ecrireTerminal("Branche main envoyée vers le dépôt GitHub simulé.","success");
      ecrireTerminal("GitHub Actions : déclenchement du workflow !","info");

      actualiserStatistiques();
      lancerPipeline();
    }
  }

  else {
    ecrireTerminal("Commande inconnue : " + cmd,"error");
    ecrireTerminal("Saisissez help pour afficher les commandes disponibles.","warning");
  }
}

$("terminalForm").addEventListener("submit",e => {
  e.preventDefault();

  const commande = $("commandInput").value;
  historiqueCommandes.push(commande);
  indexCommande = historiqueCommandes.length;

  executerCommande(commande);
  $("commandInput").value = "";
});

$("commandInput").addEventListener("keydown",e => {
  if(e.key === "ArrowUp") {
    e.preventDefault();
    indexCommande = Math.max(0,indexCommande - 1);
    $("commandInput").value = historiqueCommandes[indexCommande] || "";
  }

  if(e.key === "ArrowDown") {
    e.preventDefault();
    indexCommande = Math.min(historiqueCommandes.length,indexCommande + 1);
    $("commandInput").value = historiqueCommandes[indexCommande] || "";
  }
});

/* HISTORIQUE DES COMMITS */

function afficherCommits() {
  $("commitHistory").innerHTML = "";

  if(!commits.length) {
    $("commitHistory").textContent = "Aucun commit pour le moment.";
    return;
  }

  commits.forEach(c => {
    const ligne = document.createElement("div");
    ligne.className = "history-item";

    const message = document.createElement("strong");
    message.textContent = c.message;

    const hash = document.createElement("small");
    hash.textContent = c.hash;

    ligne.append(message,hash);
    $("commitHistory").appendChild(ligne);
  });
}

/* PIPELINE CI/CD */

function ajouterJournal(message,type="info") {
  const p = document.createElement("p");
  const heure = new Date().toLocaleTimeString("fr-FR");

  p.textContent = `[${heure}] ${message}`;
  p.className = "log-" + type;

  $("pipelineLogs").appendChild(p);
  $("pipelineLogs").scrollTop = $("pipelineLogs").scrollHeight;
}

function attendre(ms) {
  return new Promise(resolve => setTimeout(resolve,ms));
}

const explicationsEtapes = {
  checkout:"Cette étape récupère le code source depuis le dépôt distant. Le runner dispose ainsi des fichiers nécessaires pour exécuter le workflow.",
  build:"Cette étape prépare l'application et vérifie que les fichiers nécessaires au projet sont présents.",
  test:"Cette étape exécute des contrôles automatisés afin de détecter les erreurs avant la publication.",
  artifact:"L'artefact est le paquet de fichiers produit et conservé pour être transmis à l'étape de déploiement.",
  deploy:"Cette étape publie la version validée de l'application dans l'environnement de destination."
};

async function executerEtape(nom,titre,duree) {
  const element = document.querySelector(`[data-stage="${nom}"]`);

  element.className = "stage running";
  element.querySelector(".stage-status").textContent = "En cours...";

  $("stageExplanation").innerHTML = "";

  const titreElement = document.createElement("h3");
  titreElement.textContent = titre;

  const texteElement = document.createElement("p");
  texteElement.textContent = explicationsEtapes[nom];

  $("stageExplanation").append(titreElement,texteElement);

  ajouterJournal("Démarrage de l'étape : " + titre);
  await attendre(duree);

  if(nom === "test" && $("failureToggle").checked) {
    element.className = "stage failed";
    element.querySelector(".stage-status").textContent = "✕ Échec";

    ajouterJournal("Échec des tests automatisés : erreur de test simulée.","error");
    ajouterJournal("Pipeline interrompu. Déploiement bloqué.","error");

    return false;
  }

  element.className = "stage success";
  element.querySelector(".stage-status").textContent = "✓ Réussite";

  ajouterJournal(titre + " : étape terminée avec succès.","success");
  return true;
}

async function lancerPipeline() {
  if(enCours) return;

  enCours = true;
  publie = false;
  nombreExecutions++;

  $("runNumber").textContent = "#" + nombreExecutions;
  $("pipelineStatus").textContent = "En cours";
  $("deploymentTitle").textContent = "Déploiement en cours";
  $("deploymentMessage").textContent = "En attente de la fin du pipeline...";
  $("deploymentBadge").textContent = "EN COURS";
  $("deploymentBadge").style.color = "var(--blue)";
  $("openApp").disabled = true;

  document.querySelectorAll(".stage").forEach(s => {
    s.className = "stage";
    s.querySelector(".stage-status").textContent = "En attente";
  });

  $("pipelineLogs").innerHTML = "";

  ajouterJournal("Démarrage du workflow GitHub Actions simulé.","info");
  ajouterJournal("Événement déclencheur : push vers la branche main.","info");

  const etapes = [
    ["checkout","Récupération du code",900],
    ["build","Construction",1200],
    ["test","Tests automatisés",1300],
    ["artifact","Création de l'artefact",900],
    ["deploy","Déploiement",1200]
  ];

  let reussite = true;

  for(const [nom,titre,duree] of etapes) {
    const resultat = await executerEtape(nom,titre,duree);

    if(!resultat) {
      reussite = false;
      break;
    }
  }

  if(reussite) {
    nombreSucces++;
    publie = true;

    $("pipelineStatus").textContent = "Réussi";
    $("deploymentTitle").textContent = "Application publiée !";
    $("deploymentMessage").textContent = "Votre application a passé toutes les étapes du pipeline.";
    $("deploymentBadge").textContent = "✓ DÉPLOIEMENT RÉUSSI";
    $("deploymentBadge").style.color = "var(--green)";
    $("finalDeployStep").textContent = "✓ Application publiée";
    $("openApp").disabled = false;

    ajouterJournal("Déploiement terminé avec succès !","success");
  }
  else {
    $("pipelineStatus").textContent = "Échec";
    $("deploymentTitle").textContent = "Déploiement bloqué";
    $("deploymentMessage").textContent = "Une étape du pipeline a échoué. Corrigez le problème et envoyez un nouveau commit.";
    $("deploymentBadge").textContent = "✕ ÉCHEC";
    $("deploymentBadge").style.color = "var(--red)";
    $("finalDeployStep").textContent = "✕ Publication bloquée";
  }

  executions.unshift({
    numero:nombreExecutions,
    statut:reussite ? "RÉUSSI" : "ÉCHEC",
    date:new Date().toLocaleString("fr-FR")
  });

  afficherExecutions();

  enCours = false;
  actualiserStatistiques();
}

/* HISTORIQUE DES PIPELINES */

function afficherExecutions() {
  $("executionHistory").innerHTML = "";

  if(!executions.length) {
    $("executionHistory").textContent = "Aucune exécution pour le moment.";
    return;
  }

  executions.forEach(item => {
    const ligne = document.createElement("div");
    ligne.className = "history-item";

    const titre = document.createElement("strong");
    titre.textContent = "Pipeline #" + item.numero;

    const statut = document.createElement("span");
    statut.textContent = item.statut;
    statut.style.color = item.statut === "RÉUSSI"
      ? "var(--green)"
      : "var(--red)";

    const date = document.createElement("small");
    date.textContent = item.date;

    ligne.append(titre,statut,date);
    $("executionHistory").appendChild(ligne);
  });
}

/* COMMANDES DU PIPELINE */

$("clearPipeline").addEventListener("click",() => {
  if(!enCours) $("pipelineLogs").innerHTML = "<p>Journaux effacés.</p>";
});

$("openApp").addEventListener("click",() => {
  if(!publie) return;

  fichiers[fichierActuel] = $("codeEditor").value;
  actualiserApercu();
  naviguer("preview");
});

/* RÉINITIALISATION */

$("resetBtn").addEventListener("click",() => {
  if(enCours) {
    alert("Veuillez attendre la fin du pipeline.");
    return;
  }

  if(!confirm("Voulez-vous réinitialiser toute la simulation ?")) return;

  fichiers = {...fichiersInitiaux};
  fichierActuel = "index.html";

  modifie = false;
  prepare = false;
  commitCree = false;
  envoye = false;
  publie = false;

  nombreCommits = 0;
  nombreExecutions = 0;
  nombreSucces = 0;

  commits = [];
  executions = [];
  historiqueCommandes = [];
  indexCommande = 0;

  $("pipelineStatus").textContent = "En attente";
  $("runNumber").textContent = "#0";
  $("deploymentTitle").textContent = "Aucun déploiement effectué";
  $("deploymentMessage").textContent = "Envoyez votre code et terminez le pipeline CI/CD.";
  $("deploymentBadge").textContent = "NON PUBLIÉ";
  $("deploymentBadge").style.color = "var(--orange)";
  $("finalDeployStep").textContent = "○ Publication en attente";

  $("pipelineLogs").innerHTML = "<p>En attente d'un événement push...</p>";
  $("terminalOutput").innerHTML = "<p class='terminal-success'>✓ Simulation réinitialisée.</p>";
  $("executionHistory").textContent = "Aucune exécution pour le moment.";
  $("failureToggle").checked = false;

  document.querySelectorAll(".stage").forEach(s => {
    s.className = "stage";
    s.querySelector(".stage-status").textContent = "En attente";
  });

  chargerFichier("index.html");
  actualiserApercu();
  afficherCommits();
  actualiserStatistiques();
  naviguer("overview");
});

/* INITIALISATION */

chargerFichier("index.html");
actualiserApercu();
actualiserStatistiques();

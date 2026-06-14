# RumeurScope — Simulateur de propagation de rumeur

> Simulation interactive de la diffusion d'une rumeur dans un réseau social, basée sur le modèle mathématique **Daley-Kendall (1965)** enrichi des dynamiques d'opinions de **Deffuant** et du coefficient de clustering de **Watts-Strogatz**.

**Technologie :** HTML5 · CSS3 · JavaScript vanilla — aucun framework, aucun bundler, aucune dépendance.

---

## Table des matières

1. [Présentation du projet](#1-présentation-du-projet)
2. [Pourquoi Daley-Kendall et pas SIR ?](#2-pourquoi-daley-kendall-et-pas-sir-)
3. [Les mathématiques en détail](#3-les-mathématiques-en-détail)
   - 3.1 [Le modèle Daley-Kendall](#31-le-modèle-daley-kendall)
   - 3.2 [Probabilité de transmission β](#32-probabilité-de-transmission-β)
   - 3.3 [Susceptibilité d'un nœud](#33-susceptibilité-dun-nœud)
   - 3.4 [Mécanisme de découragement (Stifling) γ](#34-mécanisme-de-découragement-stifling-γ)
   - 3.5 [Mécanisme d'oubli ε](#35-mécanisme-doubli-ε)
   - 3.6 [Dynamique d'opinions — Modèle de Deffuant](#36-dynamique-dopinions--modèle-de-deffuant)
   - 3.7 [Taux de diffusion effectif R_eff](#37-taux-de-diffusion-effectif-r_eff)
   - 3.8 [Coefficient de clustering (Watts-Strogatz)](#38-coefficient-de-clustering-watts-strogatz)
4. [Flux complet d'un tick de simulation](#4-flux-complet-dun-tick-de-simulation)
5. [Architecture technique](#5-architecture-technique)
6. [Structure des fichiers](#6-structure-des-fichiers)
7. [Scénarios prédéfinis](#7-scénarios-prédéfinis)
8. [Lancer le projet](#8-lancer-le-projet)
9. [Référence des contrôles](#9-référence-des-contrôles)
10. [Paramètres clés](#10-paramètres-clés)
11. [Références bibliographiques](#11-références-bibliographiques)

---

## 1. Présentation du projet

RumeurScope simule visuellement comment une rumeur naît, se propage et s'éteint dans un réseau social. Chaque individu est représenté par un **nœud** et chaque relation sociale par une **arête**. La rumeur se propage le long de ces liens selon des lois mathématiques précises.

### Ce que l'utilisateur voit

| Élément visuel                  | Signification                                             |
| ------------------------------- | --------------------------------------------------------- |
| 🔵 Nœud bleu clair              | **Ignorant** — n'a pas encore entendu la rumeur           |
| 🔴 Nœud rouge pulsant           | **Spreader** — croit à la rumeur et la propage activement |
| 🟢 Nœud bleu-vert               | **Stifler** — a arrêté de propager (saturation sociale)   |
| ⭐ Anneau doré autour d'un nœud | Profil **Influenceur** — impact ×2.5 sur la propagation   |
| ⬜ Anneau gris autour d'un nœud | Profil **Isolé** — impact ×0.4, mais +25% réceptif        |
| Arc ambré autour d'un nœud      | Niveau de **conviction** individuelle (0–100%)            |
| Onde rouge expansive            | Instant précis d'une nouvelle transmission réussie        |
| Particule rouge en déplacement  | Vecteur de transmission en cours entre deux nœuds         |
| Arête rouge                     | Lien actif : au moins un des deux nœuds est Spreader      |

### Statistiques affichées en temps réel

| Indicateur                        | Description                                                  |
| --------------------------------- | ------------------------------------------------------------ |
| **Ignorant / Spreader / Stifler** | Compteurs instantanés des trois états                        |
| **Ticks**                         | Nombre d'étapes de temps écoulées depuis le début            |
| **Croyance**                      | Conviction moyenne de tout le réseau (0–100%)                |
| **R_eff**                         | Taux de diffusion — la rumeur croît-elle ou décline-t-elle ? |
| **Clustering**                    | Densité communautaire du réseau (Watts-Strogatz)             |

---

## 2. Pourquoi Daley-Kendall et pas SIR ?

Le modèle **SIR** (Susceptible → Infected → Recovered) est conçu pour les **épidémies biologiques**. Il suppose que la guérison confère une **immunité permanente** : une personne rétablie ne peut jamais être ré-infectée.

Cette hypothèse est **fondamentalement incorrecte pour une rumeur**, pour deux raisons :

| Critère                          | Modèle SIR (maladie)                                    | Modèle Daley-Kendall (rumeur)                                    |
| -------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| **Raison d'arrêter de propager** | Guérison biologique aléatoire                           | Saturation sociale : « tout le monde sait déjà »                 |
| **Immunité après arrêt**         | Permanente — impossible de ré-attraper                  | Inexistante — on peut re-croire une rumeur après l'avoir oubliée |
| **Mécanisme de fin**             | Probabilité de guérison indépendante de l'environnement | Contact avec un nœud déjà informé → découragement                |
| **Motivation du comportement**   | Biologique (système immunitaire)                        | Sociale (perception de l'intérêt à propager)                     |

Dans le modèle DK, un **Spreader** s'arrête de propager **non pas au hasard**, mais parce qu'il réalise que la rumeur est déjà connue. C'est le phénomène de **sursaturation sociale**. Et un **Stifler** peut **oublier** et redevenir **Ignorant**, ce qui crée des vagues de rumeur plus réalistes.

---

## 3. Les mathématiques en détail

### 3.1 Le modèle Daley-Kendall

Le modèle distingue trois états pour chaque individu du réseau :

```
                    β (transmission)          γ (découragement)
  Ignorant (I)  ─────────────────────►  Spreader (S)  ──────────────────►  Stifler (R)
       ▲                                                                          │
       └──────────────────────── ε (oubli) ──────────────────────────────────────┘
```

Les équations différentielles discrètes gouvernant l'évolution du système à chaque tick :

$$\Delta I = -\beta \cdot S \cdot I + \varepsilon \cdot R$$

$$\Delta S = +\beta \cdot S \cdot I - \gamma \cdot S \cdot (S + R)$$

$$\Delta R = +\gamma \cdot S \cdot (S + R) - \varepsilon \cdot R$$

Où :

- $\beta$ = probabilité de transmission (variable, calculée individuellement pour chaque paire de nœuds)
- $\gamma = 0.15$ = taux de découragement (stifling rate)
- $\varepsilon$ = taux d'oubli (dépend de la conviction du nœud)

**Conservation de masse :** $I + S + R = N$ est constant à chaque tick ($N$ = nombre total de nœuds).

La **signature dynamique** du modèle DK est une courbe $S(t)$ en cloche : les Spreaders montent rapidement puis chutent quand ils se découragent au contact des nœuds déjà informés.

---

### 3.2 Probabilité de transmission β

C'est la formule centrale du simulateur. Elle calcule la probabilité qu'un **Spreader** convainque un **voisin Ignorant** lors d'un tick.

$$\beta = \text{crédibilité} \times \frac{\text{belief}_{S}}{100} \times \min\!\left(1,\ \frac{\text{influence}}{10}\right)$$

Avec :

$$\text{influence} = \underbrace{k_{S}}_{\text{degré}} \times \underbrace{f_{\text{profil}}}_{\text{type social}} \times \underbrace{\left(1 + \frac{\text{belief}_{S}}{100}\right)}_{\text{boost conviction}} \times \underbrace{w_{\text{lien}}}_{\text{type relation}} \times \underbrace{\text{susc}(I)}_{\text{réceptivité}}$$

**Décomposition terme par terme :**

| Terme              | Formule              | Signification                                               | Plage           |
| ------------------ | -------------------- | ----------------------------------------------------------- | --------------- |
| `crédibilité`      | paramètre global     | Force intrinsèque de la rumeur (réglable par l'utilisateur) | 0.1 → 1.0       |
| `belief_S / 100`   | état du nœud         | Plus le Spreader est convaincu, plus il convainc            | 0 → 1           |
| `k_S`              | `node.getDegree()`   | Nombre de voisins du Spreader                               | entier ≥ 0      |
| `f_profil`         | constante par profil | Multiplicateur d'influence selon le type social             | 0.4 / 1.0 / 2.5 |
| `1 + belief_S/100` | état du nœud         | Un croyant ferme est plus persuasif                         | 1.0 → 2.0       |
| `w_lien`           | `edge.weight`        | Poids du lien social entre les deux nœuds                   | 0.2 → 1.0       |
| `susc(I)`          | voir §3.3            | Réceptivité de l'Ignorant                                   | 0 → 1.25        |

**Profils sociaux et leurs multiplicateurs :**

| Profil      | $f_{\text{profil}}$ | Description                              | Représentation visuelle  |
| ----------- | ------------------- | ---------------------------------------- | ------------------------ |
| Influenceur | **2.5**             | Grande audience, fort impact par contact | Grand nœud + anneau doré |
| Normal      | **1.0**             | Comportement social moyen                | Taille standard          |
| Isolé       | **0.4**             | Peu connecté, faible portée de diffusion | Petit nœud + anneau gris |

**Types de liens sociaux et leurs poids :**

| Type    | $w_{\text{lien}}$ | Description                           |
| ------- | ----------------- | ------------------------------------- |
| Inconnu | **0.2**           | Contact superficiel, faible confiance |
| Faible  | **0.5**           | Connaissance, contact occasionnel     |
| Ami     | **0.8**           | Relation de confiance                 |
| Famille | **1.0**           | Lien maximal, confiance totale        |

**Résultat :** $\beta$ est borné entre **0.01** (toujours une chance minimale, même dans les conditions défavorables) et **1.0** (certitude de transmission si tous les facteurs sont maximaux).

```js
// MathModel.js — implémentation exacte
static transmissionProbability(spreader, ignorant, edge, credibility) {
    const profileFactor = { influencer: 2.5, normal: 1.0, isolated: 0.4 }[spreader.profile];
    const influence = spreader.getDegree()
                    * profileFactor
                    * (1 + spreader.belief / 100)
                    * edge.weight
                    * this.susceptibility(ignorant);
    return Math.min(1, Math.max(0.01,
        credibility * (spreader.belief / 100) * Math.min(1, influence / 10)
    ));
}
```

---

### 3.3 Susceptibilité d'un nœud

La susceptibilité mesure à quel point un **Ignorant** est ouvert à être convaincu. Elle diminue quand il a déjà une conviction, et les **isolés** bénéficient d'un bonus de réceptivité : moins de contacts sociaux → chaque contact a plus d'impact.

$$\text{susc}(I) = \max\!\left(0,\ \min\!\left(1.25,\ 1 - \frac{\text{belief}_{I}}{100} + b_{\text{isolé}}\right)\right)$$

Où $b_{\text{isolé}} = 0.25$ si le nœud est de profil **isolé**, $0$ sinon.

**Interprétation numérique :**

| Profil | belief_I | Susceptibilité                         |
| ------ | -------- | -------------------------------------- |
| Normal | 0%       | 1.00 (pleinement réceptif)             |
| Normal | 50%      | 0.50 (à moitié réceptif)               |
| Normal | 80%      | 0.20 (peu réceptif, déjà convaincu)    |
| Isolé  | 0%       | 1.25 (plus réceptif qu'un nœud normal) |
| Isolé  | 50%      | 0.75 (toujours plus réceptif)          |

---

### 3.4 Mécanisme de découragement (Stifling) γ

C'est **LA différence fondamentale** entre le modèle DK et le modèle SIR.

Un **Spreader** se décourage et devient **Stifler** lorsqu'il tente de partager la rumeur avec un voisin qui la connaît **déjà** (Spreader ou Stifler). L'idée modélisée : _« Tout le monde est déjà au courant — inutile de continuer à en parler. »_

$$P(\text{Spreader} \rightarrow \text{Stifler}) = \gamma = 0.15$$

**Condition déclenchante :** si, lors d'un tick, le Spreader a au moins un voisin déjà informé, la probabilité $\gamma$ s'applique.

```
Spreader → parcourt ses voisins :
  ├── Ignorant   → tentative de transmission (β)
  └── Spreader/Stifler → contactedInformed = true

Si contactedInformed : tirage aléatoire < γ → devient Stifler
```

**Conséquence dynamique :** Ce mécanisme crée la **courbe en cloche** caractéristique de $S(t)$. Plus le réseau est saturé d'informés (Spreaders + Stiflers), plus chaque Spreader a de chances de rencontrer quelqu'un qui sait déjà → taux de stifling effectif augmente → la vague s'arrête d'elle-même.

C'est un **mécanisme de rétroaction négative** : la propagation s'auto-régule par saturation sociale.

---

### 3.5 Mécanisme d'oubli ε

Contrairement au modèle SIR, les **Stiflers** ne sont pas immunisés définitivement. Ils peuvent **oublier** la rumeur et redevenir **Ignorants**, ce qui crée des vagues secondaires réalistes. Une forte conviction ralentit l'oubli.

$$P(\text{Stifler} \rightarrow \text{Ignorant}) = \varepsilon \times \left(1 - \frac{\text{belief}}{100}\right)$$

Avec $\varepsilon_{\text{base}} = 0.01$ par tick.

**Comportement selon la conviction :**

| Conviction du Stifler | Probabilité d'oubli par tick          |
| --------------------- | ------------------------------------- |
| belief = 0%           | 0.01 (1% de chance d'oublier ce tick) |
| belief = 50%          | 0.005 (0.5%)                          |
| belief = 80%          | 0.002 (0.2%)                          |
| belief = 100%         | 0.000 (souvenir permanent)            |

Quand un Stifler oublie, sa conviction est **réduite de 20 points** et il redevient Ignorant — potentiellement re-susceptible à une future exposition à la rumeur.

---

### 3.6 Dynamique d'opinions — Modèle de Deffuant

Le modèle de Deffuant (2000) modélise comment les **convictions individuelles évoluent progressivement** lors des interactions sociales. Ici, il gouverne la montée de la croyance d'un Ignorant avant qu'il ne bascule en Spreader.

$$\Delta \text{belief} = \mu \times (\text{belief}_{S} - \text{belief}_{I})$$

Avec $\mu = 0.5$ (taux de convergence, fixé).

**Mécanisme étape par étape :**

```
1. Spreader S tente de convaincre Ignorant I (tirage aléatoire selon β)
2. Succès → Deffuant : belief_I += 0.5 × (belief_S − belief_I)
3. belief_I ≥ 50% ? → I devient Spreader (basculement)
              < 50% ? → I reste Ignorant avec plus de conviction (état intermédiaire)
```

**Exemple numérique concret :**

```
Spreader S  : belief = 90%
Ignorant  I : belief = 20%

Δbelief = 0.5 × (90 − 20) = 35 points

belief_I après contact = 20 + 35 = 55% ≥ 50% → I devient Spreader
```

**Second exemple — contact insuffisant :**

```
Spreader S  : belief = 60%
Ignorant  I : belief = 30%

Δbelief = 0.5 × (60 − 30) = 15 points

belief_I après contact = 30 + 15 = 45% < 50% → I reste Ignorant
                                                    mais stocke la conviction accumulée
```

> **Effet mémoire important :** un Ignorant qui n'a pas encore basculé conserve la conviction accumulée lors des contacts précédents. Un deuxième contact peut alors suffire à le faire passer à 50%. Cela crée des **temps d'incubation** variables selon l'historique de chaque individu.

```js
// Simulation.js — implémentation du modèle Deffuant dans le tick
neighbor.belief = MathModel.beliefUpdate(
  neighbor.belief,
  MathModel.deffuantDelta(node.belief, neighbor.belief), // 0.5 × (bS − bI)
);
if (neighbor.belief >= 50) toSpread.add(neighbor);
```

---

### 3.7 Taux de diffusion effectif R_eff

Inspiré du $R_0$ épidémiologique, le $R_{\text{eff}}$ mesure **en temps réel** si la rumeur est en train de s'étendre ou de décliner.

$$R_{\text{eff}}(t) = \frac{\text{nouveaux Spreaders au tick } t}{\text{Spreaders actifs au tick } t-1}$$

Le nombre de **nouveaux Spreaders** tient compte de ceux qui ont transité directement vers Stifler dans le même tick :

$$\text{nouveaux}(t) = \max\!\left(0,\ (S_t - S_{t-1}) + \max(0,\ R_t - R_{t-1})\right)$$

Le second terme $\max(0, R_t - R_{t-1})$ récupère les Spreaders qui ont été actifs ce tick mais sont devenus Stiflers avant la fin — ils ont bien propagé mais ne sont plus comptés dans $S_t$.

**Interprétation :**

| Valeur                   | Signal     | Signification                                                |
| ------------------------ | ---------- | ------------------------------------------------------------ |
| $R_{\text{eff}} > 1$     | 🔴 Croît   | Chaque Spreader en convainc en moyenne plus d'un — expansion |
| $R_{\text{eff}} = 1$     | — Stable   | La rumeur est endémique — ni expansion ni déclin             |
| $0 < R_{\text{eff}} < 1$ | 🟢 Décline | La rumeur perd du terrain — extinction prévisible            |
| $R_{\text{eff}} = 0$     | ⬛ Éteint  | Aucun nouveau Spreader ce tick                               |

**Disponible dès le 2ᵉ tick** — la comparaison tick-par-tick donne une réponse immédiate sur la dynamique en cours.

---

### 3.8 Coefficient de clustering (Watts-Strogatz)

Le coefficient de clustering mesure la **densité communautaire** du réseau : dans quelle mesure les voisins d'un nœud sont-ils également voisins entre eux (existence de triangles).

**Pour chaque nœud $i$ de degré $k_i \geq 2$ :**

$$C_i = \frac{|\{(j,k) : j \in \mathcal{N}(i),\ k \in \mathcal{N}(i),\ (j,k) \in E\}|}{k_i \times (k_i - 1)}$$

Le dénominateur $k_i(k_i - 1)$ est le nombre **maximum** de triangles possibles si tous les voisins de $i$ étaient reliés entre eux.

**Coefficient global du réseau :**

$$C = \frac{1}{|\{i : k_i \geq 2\}|} \sum_{\{i\,:\,k_i \geq 2\}} C_i$$

```js
// MathModel.js — implémentation
static clusteringCoefficient(nodes) {
    for (const node of nodes) {
        const neighborSet = new Set(node.neighbors.map(n => n.id));
        let triangles = 0;
        for (const nb of node.neighbors)
            for (const nnb of nb.neighbors)
                if (neighborSet.has(nnb.id) && nnb.id !== node.id) triangles++;
        // triangles / k(k-1) — normalisation sur le nombre max possible
        total += triangles / (k * (k - 1));
    }
}
```

**Impact sur la propagation :**

| Valeur de $C$         | Structure                       | Comportement de la rumeur                               |
| --------------------- | ------------------------------- | ------------------------------------------------------- |
| $C \approx 0$         | Réseau aléatoire (Erdős-Rényi)  | Propagation homogène et prévisible                      |
| $C \approx 0.4{-}0.6$ | Structure mixte                 | Propagation équilibrée, quelques clusters               |
| $C \approx 0.8{-}1.0$ | Réseau en cliques (communautés) | Explosion intra-groupe, blocage aux ponts inter-groupes |

> Un $C$ élevé produit le phénomène de **chambre d'écho** : la rumeur envahit très rapidement un groupe fermé mais peine à franchir les rares connexions qui le relient au reste du réseau.

---

## 4. Flux complet d'un tick de simulation

Voici exactement ce qui se passe lors de chaque tick, dans l'ordre chronologique :

```
┌──────────────────────────────────────────────────────────────────────┐
│  PHASE 1 — Transmission  (Ignorant → Spreader)                       │
│                                                                      │
│  Pour chaque nœud Spreader S avec belief_S > 30% :                  │
│    Pour chaque voisin Ignorant I :                                   │
│      ① Calcule β = crédibilité × (bS/100) × min(1, influence/10)    │
│      ② Tirage aléatoire r ∈ [0, 1]                                  │
│         r < β ?                                                      │
│           OUI → Deffuant : belief_I += 0.5 × (belief_S − belief_I)  │
│                 belief_I ≥ 50% ? → ajoute I dans toSpread           │
│                 Déclenche l'animation visuelle (onde + particule)    │
│           NON → échec de transmission (enregistré sur l'arête)      │
│    Pour chaque voisin Spreader ou Stifler :                          │
│      → marque contactedInformed = true                               │
│    Si contactedInformed : tirage < γ=0.15 → ajoute S dans toStifle  │
│                                                                      │
├──────────────────────────────────────────────────────────────────────┤
│  PHASE 2 — Oubli  (Stifler → Ignorant)                              │
│                                                                      │
│  Pour chaque Stifler R :                                             │
│    ε_r = 0.01 × (1 − belief_R / 100)                               │
│    Tirage < ε_r ? → ajoute R dans toForget                          │
│                                                                      │
├──────────────────────────────────────────────────────────────────────┤
│  PHASE 3 — Application simultanée  (atomique)                        │
│                                                                      │
│  toSpread → .spread(tick)   Ignorant devient Spreader                │
│  toStifle → .stifle()       Spreader devient Stifler (si pas dans   │
│                              toSpread — priorité à la transmission)  │
│  toForget → .forget()       Stifler redevient Ignorant (−20 belief) │
│                                                                      │
├──────────────────────────────────────────────────────────────────────┤
│  PHASE 4 — Sauvegarde des statistiques                               │
│                                                                      │
│  statsHistory.push({ tick, ignorant, spreader, stifler, avgBelief })│
│  tickCount++                                                         │
│  Si plus aucun Spreader → simulation.running = false                 │
└──────────────────────────────────────────────────────────────────────┘
```

> **Principe d'atomicité :** les changements d'état sont collectés dans des ensembles (`Set`) et appliqués **en une seule fois** à la fin. Cela garantit que les décisions prises pendant la phase 1 sont basées sur l'état au **début** du tick — évitant qu'un nœud fraîchement infecté propage dans le même tick où il l'a été.

---

## 5. Architecture technique

### Choix technologique

RumeurScope est développé en **JavaScript vanilla pur**, sans aucun framework ni bundler. Ce choix est délibéré :

- **Transparence mathématique :** le code de simulation reflète directement les équations, sans abstraction supplémentaire
- **Zéro dépendance :** ouvrir `index.html` dans un navigateur = application fonctionnelle
- **Performance :** rendu Canvas 2D natif à 60 fps, boucle via `requestAnimationFrame`
- **Lisibilité pédagogique :** une personne lisant le code peut tracer directement le chemin de n'importe quelle formule jusqu'à son affichage

### Séparation stricte des couches (layered architecture)

```
┌─────────────────────────────────────────────────────────────────┐
│  VIEW     index.html + styles/style.css                         │  Présentation pure
├─────────────────────────────────────────────────────────────────┤
│  UI       ui/ui.js                                              │  Événements DOM, contrôles
├─────────────────────────────────────────────────────────────────┤
│  RENDER   render/Renderer.js                                    │  Canvas 2D, effets visuels
├─────────────────────────────────────────────────────────────────┤
│  SIM      core/Simulation.js                                    │  Orchestration des ticks
│  MATH     core/MathModel.js                                     │  Toutes les formules
│  ENTITY   core/Node.js + core/Edge.js                          │  Données des entités
├─────────────────────────────────────────────────────────────────┤
│  DATA     data/Scenarios.js                                     │  Configurations statiques
├─────────────────────────────────────────────────────────────────┤
│  ENTRY    main.js                                               │  Init + boucle animation
└─────────────────────────────────────────────────────────────────┘
```

**Règle invariante :** chaque couche ne connaît que les couches en-dessous d'elle. `MathModel` n'a aucune connaissance du DOM. `UI` ne fait jamais de calcul mathématique. `Simulation` ne touche jamais au Canvas.

### Boucle d'animation découplée

```js
// main.js — deux fréquences indépendantes
_animate(currentTime) {
    requestAnimationFrame(t => this._animate(t));  // 60 fps — rendu visuel

    // Tick de simulation toutes les N ms (indépendant du rendu)
    if (this.simulation.running) {
        const now = performance.now();
        if (now - this.lastTickTime >= this.tickInterval) {
            this.simulation.tick();     // calcul mathématique
            this.lastTickTime = now;
        }
    }

    this.ui.update();                  // mise à jour DOM (stats, courbes)
    this.renderer.render(hoverNode);   // dessin Canvas (ondes, particules, nœuds)
}
```

La **fréquence de rendu** (~60 fps) est totalement découplée de la **fréquence de simulation** (1 tick toutes les N ms). Les animations visuelles (ondes, particules) sont fluides indépendamment du rythme des ticks.

---

## 6. Structure des fichiers

```
PROJET/
│
├── index.html              # Interface complète + popups Guide et Maths
├── main.js                 # Point d'entrée, initialisation, boucle d'animation
│
├── core/
│   ├── Node.js             # Entité individu : état DK, conviction, profil
│   ├── Edge.js             # Lien social : type, poids, statistiques d'interaction
│   ├── MathModel.js        # Toutes les formules : β, γ, ε, Deffuant, R_eff, Watts-Strogatz
│   └── Simulation.js       # Orchestration des ticks, construction des graphes, reset
│
├── data/
│   └── Scenarios.js        # 8 scénarios prédéfinis (objets de configuration statiques)
│
├── render/
│   └── Renderer.js         # Rendu Canvas 2D : nœuds, arêtes, ondes, particules, tooltips
│
├── ui/
│   └── ui.js               # Événements DOM, sliders, boutons, stats header, courbes DK
│
└── styles/
    └── style.css           # Design sombre, responsive, animations CSS, composants UI
```

### Responsabilités de chaque fichier

| Fichier         | Ce qu'il fait                            | Ce qu'il ne fait jamais        |
| --------------- | ---------------------------------------- | ------------------------------ |
| `MathModel.js`  | Calcule toutes les formules              | Aucun accès DOM ou Canvas      |
| `Simulation.js` | Orchestre les ticks, construit le graphe | Aucun calcul de formule direct |
| `Node.js`       | Gère l'état individuel d'un nœud         | Aucun rendu, aucune math       |
| `Edge.js`       | Gère le lien entre deux nœuds            | Aucun rendu, aucune math       |
| `Renderer.js`   | Dessine sur le Canvas                    | Aucune logique de simulation   |
| `ui.js`         | Gère les interactions utilisateur        | Aucune logique scientifique    |
| `main.js`       | Câble tous les modules ensemble          | Aucune logique métier          |

---

## 7. Scénarios prédéfinis

| Scénario        | Nœuds | Structure   | Profils           | Densité | Comportement attendu                                  |
| --------------- | ----- | ----------- | ----------------- | ------- | ----------------------------------------------------- |
| 📊 Normal       | 30    | Aléatoire   | Mixte             | 0.15    | Propagation équilibrée, scénario de référence         |
| ⭐ Influenceurs | 30    | Dense       | Tous influenceurs | 0.70    | Cascade explosive, R_eff très élevé dès le début      |
| 🏝️ Isolés       | 40    | Aléatoire   | Tous isolés       | 0.10    | Propagation lente, clusters isolés, oubli fréquent    |
| 🏘️ Communautés  | 40    | Communautés | Mixte             | 0.60    | Flambée intra-groupe, transmission lente inter-groupe |
| 🏘️ Village      | 20    | Dense       | Mixte             | 0.80    | Propagation quasi-totale et rapide, saturation rapide |
| 🏙️ Grande ville | 70    | Aléatoire   | Mixte             | 0.08    | Propagation lente et partielle, courbe S(t) plate     |
| 👑 Élite        | 40    | Communautés | Tous influenceurs | 0.60    | Ultra-rapide intra-communauté, R_eff très variable    |
| 🔥 Épidémie     | 35    | Dense       | Mixte             | 0.85    | R_eff maximal, saturation totale en peu de ticks      |

Chaque scénario représente une **situation sociale réelle** : village fermé, grande métropole anonyme, réseau d'influenceurs, communautés sectorielles, etc.

---

## 8. Lancer le projet

### Option 1 — Ouverture directe (recommandée pour démonstration)

```bash
# Linux
xdg-open index.html

# macOS
open index.html

# Windows
start index.html
```

### Option 2 — Serveur local (évite les restrictions CORS)

```bash
python3 -m http.server 8080
# Puis ouvrir : http://localhost:8080
```

**Aucune installation requise.** Pas de `npm install`, pas de build step, pas de configuration.

**Compatibilité navigateurs :** Chrome 90+, Firefox 88+, Safari 14+, Edge 90+.

---

## 9. Référence des contrôles

### Barre de contrôles principale

| Contrôle          | Action                                                     | Raccourci |
| ----------------- | ---------------------------------------------------------- | --------- |
| **PLAY / PAUSE**  | Lance ou suspend la simulation                             | `Espace`  |
| **Reset**         | Réinitialise tous les nœuds à Ignorant                     | `R`       |
| **Nouveau**       | Génère un réseau entièrement nouveau + reset automatique   | `N`       |
| **⛶**             | Active/désactive le plein écran                            | —         |
| **Nœuds (10–70)** | Nombre d'individus dans le réseau                          | —         |
| **Vitesse**       | Lent (3.5s/tick) · Normal (1.8s/tick) · Rapide (0.7s/tick) | —         |
| **Guide**         | Ouvre l'aide visuelle complète                             | `G`       |
| **Maths**         | Ouvre les formules + courbes I(t)/S(t)/R(t) en temps réel  | `M`       |
| `Échap`           | Ferme toute popup ouverte                                  | —         |

### Mode personnalisé (bouton ⚙ Personnalisé)

| Paramètre        | Options                         | Effet mathématique                                             |
| ---------------- | ------------------------------- | -------------------------------------------------------------- |
| **Profil**       | Influencer · Mixte · Isolé      | Modifie $f_{\text{profil}}$ pour tous les nœuds                |
| **Structure**    | Aléatoire · Dense · Communautés | Change la topologie du graphe et le coefficient $C$            |
| **Densité**      | 0.05 → 0.50                     | Probabilité de connexion entre deux nœuds                      |
| **Nœuds**        | 10 → 70                         | Nombre d'individus dans le réseau                              |
| **Liens**        | Faible · Mixte · Ami · Famille  | Change le poids $w$ de toutes les arêtes                       |
| **Crédibilité**  | 0.10 → 1.00                     | Multiplie directement $\beta$ — force intrinsèque de la rumeur |
| **Patient zéro** | Bouton aléatoire ou clic direct | Désigne le premier Spreader                                    |

### Interactions canvas

- **Clic sur un nœud** → désigne ce nœud comme patient zéro, réinitialise et relance automatiquement
- **Survol d'un nœud** → tooltip avec profil et conviction exacte
- **Clic dans le vide** → aucun effet

---

## 10. Paramètres clés

| Paramètre                    | Symbole            | Valeur par défaut | Rôle dans le modèle                                |
| ---------------------------- | ------------------ | ----------------- | -------------------------------------------------- |
| Crédibilité                  | —                  | 0.5               | Facteur multiplicatif global de $\beta$            |
| Taux de stifling             | $\gamma$           | 0.15              | Probabilité de découragement par tick              |
| Taux d'oubli de base         | $\varepsilon$      | 0.01              | Probabilité d'oubli de base par tick               |
| Convergence opinions         | $\mu$              | 0.5               | Taux de convergence Deffuant                       |
| Seuil minimal de propagation | —                  | 30%               | Conviction minimale pour qu'un Spreader propage    |
| Seuil de basculement         | —                  | 50%               | Conviction à laquelle un Ignorant devient Spreader |
| Intervalle tick (Normal)     | —                  | 1 800 ms          | Durée d'un tick en mode Normal                     |
| Bonus réceptivité isolé      | $b_{\text{isolé}}$ | +0.25             | Supplément de susceptibilité pour les nœuds isolés |
| Pénalité d'oubli             | —                  | −20 pts           | Réduction de conviction lors d'un oubli            |

---

## 11. Références bibliographiques

- **Daley, D.J. & Kendall, D.G.** (1965). _Stochastic Rumours_. Journal of the Institute of Mathematics and its Applications, 1(1), 42–55.
  → Modèle fondateur Ignorant/Spreader/Stifler avec mécanisme de saturation sociale.

- **Deffuant, G., Neau, D., Amblard, F. & Weisbuch, G.** (2000). _Mixing Beliefs Among Interacting Agents_. Advances in Complex Systems, 3(1-4), 87–98.
  → Modèle de convergence des opinions par contacts successifs (μ = 0.5).

- **Watts, D.J. & Strogatz, S.H.** (1998). _Collective dynamics of 'small-world' networks_. Nature, 393, 440–442.
  → Définition et calcul du coefficient de clustering pour les réseaux complexes.

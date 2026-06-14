class Simulation {
    constructor(nodes = [], edges = []) {
        this.nodes = nodes;
        this.edges = edges;

        this.tickCount    = 0;
        this.running      = false;

        this.credibility    = 0.5;   // Crédibilité de la rumeur, multiplie β (0 → 1)
        this.stiflingRate   = 0.15;  // γ : probabilité de découragement par tick
        this.forgettingRate = 0.01;  // ε : probabilité d'oubli par tick (Stifler → Ignorant)

        this.statsHistory = []; // Une entrée par tick — utilisé pour R_eff et les courbes

        this.onInfection = null; // Callback visuel déclenché à chaque transmission réussie
    }

    // Avance la simulation d'un pas selon la logique Daley-Kendall
    tick() {
        if (!this.running) return;
        if (this.isFinished()) {
            this.running = false;
            return;
        }

        const toSpread = new Set(); // Ignorants qui passent Spreader ce tick
        const toStifle = new Set(); // Spreaders qui passent Stifler ce tick
        const toForget = new Set(); // Stiflers qui repassent Ignorant ce tick

        for (const node of this.nodes) {
            if (!node.isSpreader() || !node.canPropagate()) continue;

            let contactedInformed = false;

            for (const neighbor of node.neighbors) {
                const edge = this.findEdge(node, neighbor);
                if (!edge) continue;

                if (neighbor.isIgnorant()) {
                    const p = MathModel.transmissionProbability(node, neighbor, edge, this.credibility);
                    if (Math.random() < p) {
                        // Deffuant : conviction de l'Ignorant converge vers celle du Spreader
                        neighbor.belief = MathModel.beliefUpdate(
                            neighbor.belief,
                            MathModel.deffuantDelta(node.belief, neighbor.belief)
                        );
                        edge.recordInteraction(true);
                        if (this.onInfection) this.onInfection(node, neighbor, p);
                        if (neighbor.belief >= 50) toSpread.add(neighbor);
                    } else {
                        edge.recordInteraction(false);
                    }
                } else if (neighbor.isSpreader() || neighbor.isStifler()) {
                    contactedInformed = true;
                }
            }

            if (contactedInformed && Math.random() < MathModel.stiflingProbability(this.stiflingRate)) {
                toStifle.add(node);
            }
        }

        for (const node of this.nodes) {
            if (node.isStifler() && Math.random() < MathModel.forgettingProbability(node, this.forgettingRate)) {
                toForget.add(node);
            }
        }

        // Applique tous les changements en même temps pour éviter les effets de cascade dans le même tick
        for (const n of toSpread) n.spread(this.tickCount);
        for (const n of toStifle) if (!toSpread.has(n)) n.stifle();
        for (const n of toForget) n.forget();

        this._saveStats();
        this.tickCount++;
    }

    // La simulation est terminée quand il n'y a plus aucun Spreader actif
    isFinished() {
        return !this.nodes.some(n => n.isSpreader());
    }

    _saveStats() {
        const stats = this.computeStats();
        this.statsHistory.push({
            tick:      this.tickCount,
            ignorant:  stats.ignorant,
            spreader:  stats.spreader,
            stifler:   stats.stifler,
            avgBelief: stats.avgBelief
        });
    }

    computeStats() {
        let ignorant = 0, spreader = 0, stifler = 0, totalBelief = 0;
        for (const n of this.nodes) {
            totalBelief += n.belief;
            if (n.isIgnorant())      ignorant++;
            else if (n.isSpreader()) spreader++;
            else if (n.isStifler())  stifler++;
        }
        const N = this.nodes.length || 1;
        return { tick: this.tickCount, ignorant, spreader, stifler, avgBelief: totalBelief / N };
    }

    // Choisit aléatoirement un ou plusieurs nœuds comme patient(s) zéro
    seedInitialSpreader(count = 1) {
        for (const n of this.nodes) n.reset();
        const shuffled = [...this.nodes];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        for (let i = 0; i < Math.min(count, shuffled.length); i++) {
            shuffled[i].spread(0);
            shuffled[i].belief = 50 + Math.random() * 30;
        }
    }

    reset() {
        this.tickCount    = 0;
        this.running      = false;
        this.statsHistory = [];
        for (const n of this.nodes) n.reset();
        for (const e of this.edges) e.resetStats();
    }

    findEdge(a, b) {
        return this.edges.find(e =>
            (e.source === a && e.target === b) ||
            (e.source === b && e.target === a)
        );
    }

    findNearestNode(x, y, radius) {
        let minDist = radius, nearest = null;
        for (const node of this.nodes) {
            const dist = Math.hypot(node.x - x, node.y - y);
            if (dist < minDist) { minDist = dist; nearest = node; }
        }
        return nearest;
    }

    assignProfiles(mode) {
        for (const node of this.nodes) {
            if (mode === 'mixed') {
                const r = Math.random();
                node.profile = r < 0.2 ? 'influencer' : r < 0.4 ? 'isolated' : 'normal';
            } else {
                node.profile = mode === 'influencer' ? 'influencer'
                             : mode === 'isolated'   ? 'isolated'
                             :                         'normal';
            }
        }
    }

    buildGraph(structure) {
        if (structure === 'dense')     return this._buildDense();
        if (structure === 'random')    return this._buildRandom();
        if (structure === 'community') return this._buildCommunity();
    }

    _resetGraphLinks() {
        for (const node of this.nodes) {
            node.neighbors   = [];
            node.neighborIds = new Set();
        }
    }

    _buildRandom(density = 0.15) {
        this.edges = [];
        this._resetGraphLinks();
        const n = this.nodes.length;
        for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++)
                if (Math.random() < density) {
                    const a = this.nodes[i], b = this.nodes[j];
                    const edge = new Edge(a, b, Edge.TYPES.WEAK);
                    this.edges.push(edge);
                    a.addNeighbor(b); b.addNeighbor(a);
                }
    }

    // Connecte tous les nœuds entre eux avec un mélange de liens Ami (70%) et Faible (30%)
    _buildDense() {
        this.edges = [];
        this._resetGraphLinks();
        const n = this.nodes.length;
        for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++) {
                const a    = this.nodes[i], b = this.nodes[j];
                const type = Math.random() < 0.7 ? Edge.TYPES.FRIEND : Edge.TYPES.WEAK;
                const edge = new Edge(a, b, type);
                this.edges.push(edge);
                a.addNeighbor(b); b.addNeighbor(a);
            }
    }

    // Variante de _buildDense qui respecte une densité cible plutôt que de connecter tous les nœuds
    _buildDenseWithDensity(density = 0.7) {
        this.edges = [];
        this._resetGraphLinks();
        const n = this.nodes.length;
        const allPairs = [];
        for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++)
                allPairs.push([i, j]);
        for (let i = allPairs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [allPairs[i], allPairs[j]] = [allPairs[j], allPairs[i]];
        }
        const target = Math.floor(allPairs.length * density);
        for (let k = 0; k < target; k++) {
            const [i, j] = allPairs[k];
            const a    = this.nodes[i], b = this.nodes[j];
            const type = Math.random() < 0.7 ? Edge.TYPES.FRIEND : Edge.TYPES.WEAK;
            const edge = new Edge(a, b, type);
            this.edges.push(edge);
            a.addNeighbor(b); b.addNeighbor(a);
        }
    }

    _buildDenseWithLinkType(linkType) {
        this.edges = [];
        this._resetGraphLinks();
        const n        = this.nodes.length;
        const edgeType = Edge.TYPES[linkType?.toUpperCase()] ?? Edge.TYPES.FRIEND;
        for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++) {
                const a = this.nodes[i], b = this.nodes[j];
                const edge = new Edge(a, b, edgeType);
                this.edges.push(edge);
                a.addNeighbor(b); b.addNeighbor(a);
            }
    }

    _buildRandomWithLinkType(linkType, density = 0.15) {
        this.edges = [];
        this._resetGraphLinks();
        const n        = this.nodes.length;
        const edgeType = Edge.TYPES[linkType?.toUpperCase()] ?? Edge.TYPES.WEAK;
        for (let i = 0; i < n; i++)
            for (let j = i + 1; j < n; j++)
                if (Math.random() < density) {
                    const a = this.nodes[i], b = this.nodes[j];
                    const edge = new Edge(a, b, edgeType);
                    this.edges.push(edge);
                    a.addNeighbor(b); b.addNeighbor(a);
                }
    }

    // Crée des communautés denses (60% intra-cluster) avec peu de ponts inter-groupes (5%)
    _buildCommunity(clusterSize = 10, interProb = 0.05) {
        this.edges = [];
        this._resetGraphLinks();
        const n = this.nodes.length;
        for (let i = 0; i < n; i++) {
            const clusterA = Math.floor(i / clusterSize);
            for (let j = i + 1; j < n; j++) {
                const clusterB    = Math.floor(j / clusterSize);
                const a           = this.nodes[i], b = this.nodes[j];
                const sameCluster = clusterA === clusterB;
                if (sameCluster ? Math.random() < 0.6 : Math.random() < interProb) {
                    const edge = new Edge(a, b, sameCluster ? Edge.TYPES.FRIEND : Edge.TYPES.WEAK);
                    this.edges.push(edge);
                    a.addNeighbor(b); b.addNeighbor(a);
                }
            }
        }
    }

    _buildCommunityWithLinkType(linkType, clusterSize = 10, interProb = 0.05) {
        this.edges = [];
        this._resetGraphLinks();
        const n        = this.nodes.length;
        const edgeType = Edge.TYPES[linkType?.toUpperCase()] ?? Edge.TYPES.FRIEND;
        for (let i = 0; i < n; i++) {
            const clusterA = Math.floor(i / clusterSize);
            for (let j = i + 1; j < n; j++) {
                const clusterB    = Math.floor(j / clusterSize);
                const a           = this.nodes[i], b = this.nodes[j];
                const sameCluster = clusterA === clusterB;
                if (sameCluster ? Math.random() < 0.6 : Math.random() < interProb) {
                    const edge = new Edge(a, b, sameCluster ? edgeType : Edge.TYPES.WEAK);
                    this.edges.push(edge);
                    a.addNeighbor(b); b.addNeighbor(a);
                }
            }
        }
    }
}

window.Simulation = Simulation;

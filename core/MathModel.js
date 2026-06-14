class MathModel {

    // Réceptivité d'un Ignorant : diminue quand il croit déjà (les isolés ont +25% de bonus)
    static susceptibility(node) {
        const base        = 1 - node.belief / 100;
        const profileBoost = node.profile === 'isolated' ? 0.25 : 0;
        return Math.max(0, Math.min(1, base + profileBoost));
    }

    // Probabilité qu'un Spreader convainque un voisin Ignorant — paramètre β du modèle DK
    static transmissionProbability(spreader, ignorant, edge, credibility = 0.5) {
        const beliefFactor  = spreader.belief / 100;
        const profileFactor = { influencer: 2.5, normal: 1.0, isolated: 0.4 }[spreader.profile] ?? 1.0;
        const beliefBoost   = 1 + spreader.belief / 100;
        const influence     = spreader.getDegree() * profileFactor * beliefBoost * edge.weight * this.susceptibility(ignorant);
        return Math.min(1, Math.max(0.01, credibility * beliefFactor * Math.min(1, influence / 10)));
    }

    // Probabilité qu'un Spreader se décourage après avoir contacté un nœud déjà informé — γ du modèle DK
    static stiflingProbability(stiflingRate = 0.15) {
        return stiflingRate;
    }

    // Probabilité qu'un Stifler oublie la rumeur : une forte conviction ralentit l'oubli — ε du modèle DK
    static forgettingProbability(stifler, forgettingRate = 0.01) {
        return forgettingRate * (1 - stifler.belief / 100);
    }

    // Variation de conviction lors d'un contact réussi : convergence progressive vers le Spreader (Deffuant, μ=0.5)
    static deffuantDelta(senderBelief, receiverBelief, mu = 0.5) {
        return mu * (senderBelief - receiverBelief);
    }

    static beliefUpdate(current, delta) {
        return Math.max(0, Math.min(100, current + delta));
    }

    // R_eff = nouveaux Spreaders ce tick / Spreaders actifs au tick précédent (disponible dès le 2e tick)
    static effectiveReproductionNumber(statsHistory) {
        if (!statsHistory || statsHistory.length < 2) return null;
        const curr = statsHistory[statsHistory.length - 1];
        const prev = statsHistory[statsHistory.length - 2];
        const newSpreaders = Math.max(0,
            (curr.spreader - prev.spreader) + Math.max(0, curr.stifler - prev.stifler)
        );
        return prev.spreader > 0 ? newSpreaders / prev.spreader : 0;
    }

    // Coefficient de clustering Watts-Strogatz : proportion de triangles réels sur triangles possibles
    static clusteringCoefficient(nodes) {
        if (!nodes.length) return 0;
        let total = 0, counted = 0;
        for (const node of nodes) {
            const k = node.getDegree();
            if (k < 2) continue;
            const neighborSet = new Set(node.neighbors.map(n => n.id));
            let triangles = 0;
            for (const nb of node.neighbors)
                for (const nnb of nb.neighbors)
                    if (neighborSet.has(nnb.id) && nnb.id !== node.id) triangles++;
            total += triangles / (k * (k - 1));
            counted++;
        }
        return counted === 0 ? 0 : total / counted;
    }
}

window.MathModel = MathModel;

class Scenarios {
    static normal() {
        return {
            name: "normal",
            initialInfected: 1,
            structure: "random",
            nodeProfiles: "mixed",
            customNodeCount: 30,
            customDensity: 0.15,
            description: "Réseau social normal"
        };
    }

    static influencerWorld() {
        return {
            name: "influencerWorld",
            initialInfected: 1,
            structure: "dense",
            nodeProfiles: "influencer",
            customNodeCount: 30,
            customDensity: 0.7,
            description: "⭐ Monde Influencer - Propagation foudroyante"
        };
    }

    static isolatedWorld() {
        return {
            name: "isolatedWorld",
            initialInfected: 1,
            structure: "random",
            nodeProfiles: "isolated",
            customNodeCount: 40,
            customDensity: 0.1,
            description: "🏝️ Tous isolés - Propagation très lente"
        };
    }

    static communities() {
        return {
            name: "communities",
            initialInfected: 1,
            structure: "community",
            nodeProfiles: "mixed",
            customNodeCount: 40,
            customDensity: 0.6,
            description: "🏘️ Communautés - Rapide intra-groupe"
        };
    }

    static smallVillage() {
        return {
            name: "smallVillage",
            initialInfected: 1,
            structure: "dense",
            nodeProfiles: "mixed",
            customNodeCount: 20,
            customDensity: 0.8,
            description: "🏘️ Petit village (20 hab) - Très rapide"
        };
    }

    static bigCity() {
        return {
            name: "bigCity",
            initialInfected: 1,
            structure: "random",
            nodeProfiles: "mixed",
            customNodeCount: 70,
            customDensity: 0.08,
            description: "🏙️ Grande ville (70 hab) - Très lent"
        };
    }

    static eliteCommunities() {
        return {
            name: "eliteCommunities",
            initialInfected: 1,
            structure: "community",
            nodeProfiles: "influencer",
            customNodeCount: 40,
            customDensity: 0.6,
            description: "👑 Élite en communautés - Ultra-rapide intra"
        };
    }

    static localEpidemic() {
        return {
            name: "localEpidemic",
            initialInfected: 1,
            structure: "dense",
            nodeProfiles: "mixed",
            customNodeCount: 35,
            customDensity: 0.85,
            description: "🔥 Épidémie locale - Explosif"
        };
    }

    static list() {
        this.init();
        return this._cache;
    }

    static init() {
        if (this._cache) return;
        this._cache = [
            this.normal(),
            this.influencerWorld(),
            this.isolatedWorld(),
            this.communities(),
            this.smallVillage(),
            this.bigCity(),
            this.eliteCommunities(),
            this.localEpidemic()
        ];
    }

    static get(name) {
        const scenario = this.list().find(s => s.name === name);
        return scenario ?? null;
    }
}

window.Scenarios = Scenarios;

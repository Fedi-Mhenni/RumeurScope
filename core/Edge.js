class Edge {
    static TYPES = {
        UNKNOWN: 'unknown',
        WEAK:    'weak',
        FRIEND:  'friend',
        FAMILY:  'family'
    };

    constructor(source, target, type = Edge.TYPES.WEAK) {
        this.source = source;
        this.target = target;
        this.type   = type;
        this.weight = this._computeWeight(type);
        this.interactionCount = 0;
        this.successCount     = 0;
    }

    // Associe un poids numérique à chaque type de lien social
    _computeWeight(type) {
        const map = { unknown: 0.2, weak: 0.5, friend: 0.8, family: 1.0 };
        return map[type] ?? map.weak;
    }

    getOther(node) {
        return node === this.source ? this.target : this.source;
    }

    // Enregistre une tentative de transmission sur ce lien (succès ou échec)
    recordInteraction(success = false) {
        this.interactionCount++;
        if (success) this.successCount++;
    }

    getSuccessRate() {
        return this.interactionCount === 0 ? 0 : this.successCount / this.interactionCount;
    }

    resetStats() {
        this.interactionCount = 0;
        this.successCount     = 0;
    }
}

window.Edge = Edge;

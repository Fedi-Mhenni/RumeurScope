class Node {
    static STATES = {
        IGNORANT: 'ignorant',
        SPREADER:  'spreader',
        STIFLER:   'stifler'
    };

    constructor(id, x = 0, y = 0, profile = 'normal') {
        this.id         = id;
        this.x          = x;
        this.y          = y;
        this.belief     = 0;
        this.profile    = profile;
        this.state      = Node.STATES.IGNORANT;
        this.spreadTime = null;
        this.neighbors   = [];
        this.neighborIds = new Set();
    }

    addNeighbor(node) {
        if (this.neighborIds.has(node.id)) return;
        this.neighbors.push(node);
        this.neighborIds.add(node.id);
    }

    getDegree() { return this.neighbors.length; }

    isIgnorant() { return this.state === Node.STATES.IGNORANT; }
    isSpreader() { return this.state === Node.STATES.SPREADER;  }
    isStifler()  { return this.state === Node.STATES.STIFLER;   }

    // Alias utilisé par le Renderer pour colorer les arêtes actives
    isInfected() { return this.isSpreader(); }

    // Un Spreader ne propage que si sa conviction dépasse 30%
    canPropagate() { return this.isSpreader() && this.belief > 30; }

    // Passe en Spreader avec une conviction minimale de 50%
    spread(currentTick) {
        this.state      = Node.STATES.SPREADER;
        this.spreadTime = currentTick;
        this.belief     = Math.max(50, this.belief);
    }

    // Passe en Stifler : découragé après avoir contacté trop de nœuds déjà informés
    stifle() { this.state = Node.STATES.STIFLER; }

    // Oublie la rumeur : redevient Ignorant avec une conviction réduite de 20 points
    forget() {
        this.state  = Node.STATES.IGNORANT;
        this.belief = Math.max(0, this.belief - 20);
    }

    reset() {
        this.state      = Node.STATES.IGNORANT;
        this.belief     = 0;
        this.spreadTime = null;
    }
}

window.Node = Node;

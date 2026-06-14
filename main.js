class MainLoop {
    constructor() {
        this.simulation = null;
        this.renderer   = null;
        this.ui         = null;
        this.animationId  = null;
        this.lastTickTime = 0;
        this.tickInterval = 1800; // ms entre chaque tick (contrôlé par le slider vitesse)

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }

    init() {
        const canvas = document.getElementById('networkCanvas');
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
            setTimeout(() => this.init(), 50);
            return;
        }

        const nodes = this._generateNodes(30, rect.width, rect.height);

        this.simulation = new Simulation(nodes, []);
        this.simulation.buildGraph('dense');
        this.simulation.assignProfiles('mixed');
        this.simulation.seedInitialSpreader(1);

        // Effets visuels à chaque nouvelle transmission réussie
        this.simulation.onInfection = (source, target, intensity) => {
            if (this.renderer) {
                this.renderer.addPropagationWave(target.x, target.y, intensity, source.profile);
                this.renderer.addPropagationParticle(source, target, intensity);
            }
        };

        this.renderer = new Renderer(canvas, this.simulation);
        this.ui       = new UI(this.simulation, this.renderer, this);
        this.ui.init();

        this.renderer.resize();

        window.addEventListener('resize', () => {
            if (this.renderer) {
                this.renderer.resize();
                this._relayoutNodes();
            }
        });

        this._animate();
        this._setupKeyboardShortcuts();

        console.log('✅ RumeurScope DK initialisé');
    }

    _generateNodes(count, width, height) {
        const nodes  = [];
        const margin = 80;
        const safeW  = width  || window.innerWidth;
        const safeH  = height || window.innerHeight;
        for (let i = 0; i < count; i++) {
            const x = margin + Math.random() * (safeW - margin * 2);
            const y = margin + Math.random() * (safeH - margin * 2);
            nodes.push(new Node(i, x, y, 'normal'));
        }
        return nodes;
    }

    _relayoutNodes() {
        if (!this.renderer) return;
        const margin = 80;
        for (const node of this.simulation.nodes) {
            node.x = margin + Math.random() * (this.renderer.width  - margin * 2);
            node.y = margin + Math.random() * (this.renderer.height - margin * 2);
        }
    }

    _animate(currentTime = 0) {
        this.animationId = requestAnimationFrame((t) => this._animate(t));

        if (this.simulation && this.simulation.running) {
            const now = performance.now();
            if (!this.lastTickTime) this.lastTickTime = now;
            if (now - this.lastTickTime >= this.tickInterval) {
                this.simulation.tick();
                this.lastTickTime = now;
            }
        }

        if (this.ui) this.ui.update();

        if (this.renderer && this.simulation) {
            const hoverNode = this.ui ? this.ui.getHoverNode() : null;
            this.renderer.render(hoverNode, currentTime);
        }
    }

    _setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            if (e.metaKey || e.ctrlKey) return;
            switch (e.key) {
                case ' ':
                    e.preventDefault();
                    document.getElementById('playPauseBtn')?.click();
                    break;
                case 'r': case 'R':
                    document.getElementById('resetBtn')?.click();
                    break;
                case 'n': case 'N':
                    document.getElementById('newNetworkBtn')?.click();
                    break;
                case 'g': case 'G':
                    document.getElementById('guideBtn')?.click();
                    break;
                case 'm': case 'M':
                    document.getElementById('mathsBtn')?.click();
                    break;
                case 'Escape':
                    document.querySelectorAll('.popup:not(.hidden) .popup-close')
                        .forEach(btn => btn.click());
                    break;
            }
        });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.app = new MainLoop();
});

class Renderer {
    constructor(canvas, simulation) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.simulation = simulation;
        this.dpr = window.devicePixelRatio || 1;

        this.propagationWaves = [];
        this.particles = [];

        this.colors = {
            ignorant: '#d7e7ff',
            spreader: '#ff4b5c',
            stifler:  '#4df3c4',
            edge: 'rgba(116, 145, 190, 0.25)',
            edgeInfected: 'rgba(255, 75, 92, 0.4)'
        };

        this.resize();

        console.log(`Renderer initialisé: ${this.width} x ${this.height}`);
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();

        if (rect.width === 0 || rect.height === 0) {
            console.warn('Canvas a des dimensions nulles, réessayer dans 50ms');
            setTimeout(() => this.resize(), 50);
            return;
        }

        this.canvas.width = rect.width * this.dpr;
        this.canvas.height = rect.height * this.dpr;
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(this.dpr, this.dpr);
        this.width = rect.width;
        this.height = rect.height;

        console.log(`Canvas redimensionné: ${this.width} x ${this.height}`);
    }

    addPropagationParticle(source, target, intensity = 1) {
        if (target.isInfected()) return;

        let speed = 0.05;
        let color = '#ff4b5c';
        let size = 4;

        if (source.profile === 'influencer') {
            speed = 0.08;
            size = 6;
            color = '#ff8888';
        } else if (source.profile === 'isolated') {
            speed = 0.03;
            size = 3;
            color = '#cc3344';
        }

        if (this.particles.length >= 3) return;
        if (target.isInfected()) return;

        const existing = this.particles.find(p =>
            p.sourceX === source.x &&
            p.sourceY === source.y &&
            p.targetX === target.x &&
            p.targetY === target.y
        );

        if (existing) return;

        this.particles.push({
            sourceX: source.x,
            sourceY: source.y,
            targetX: target.x,
            targetY: target.y,
            progress: 0,
            speed,
            size,
            color,
            intensity
        });
    }

    addPropagationWave(x, y, intensity = 1, profile = 'normal') {
        let color = '#ff4b5c';
        let maxRadius = 50;

        if (profile === 'influencer') {
            maxRadius = 80;
            color = '#ff6680';
        } else if (profile === 'isolated') {
            maxRadius = 30;
            color = '#cc3344';
        }

        this.propagationWaves.push({
            x,
            y,
            radius: 5,
            maxRadius: maxRadius * intensity,
            alpha: 0.8,
            color,
            profile
        });
    }

    _updateParticles() {
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            p.progress += p.speed;

            if (p.progress >= 0.6) {
                this.particles.splice(i, 1);
                i--;
            }
        }
    }

    _updateWaves() {
        for (let i = 0; i < this.propagationWaves.length; i++) {
            const w = this.propagationWaves[i];

            w.radius += 3;
            w.alpha -= 0.02;

            if (w.alpha <= 0 || w.radius >= w.maxRadius) {
                this.propagationWaves.splice(i, 1);
                i--;
            }
        }
    }

    _drawParticles() {
        for (const p of this.particles) {
            const x = p.sourceX + (p.targetX - p.sourceX) * p.progress;
            const y = p.sourceY + (p.targetY - p.sourceY) * p.progress;

            this.ctx.shadowBlur = 12;
            this.ctx.shadowColor = '#ff3366';

            this.ctx.beginPath();
            this.ctx.arc(x, y, p.size, 0, Math.PI * 2);
            this.ctx.fillStyle = p.color;
            this.ctx.fill();

            const trailX =
                p.sourceX +
                (p.targetX - p.sourceX) * Math.max(0, p.progress - 0.1);

            const trailY =
                p.sourceY +
                (p.targetY - p.sourceY) * Math.max(0, p.progress - 0.1);

            this.ctx.beginPath();
            this.ctx.moveTo(trailX, trailY);
            this.ctx.lineTo(x, y);
            this.ctx.strokeStyle = 'rgba(255, 102, 128, 0.6)';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }

        this.ctx.shadowBlur = 0;
    }

    _drawWaves() {
        for (const w of this.propagationWaves) {
            this.ctx.beginPath();
            this.ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
            this.ctx.strokeStyle = `rgba(255, 75, 92, ${w.alpha})`;
            this.ctx.lineWidth = 3;
            this.ctx.stroke();

            this.ctx.beginPath();
            this.ctx.arc(w.x, w.y, w.radius * 0.6, 0, Math.PI * 2);
            this.ctx.strokeStyle = `rgba(255, 200, 100, ${w.alpha * 0.8})`;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            if (w.radius > 10) {
                this.ctx.beginPath();
                this.ctx.arc(w.x, w.y, w.radius - 8, 0, Math.PI * 2);
                this.ctx.fillStyle = `rgba(255, 75, 92, ${w.alpha * 0.3})`;
                this.ctx.fill();
            }
        }
    }

    _drawBackground() {
        const gradient = this.ctx.createRadialGradient(
            this.width * 0.5,
            this.height * 0.5,
            50,
            this.width * 0.5,
            this.height * 0.5,
            Math.max(this.width, this.height)
        );

        gradient.addColorStop(0, '#111826');
        gradient.addColorStop(1, '#05070c');

        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawEdges() {
        for (const edge of this.simulation.edges) {
            const hasInfected =
                edge.source.isInfected() || edge.target.isInfected();

            this.ctx.beginPath();
            this.ctx.moveTo(edge.source.x, edge.source.y);
            this.ctx.lineTo(edge.target.x, edge.target.y);
            this.ctx.strokeStyle = hasInfected
                ? this.colors.edgeInfected
                : this.colors.edge;
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
        }
    }

    _drawNodes(timestamp = 0) {
        for (const node of this.simulation.nodes) {
            let baseRadius = 5;

            if (node.profile === 'influencer') baseRadius = 8;
            else if (node.profile === 'isolated') baseRadius = 3.5;

            let radius = baseRadius;
            const color = this.colors[node.state];

            if (node.isInfected()) {
                const pulse = Math.sin(timestamp / 200) * 1.5;

                radius = baseRadius + 2 + pulse;

                this.ctx.shadowBlur = 15;
                this.ctx.shadowColor = color;
            } else {
                this.ctx.shadowBlur = 5;
                this.ctx.shadowColor = 'rgba(0,0,0,0.3)';
            }

            this.ctx.beginPath();
            this.ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
            this.ctx.fillStyle = color;
            this.ctx.fill();

            if (node.profile === 'influencer') {
                this.ctx.beginPath();
                this.ctx.arc(node.x, node.y, radius + 3, 0, Math.PI * 2);
                this.ctx.strokeStyle = '#ffcc00';
                this.ctx.lineWidth = 2;
                this.ctx.stroke();
            } else if (node.profile === 'isolated') {
                this.ctx.beginPath();
                this.ctx.arc(node.x, node.y, radius + 2, 0, Math.PI * 2);
                this.ctx.strokeStyle = '#8899aa';
                this.ctx.lineWidth = 1.5;
                this.ctx.stroke();
            }

            if (node.belief > 0 && !node.isInfected()) {
                const beliefRadius = radius + 2;

                this.ctx.beginPath();
                this.ctx.arc(
                    node.x,
                    node.y,
                    beliefRadius,
                    0,
                    (node.belief / 100) * Math.PI * 2
                );

                this.ctx.strokeStyle = 'rgba(255,209,102,0.6)';
                this.ctx.lineWidth = 1.5;
                this.ctx.stroke();
            }
        }

        this.ctx.shadowBlur = 0;
    }

    _drawTooltip(hoverNode) {
        if (!hoverNode) return;

        const profileNames = {
            influencer: '⭐ Influencer (x2.5 influence)',
            normal: '🎭 Normal (x1 influence)',
            isolated: '🏝️ Isolé (x0.4 influence, +25% réceptif)'
        };

        this.ctx.font = '11px Inter, sans-serif';
        this.ctx.fillStyle = '#00d4ff';
        this.ctx.shadowBlur = 0;

        const text =
            `${profileNames[hoverNode.profile]} | ` +
            `Croyance: ${Math.round(hoverNode.belief)}%`;

        const textWidth = this.ctx.measureText(text).width;
        const x = hoverNode.x + 12;
        const y = hoverNode.y - 10;

        this.ctx.fillStyle = 'rgba(7, 11, 20, 0.9)';
        this.ctx.fillRect(x - 5, y - 18, textWidth + 10, 22);

        this.ctx.strokeStyle = '#00d4ff';
        this.ctx.lineWidth = 0.5;
        this.ctx.strokeRect(x - 5, y - 18, textWidth + 10, 22);

        this.ctx.fillStyle = '#e8edf5';
        this.ctx.fillText(text, x, y - 5);
    }

    _drawHoverNode(hoverNode) {
        if (!hoverNode) return;

        this.ctx.beginPath();
        this.ctx.arc(hoverNode.x, hoverNode.y, 12, 0, Math.PI * 2);
        this.ctx.strokeStyle = '#00ffff';
        this.ctx.lineWidth = 1.5;
        this.ctx.stroke();
    }

    clearEffects() {
        this.particles = [];
        this.propagationWaves = [];
    }

    render(hoverNode = null, timestamp = 0) {
        if (this.width === 0 || this.height === 0) {
            this.resize();
            return;
        }

        this._updateParticles();
        this._updateWaves();

        this.ctx.clearRect(0, 0, this.width, this.height);

        this._drawBackground();
        this._drawEdges();
        this._drawParticles();
        this._drawWaves();
        this._drawNodes(timestamp);
        this._drawHoverNode(hoverNode);
        this._drawTooltip(hoverNode);
    }
}

window.Renderer = Renderer;
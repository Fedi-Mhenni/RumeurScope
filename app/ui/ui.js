class UI {
    constructor(simulation, renderer, mainLoop) {
        this.simulation = simulation;
        this.renderer   = renderer;
        this.mainLoop   = mainLoop;

        this.playPauseBtn  = document.getElementById('playPauseBtn');
        this.resetBtn      = document.getElementById('resetBtn');
        this.newNetworkBtn = document.getElementById('newNetworkBtn');
        this.fullscreenBtn = document.getElementById('fullscreenBtn');
        this.guideBtn      = document.getElementById('guideBtn');
        this.mathsBtn      = document.getElementById('mathsBtn');
        this.nodesSlider   = document.getElementById('nodesSlider');
        this.nodesValue    = document.getElementById('nodesValue');
        this.canvas        = document.getElementById('networkCanvas');

        // Compteurs DK dans le header
        this.countS   = document.getElementById('countS');   // Ignorant
        this.countI   = document.getElementById('countI');   // Spreader
        this.countR   = document.getElementById('countR');   // Stifler
        this.tickCount = document.getElementById('tickCount');
        this.avgBelief = document.getElementById('avgBelief');

        this.structureBtns = document.querySelectorAll('.structureBtn');
        this.profileBtns   = document.querySelectorAll('.profileBtn');
        this.linkBtns      = document.querySelectorAll('.linkBtn');
        this.scenarioBtns  = document.querySelectorAll('.scenarioBtn');

        this.customModeBtn      = document.getElementById('customModeBtn');
        this.advancedControls   = document.getElementById('advancedControls');
        this.customNodesSlider  = document.getElementById('customNodesSlider');
        this.customNodesValue   = document.getElementById('customNodesValue');
        this.densitySlider      = document.getElementById('densitySlider');
        this.densityValue       = document.getElementById('densityValue');
        this.credibilitySlider  = document.getElementById('credibilitySlider');
        this.credibilityValue   = document.getElementById('credibilityValue');
        this.randomPatientZeroBtn = document.getElementById('randomPatientZeroBtn');

        this.isPlaying        = false;
        this.hoverNode        = null;
        this.currentStructure  = 'dense';
        this.currentProfileMode = 'mixed';
        this.currentNodeCount  = 30;
        this.customModeActive  = false;
        this.customLinkType    = 'mixed';
        this.currentDensity    = 0.15;
        this._lastCurveTick    = -1;
    }

    init() {
        this._bindEvents();
        this._updateUI();
        this._applyStructure('dense');
        this._applyProfiles('mixed');
    }

    // Applique un scénario complet : régénère les nœuds avec le bon nombre, puis reconstruit le réseau
    _applyScenario(scenario) {
        this.currentNodeCount   = Math.min(70, Math.max(10, scenario.customNodeCount ?? this.currentNodeCount));
        this.currentDensity     = scenario.customDensity ?? this.currentDensity;
        this.currentStructure   = scenario.structure;
        this.currentProfileMode = scenario.nodeProfiles;
        this.customLinkType     = 'mixed';

        // _regenerateNetwork utilise currentNodeCount, currentStructure, currentDensity et currentProfileMode
        this._regenerateNetwork();
        this.simulation.seedInitialSpreader(scenario.initialInfected ?? 1);

        this._showTemporaryMessage(`📊 Scénario : ${scenario.description}`, 2500);
    }

    // ─── Événements ───────────────────────────────────────────────────
    _bindEvents() {
        // Toggle panneau de contrôle
        const toggleControlsBtn = document.getElementById('toggleControlsBtn');
        const controls = document.getElementById('controls');
        if (toggleControlsBtn && controls) {
            toggleControlsBtn.addEventListener('click', () => {
                controls.classList.toggle('controls-closed');
                setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
            });
            if (window.innerWidth < 768) controls.classList.add('controls-closed');
        }

        // Play / Pause
        if (this.playPauseBtn) {
            this.playPauseBtn.addEventListener('click', () => {
                this.isPlaying = !this.isPlaying;
                this.simulation.running = this.isPlaying;
                this._updatePlayButton(this.isPlaying);
            });
        }

        // Reset
        if (this.resetBtn) {
            this.resetBtn.addEventListener('click', () => this._fullReset());
        }

        // Nouveau réseau
        if (this.newNetworkBtn) {
            this.newNetworkBtn.addEventListener('click', () => this._regenerateNetwork());
        }

        // Plein écran
        if (this.fullscreenBtn) {
            this.fullscreenBtn.addEventListener('click', () => {
                if (!document.fullscreenElement) {
                    this.canvas.classList.add('fullscreen-canvas');
                    this.canvas.requestFullscreen().catch(() =>
                        this.canvas.classList.remove('fullscreen-canvas')
                    );
                } else {
                    document.exitFullscreen().then(() =>
                        this.canvas.classList.remove('fullscreen-canvas')
                    ).catch(() =>
                        this.canvas.classList.remove('fullscreen-canvas')
                    );
                }
            });
        }
        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement) this.canvas.classList.remove('fullscreen-canvas');
        });

        // Mode personnalisé
        if (this.customModeBtn) {
            this.customModeBtn.addEventListener('click', () => {
                this.customModeActive = !this.customModeActive;
                if (this.customModeActive) {
                    this.advancedControls.style.display = 'flex';
                    this.advancedControls.removeAttribute('aria-hidden');
                    this.customModeBtn.classList.add('active');
                    this.customModeBtn.setAttribute('aria-expanded', 'true');
                } else {
                    this.advancedControls.style.display = 'none';
                    this.advancedControls.setAttribute('aria-hidden', 'true');
                    this.customModeBtn.classList.remove('active');
                    this.customModeBtn.setAttribute('aria-expanded', 'false');
                }
                setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
            });
        }

        // Slider nœuds (principal)
        if (this.nodesSlider && this.nodesValue) {
            this.nodesSlider.addEventListener('input', () => {
                this.currentNodeCount = parseInt(this.nodesSlider.value);
                this.nodesValue.textContent = this.currentNodeCount;
                this._regenerateNetwork();
            });
        }

        // Slider nœuds (mode custom)
        if (this.customNodesSlider) {
            this.customNodesSlider.addEventListener('input', () => {
                const val = parseInt(this.customNodesSlider.value);
                if (this.customNodesValue) this.customNodesValue.textContent = val;
                if (this.customModeActive) {
                    this.currentNodeCount = val;
                    this._regenerateNetwork();
                }
            });
        }

        // Densité
        if (this.densitySlider) {
            this.densitySlider.addEventListener('input', () => {
                const val = parseFloat(this.densitySlider.value);
                if (this.densityValue) this.densityValue.textContent = val.toFixed(2);
                this.currentDensity = val;
                this.simulation.statsHistory = [];
                this.simulation.tickCount    = 0;
                if (this.currentStructure === 'random') {
                    this.simulation._buildRandom(val);
                } else if (this.currentStructure === 'dense') {
                    this.simulation._buildDenseWithDensity(val);
                }
                this.simulation.seedInitialSpreader(1);
                this._updateStats();
                this._syncUIFromState();
            });
        }

        // Crédibilité de la rumeur
        if (this.credibilitySlider) {
            this.credibilitySlider.addEventListener('input', () => {
                const val = parseFloat(this.credibilitySlider.value);
                if (this.credibilityValue) this.credibilityValue.textContent = val.toFixed(2);
                this.simulation.credibility = val;
            });
        }

        // Vitesse de simulation
        document.querySelectorAll('.speedBtn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.speedBtn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                if (this.mainLoop) this.mainLoop.tickInterval = parseInt(btn.dataset.speed);
            });
        });

        // Types de liens
        if (this.linkBtns && this.linkBtns.length) {
            this.linkBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    this.linkBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    this.customLinkType = btn.dataset.link;
                    if (this.customModeActive) this._applyCustomLinkType();
                    this._syncUIFromState();
                });
            });
        }

        // Patient zéro aléatoire
        if (this.randomPatientZeroBtn) {
            this.randomPatientZeroBtn.addEventListener('click', () => {
                const idx  = Math.floor(Math.random() * this.simulation.nodes.length);
                const node = this.simulation.nodes[idx];
                this.simulation.nodes.forEach(n => n.reset());
                this.simulation.statsHistory = [];
                this.simulation.tickCount    = 0;
                node.spread(0);
                node.belief = 70;
                this.isPlaying = true;
                this.simulation.running = true;
                this._updatePlayButton(true);
                this._updateStats();
                const hint = document.getElementById('canvas-hint');
                if (hint) hint.style.display = 'none';
                this._showTemporaryMessage(`Patient zéro aléatoire : Nœud ${node.id}`, 2000);
            });
        }

        // Boutons de structure
        if (this.structureBtns && this.structureBtns.length) {
            this.structureBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const s = btn.dataset.structure;
                    if (s) { this.currentStructure = s; this._applyStructure(s); }
                });
            });
        }

        // Boutons de profil
        if (this.profileBtns && this.profileBtns.length) {
            this.profileBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const mode = btn.dataset.profile;
                    if (mode) { this.currentProfileMode = mode; this._applyProfiles(mode); }
                });
            });
        }

        // Scénarios
        if (this.scenarioBtns && this.scenarioBtns.length) {
            this.scenarioBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const name     = btn.dataset.scenario;
                    const scenario = Scenarios.get(name);
                    if (scenario) this._applyScenario(scenario);
                });
            });
        }

        // Popups
        if (this.guideBtn) {
            this.guideBtn.addEventListener('click', () =>
                this._openPopup(document.getElementById('guidePopup'))
            );
        }
        if (this.mathsBtn) {
            this.mathsBtn.addEventListener('click', () => {
                this._openPopup(document.getElementById('mathsPopup'));
                requestAnimationFrame(() => this._drawDKCurves());
            });
        }
        document.querySelectorAll('.popup-close').forEach(btn => {
            btn.addEventListener('click', (e) => this._closePopup(e.target.closest('.popup')));
        });
        document.querySelectorAll('.popup').forEach(popup => {
            popup.addEventListener('click', (e) => {
                if (e.target === popup) this._closePopup(popup);
            });
        });

        // Interaction canvas — clic sur un nœud = nouveau patient zéro, relance automatiquement
        if (this.canvas) {
            this.canvas.addEventListener('click', (e) => {
                const rect = this.canvas.getBoundingClientRect();
                const x    = e.clientX - rect.left;
                const y    = e.clientY - rect.top;
                const node = this.simulation.findNearestNode(x, y, 25);
                if (node) {
                    this.simulation.nodes.forEach(n => n.reset());
                    this.simulation.statsHistory = [];
                    this.simulation.tickCount    = 0;
                    node.spread(0);
                    node.belief = 70;
                    this.isPlaying          = true;
                    this.simulation.running = true;
                    this._updatePlayButton(true);
                    this._updateStats();
                    const hint = document.getElementById('canvas-hint');
                    if (hint) hint.style.display = 'none';
                }
            });

            this.canvas.addEventListener('mousemove', (e) => {
                const rect = this.canvas.getBoundingClientRect();
                const x    = e.clientX - rect.left;
                const y    = e.clientY - rect.top;
                this.hoverNode = this.simulation.findNearestNode(x, y, 20);
                this.canvas.style.cursor = this.hoverNode ? 'pointer' : 'crosshair';
            });

            this.canvas.addEventListener('mouseleave', () => { this.hoverNode = null; });
        }
    }

    _applyProfiles(mode) {
        this.simulation.assignProfiles(mode);
        this._updateStats();
        this._syncUIFromState();
    }

    // Reconstruit le graphe avec la structure choisie — density peut être forcée ou calculée par défaut
    _applyStructure(structure, density = null) {
        const defaults      = { dense: 0.7, community: 0.6, random: 0.15 };
        this.currentDensity = density ?? defaults[structure] ?? 0.15;

        if (this.densitySlider) {
            this.densitySlider.value = this.currentDensity;
            if (this.densityValue) this.densityValue.textContent = this.currentDensity.toFixed(2);
        }

        this.simulation.statsHistory = [];
        this.simulation.tickCount    = 0;

        if (structure === 'random') {
            this.simulation._buildRandom(this.currentDensity);
        } else if (structure === 'dense') {
            this.simulation._buildDenseWithDensity(this.currentDensity);
        } else if (structure === 'community') {
            this.simulation._buildCommunity();
        }

        this.simulation.seedInitialSpreader(1);
        this._updateStats();
        this._syncUIFromState();
    }

    // Recrée les arêtes avec un type de lien spécifique sans changer les nœuds ni les profils
    _applyCustomLinkType() {
        const s = this.currentStructure;
        if (s === 'dense')     this.simulation._buildDenseWithLinkType(this.customLinkType);
        else if (s === 'random')    this.simulation._buildRandomWithLinkType(this.customLinkType);
        else if (s === 'community') this.simulation._buildCommunityWithLinkType(this.customLinkType);
        this.simulation.statsHistory = [];
        this.simulation.tickCount    = 0;
        this._updateStats();
    }

    _syncUIFromState() {
        if (this.densitySlider && this.currentDensity !== undefined) {
            this.densitySlider.value = this.currentDensity;
            if (this.densityValue) this.densityValue.textContent = this.currentDensity.toFixed(2);
        }
        this.structureBtns.forEach(btn =>
            btn.classList.toggle('active', btn.dataset.structure === this.currentStructure)
        );
        this.profileBtns.forEach(btn =>
            btn.classList.toggle('active', btn.dataset.profile === this.currentProfileMode)
        );
        if (this.linkBtns && this.linkBtns.length) {
            this.linkBtns.forEach(btn =>
                btn.classList.toggle('active', btn.dataset.link === this.customLinkType)
            );
        }
        if (this.nodesSlider) {
            this.nodesSlider.value = this.currentNodeCount;
            if (this.nodesValue) this.nodesValue.textContent = this.currentNodeCount;
        }
    }

    _fullReset() {
        this.simulation.reset();
        this.isPlaying = false;
        this._updatePlayButton(false);
        this._applyStructure(this.currentStructure);
        this._applyProfiles(this.currentProfileMode);
        this.simulation.seedInitialSpreader(1); // reseed après assignProfiles pour que le spreader ait le bon profil
        this._updateStats();
        const hint = document.getElementById('canvas-hint');
        if (hint) hint.style.display = '';
    }

    // Crée un réseau entièrement nouveau : nouveaux nœuds, graphe reconstruit, simulation réinitialisée
    _regenerateNetwork() {
        const margin = 80;
        const W = this.renderer?.width  || (this.canvas?.getBoundingClientRect().width  || window.innerWidth);
        const H = this.renderer?.height || (this.canvas?.getBoundingClientRect().height || window.innerHeight);

        const newNodes = [];
        for (let i = 0; i < this.currentNodeCount; i++) {
            newNodes.push(new Node(
                i,
                margin + Math.random() * (W - margin * 2),
                margin + Math.random() * (H - margin * 2),
                'normal'
            ));
        }

        this.simulation.nodes    = newNodes;
        this.simulation.edges    = [];
        this.simulation.running  = false;

        // _applyStructure reset tickCount et statsHistory, reconstruit les arêtes et seed un spreader
        this._applyStructure(this.currentStructure, this.currentDensity);
        this._applyProfiles(this.currentProfileMode);
        this.simulation.seedInitialSpreader(1); // reseed après assignProfiles pour le bon profil

        // Sync des deux sliders nœuds
        if (this.nodesSlider)       this.nodesSlider.value         = this.currentNodeCount;
        if (this.nodesValue)        this.nodesValue.textContent    = this.currentNodeCount;
        if (this.customNodesSlider) this.customNodesSlider.value   = this.currentNodeCount;
        if (this.customNodesValue)  this.customNodesValue.textContent = this.currentNodeCount;

        this.isPlaying = false;
        this._updatePlayButton(false);
        this._updateStats();

        const hint = document.getElementById('canvas-hint');
        if (hint) hint.style.display = '';

        if (this.renderer) {
            this.renderer.clearEffects();
            this.renderer.resize();
        }
    }

    // ─── Mise à jour des stats (header + popup Maths) ─────────────────
    _updateStats() {
        const stats = this.simulation.computeStats();

        if (this.countS)    this.countS.textContent    = stats.ignorant;
        if (this.countI)    this.countI.textContent    = stats.spreader;
        if (this.countR)    this.countR.textContent    = stats.stifler;
        if (this.tickCount) this.tickCount.textContent = this.simulation.tickCount;
        if (this.avgBelief) this.avgBelief.textContent = Math.round(stats.avgBelief);

        // R_eff (adapté DK)
        const rEff       = MathModel.effectiveReproductionNumber(this.simulation.statsHistory);
        const r0El       = document.getElementById('r0Value');
        const r0StatusEl = document.getElementById('r0Status');
        const r0PopupEl  = document.getElementById('r0PopupValue');
        const r0PopupSt  = document.getElementById('r0PopupStatus');

        if (r0El) {
            if (rEff === null) {
                r0El.textContent = '—';
                r0El.style.color = '';
                if (r0StatusEl) { r0StatusEl.textContent = ''; r0StatusEl.style.color = ''; }
                if (r0PopupEl)  { r0PopupEl.textContent  = '—'; r0PopupEl.style.color = ''; }
                if (r0PopupSt)  r0PopupSt.textContent = '';
            } else {
                const growing = rEff > 1;
                const color   = growing ? '#ff4b5c' : (rEff < 0.05 ? '#6b7a90' : '#4df3c4');
                r0El.textContent = rEff.toFixed(2);
                r0El.style.color = color;
                if (r0StatusEl) {
                    r0StatusEl.textContent = growing ? '↗ croît' : (rEff < 0.05 ? 'éteint' : '↘ décline');
                    r0StatusEl.style.color = color;
                }
                if (r0PopupEl)  { r0PopupEl.textContent  = rEff.toFixed(2); r0PopupEl.style.color = color; }
                if (r0PopupSt)  {
                    r0PopupSt.textContent = growing ? '→ la rumeur se répand encore' : '→ la rumeur décline';
                    r0PopupSt.style.color = color;
                }
            }
        }

        // Clustering
        const cc       = MathModel.clusteringCoefficient(this.simulation.nodes);
        const ccEl     = document.getElementById('clusterValue');
        const ccPopupEl = document.getElementById('clusterPopupValue');
        if (ccEl)      ccEl.textContent     = cc > 0 ? cc.toFixed(2) : '—';
        if (ccPopupEl) ccPopupEl.textContent = cc > 0 ? cc.toFixed(2) : '—';
    }

    _updatePlayButton(playing) {
        if (!this.playPauseBtn) return;
        const label     = document.getElementById('playPauseLabel');
        const playIcon  = this.playPauseBtn.querySelector('.play-icon');
        const pauseIcon = this.playPauseBtn.querySelector('.pause-icon');
        if (playing) {
            this.playPauseBtn.classList.add('is-playing');
            this.playPauseBtn.setAttribute('aria-label', 'Mettre en pause');
            if (label)     label.textContent       = 'PAUSE';
            if (playIcon)  playIcon.style.display  = 'none';
            if (pauseIcon) pauseIcon.style.display = '';
        } else {
            this.playPauseBtn.classList.remove('is-playing');
            this.playPauseBtn.setAttribute('aria-label', 'Lancer la simulation');
            if (label)     label.textContent       = 'PLAY';
            if (playIcon)  playIcon.style.display  = '';
            if (pauseIcon) pauseIcon.style.display = 'none';
        }
    }

    getHoverNode() { return this.hoverNode; }

    update() {
        // Détecte la fin naturelle de la simulation (plus de Spreaders) et met le bouton à jour
        if (this.isPlaying && !this.simulation.running) {
            this.isPlaying = false;
            this._updatePlayButton(false);
            this._showTemporaryMessage('✅ Simulation terminée — plus aucun Propagateur actif', 3500);
        }

        this._updateStats();
        this._updateUI();

        if (this._lastCurveTick !== this.simulation.tickCount) {
            this._lastCurveTick = this.simulation.tickCount;
            const popup = document.getElementById('mathsPopup');
            if (popup && !popup.classList.contains('hidden')) this._drawDKCurves();
        }
    }

    _updateUI() {
        if (this.nodesSlider && this.nodesValue) {
            this.nodesSlider.value      = this.currentNodeCount;
            this.nodesValue.textContent = this.currentNodeCount;
        }
    }

    // ─── Courbes DK I(t) / S(t) / R(t) ──────────────────────────────
    _drawDKCurves() {
        const canvas = document.getElementById('sirCurveCanvas');
        if (!canvas) return;

        const dpr  = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        canvas.width  = rect.width  * dpr;
        canvas.height = rect.height * dpr;

        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        const W    = rect.width;
        const H    = rect.height;
        const padL = 38, padR = 16, padT = 18, padB = 38;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const N    = Math.max(1, this.simulation.nodes.length);
        const history = this.simulation.statsHistory;

        ctx.fillStyle = '#080c18';
        ctx.fillRect(0, 0, W, H);

        // Grille horizontale + labels Y
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth   = 1;
        ctx.font        = '9px Inter, sans-serif';
        ctx.fillStyle   = 'rgba(255,255,255,0.28)';
        ctx.textAlign   = 'right';
        for (let i = 1; i <= 4; i++) {
            const y = padT + plotH * (1 - i / 4);
            ctx.beginPath();
            ctx.moveTo(padL, y); ctx.lineTo(W - padR, y);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillText(Math.round(N * i / 4), padL - 4, y + 3);
        }

        // Axes
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.moveTo(padL, padT); ctx.lineTo(padL, H - padB); ctx.lineTo(W - padR, H - padB);
        ctx.stroke();

        if (!history.length) {
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.font = '11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Lance la simulation pour voir les courbes I(t) / S(t) / R(t)', W / 2, H / 2);
            return;
        }

        const total = history.length;
        const toX   = i => padL + (i / Math.max(1, total - 1)) * plotW;
        const toY   = v => padT + plotH - (v / N) * plotH;

        const drawFill = (key, fillColor) => {
            ctx.beginPath();
            history.forEach((s, i) => {
                const x = toX(i), y = toY(s[key]);
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            });
            ctx.lineTo(toX(total - 1), H - padB);
            ctx.lineTo(padL, H - padB);
            ctx.closePath();
            ctx.fillStyle = fillColor;
            ctx.fill();
        };

        const drawLine = (key, color) => {
            ctx.beginPath();
            history.forEach((s, i) => {
                const x = toX(i), y = toY(s[key]);
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            });
            ctx.strokeStyle = color;
            ctx.lineWidth   = 2;
            ctx.lineJoin    = 'round';
            ctx.stroke();
        };

        // Aires
        drawFill('ignorant', 'rgba(139,160,188,0.07)');
        drawFill('stifler',  'rgba(77,243,196,0.07)');
        drawFill('spreader', 'rgba(255,75,92,0.09)');
        // Lignes
        drawLine('ignorant', '#8ba0bc');
        drawLine('spreader', '#ff4b5c');
        drawLine('stifler',  '#4df3c4');

        // Marqueur tick courant
        const currentTick = this.simulation.tickCount;
        if (currentTick > 0 && currentTick < total) {
            const cx = toX(currentTick);
            ctx.strokeStyle = 'rgba(255,255,255,0.25)';
            ctx.lineWidth   = 1;
            ctx.setLineDash([3, 4]);
            ctx.beginPath();
            ctx.moveTo(cx, padT); ctx.lineTo(cx, H - padB);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Pic de Spreaders
        let peakS = 0, peakTick = 0;
        history.forEach((s, i) => { if (s.spreader > peakS) { peakS = s.spreader; peakTick = i; } });
        if (peakS > 0) {
            const px = toX(peakTick), py = toY(peakS);
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fillStyle   = '#ff4b5c';
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth   = 1;
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,75,92,0.9)';
            ctx.font      = 'bold 9px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`pic : ${peakS}`, px, py - 9);
        }

        // Légende
        ctx.font      = '10px Inter, sans-serif';
        ctx.textAlign = 'left';
        const legend = [
            { color: '#8ba0bc', label: 'I(t) Ignorants'   },
            { color: '#ff4b5c', label: 'S(t) Spreaders'   },
            { color: '#4df3c4', label: 'R(t) Stiflers'    }
        ];
        const legW = (W - padL - padR) / 3;
        legend.forEach((item, i) => {
            const lx = padL + i * legW, ly = H - 10;
            ctx.fillStyle = item.color;
            ctx.fillRect(lx, ly - 7, 16, 3);
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.fillText(item.label, lx + 20, ly - 1);
        });

        // Labels axe X
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.textAlign = 'left';
        ctx.fillText('tick 0', padL, H - padB + 13);
        ctx.textAlign = 'right';
        ctx.fillText(`tick ${total - 1}`, W - padR, H - padB + 13);
    }

    // ─── Popups ───────────────────────────────────────────────────────
    _openPopup(popup)  { if (popup) popup.classList.remove('hidden'); }
    _closePopup(popup) { if (popup) popup.classList.add('hidden');    }

    _showTemporaryMessage(message, duration = 3000) {
        const old = document.getElementById('tempMessage');
        if (old) old.remove();
        const div = document.createElement('div');
        div.id = 'tempMessage';
        div.textContent = message;
        div.style.cssText = `
            position:fixed; bottom:100px; left:50%; transform:translateX(-50%);
            background:rgba(0,212,255,0.95); color:#05070c;
            padding:10px 20px; border-radius:30px;
            font-size:13px; font-weight:bold; z-index:2000;
            pointer-events:none; white-space:nowrap;
            font-family:'Inter',sans-serif;
            box-shadow:0 0 20px rgba(0,212,255,0.3);
        `;
        document.body.appendChild(div);
        setTimeout(() => div.remove(), duration);
    }
}

window.UI = UI;

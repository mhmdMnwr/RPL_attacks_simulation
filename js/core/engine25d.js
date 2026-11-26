/* ==========================================================================
   js/core/engine25d.js
   Shared 2.5D Isometric Vineyard Renderer & Animation Primitives.
   Individual section animations live in:
     - presentation/*.js  (Normal RPL protocol sections)
     - attacks/*.js       (RPL security attack scenarios)
   ========================================================================== */
(function () {
  'use strict';

  // Global Registry where each file in presentation/ or attacks/ registers its steps & animations
  window.RPLRegistry = {
    topology: 'standard', // 'standard' | 'attacks'
    steps: [],
    actions: {},
    register(config) {
      if (config.topology) this.topology = config.topology;
      if (Array.isArray(config.steps)) this.steps.push(...config.steps);
      if (config.actions) Object.assign(this.actions, config.actions);
    }
  };

  const PACKET_PALETTE = {
    DIO:       { core: '#38BDF8', trail: '56, 189, 248',  pill: '#0284C7' },
    DIS:       { core: '#FBBF24', trail: '245, 158, 11',  pill: '#D97706' },
    DAO:       { core: '#34D399', trail: '52, 211, 153',  pill: '#059669' },
    'DAO-ACK': { core: '#2DD4BF', trail: '45, 212, 191',  pill: '#0D9488' },
    DATA:      { core: '#A78BFA', trail: '167, 139, 250', pill: '#7C3AED' },
    CMD:       { core: '#38BDF8', trail: '56, 189, 248',  pill: '#0369A1' },
    FAKE:      { core: '#FB7185', trail: '244, 63, 94',   pill: '#E11D48' },
    DROP:      { core: '#F43F5E', trail: '244, 63, 94',   pill: '#BE123C' },
    SPY:       { core: '#FBBF24', trail: '245, 158, 11',  pill: '#B45309' },
    LOOP:      { core: '#F97316', trail: '249, 115, 22',  pill: '#EA580C' },
    TUNNEL:    { core: '#C084FC', trail: '192, 132, 252', pill: '#7E22CE' },
    CHECK:     { core: '#34D399', trail: '52, 211, 153',  pill: '#059669' }
  };

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  class RPLScene25D {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      // Camera & Stage Coordinates
      this.yaw = 0.58;
      this.targetYaw = 0.58;
      this.pitch = 0.53;
      this.zoom = 1.0;
      this.targetZoom = 1.0;
      this.panX = 0;
      this.targetPanX = 0;
      this.panY = 0;
      this.targetPanY = 0;
      this.centerXRatio = 0.5;
      this.targetCenterXRatio = 0.5;

      // Elevation blend (0 = Vineyard Terrain, 1 = 2.5D Rank Elevation Pillars)
      this.rankBlend = 0;
      this.targetRankBlend = 0;
      this.slidePanelHidden = false;
      this.lastRawCamera = null;

      // Timers & Animated Entities
      this.timers = [];
      this.intervals = [];
      this.nodes = [];
      this.ripples = [];
      this.arrivalRings = [];
      this.packets = [];
      this.loopEdges = [];
      this.wormholeTunnel = null;
      this.sybilTethers = [];
      this.showIrrigationPipe = false;
      this.waterActive = false;
      this.waterPhase = 0;
      this.blackholeMode = false;

      // Pointer drag orbit
      this.isDragging = false;
      this.dragStartX = 0;

      this.initTopology(window.RPLRegistry.topology);
      this.bindInput();
      this.resize();

      this.lastTime = performance.now();
      this.tick = this.tick.bind(this);
      requestAnimationFrame(this.tick);
    }

    /* ----------------------------------------------------------------------
       1. Node Topologies (Standard Protocol vs. Attacks Scenario)
       ---------------------------------------------------------------------- */
    initTopology(mode = window.RPLRegistry.topology) {
      if (mode === 'attacks') {
        this.nodes = [
          this.makeNode('Root', 'Border Router (Root)', 'root',     0.18, -2.72, 1.52, 'right', { visible: true, joined: true, rank: 256 }),
          this.makeNode('R1',   'Solar Relay A',        'router',  -1.98, -0.95, 0.98, 'left',  { visible: true, joined: true, rank: 512, prefParent: 'Root' }),
          this.makeNode('R2',   'Solar Relay B',        'router',   2.02, -0.90, 0.98, 'right', { visible: true, joined: true, rank: 538, prefParent: 'Root' }),
          this.makeNode('S1',   'Soil Sensor 1',        'sensor',  -2.35,  0.88, 0.46, 'left',  { visible: true, joined: true, rank: 806, prefParent: 'R1', backupParent: 'S2' }),
          this.makeNode('M',    'Malicious Node (M)',   'attacker', 0.12,  0.36, 0.62, 'right', { visible: true, joined: true, rank: 780, prefParent: 'R2', malicious: true, badgeState: 'attack' }),
          this.makeNode('S2',   'Soil Sensor 2',        'sensor',  -0.55,  1.15, 0.46, 'left',  { visible: true, joined: true, rank: 819, prefParent: 'R1', backupParent: 'R2' }),
          this.makeNode('SNew', 'Frost Sensor',         'sensor',  -0.95,  2.42, -0.05,'left',  { visible: true, joined: true, rank: 858, prefParent: 'R2', backupParent: 'S2' }),
          this.makeNode('V1',   'Smart Drip Valve',     'valve',    2.08,  2.38, -0.05,'right', { visible: true, joined: true, rank: 845, prefParent: 'R2' })
        ];
      } else if (mode === 'wormhole') {
        this.nodes = [
          this.makeNode('Root', 'Border Router (Root)', 'root',     0.18, -2.72, 1.52, 'right', { visible: true, joined: true, rank: 256 }),
          this.makeNode('W2',   'Wormhole Exit (W2)',   'attacker',-0.82, -2.02, 1.48, 'left',  { visible: true, joined: true, rank: 512, malicious: true, badgeState: 'attack', isPortal: true }),
          this.makeNode('R1',   'Solar Relay A',        'router',  -2.02, -0.92, 0.98, 'left',  { visible: true, joined: true, rank: 512, prefParent: 'Root' }),
          this.makeNode('R2',   'Solar Relay B',        'router',   2.02, -0.90, 0.98, 'right', { visible: true, joined: true, rank: 538, prefParent: 'Root' }),
          this.makeNode('S1',   'Soil Sensor 1',        'sensor',  -2.35,  0.88, 0.46, 'left',  { visible: true, joined: true, rank: 806, prefParent: 'R1', backupParent: 'S2' }),
          this.makeNode('S2',   'Soil Sensor 2',        'sensor',  -0.62,  1.15, 0.46, 'left',  { visible: true, joined: true, rank: 819, prefParent: 'R1', backupParent: 'R2' }),
          this.makeNode('W1',   'Wormhole Entry (W1)',  'attacker', 0.35,  1.25, 0.46, 'right', { visible: true, joined: true, rank: 256, malicious: true, badgeState: 'attack', isPortal: true }),
          this.makeNode('SNew', 'Frost Sensor',         'sensor',  -0.95,  2.42, -0.05,'left',  { visible: true, joined: true, rank: 858, prefParent: 'R2', backupParent: 'S2' }),
          this.makeNode('V1',   'Smart Drip Valve',     'valve',    2.08,  2.38, -0.05,'right', { visible: true, joined: true, rank: 845, prefParent: 'R2' })
        ];
      } else if (mode === 'sybil') {
        this.nodes = [
          this.makeNode('Root', 'Border Router (Root)', 'root',     0.18, -2.72, 1.52, 'right', { visible: true, joined: true, rank: 256 }),
          this.makeNode('G2',   'Sybil ID #2',          'attacker',-0.35, -1.12, 1.10, 'right', { visible: false, joined: true, rank: 490, malicious: true, badgeState: 'attack', isSybilGhost: true }),
          this.makeNode('R1',   'Solar Relay A',        'router',  -1.98, -0.95, 0.98, 'left',  { visible: true, joined: true, rank: 512, prefParent: 'Root' }),
          this.makeNode('R2',   'Solar Relay B',        'router',   2.02, -0.90, 0.98, 'right', { visible: true, joined: true, rank: 538, prefParent: 'Root' }),
          this.makeNode('G1',   'Sybil ID #1',          'attacker',-0.85, -0.35, 0.88, 'left',  { visible: false, joined: true, rank: 480, malicious: true, badgeState: 'attack', isSybilGhost: true }),
          this.makeNode('S1',   'Soil Sensor 1',        'sensor',  -2.35,  0.88, 0.46, 'left',  { visible: true, joined: true, rank: 806, prefParent: 'R1', backupParent: 'S2' }),
          this.makeNode('M',    'Malicious Node (M)',   'attacker',-0.02,  0.58, 0.52, 'right', { visible: true, joined: true, rank: 780, prefParent: 'R2', malicious: true, badgeState: 'attack' }),
          this.makeNode('S2',   'Soil Sensor 2',        'sensor',  -0.68,  1.28, 0.46, 'left',  { visible: true, joined: true, rank: 819, prefParent: 'R1', backupParent: 'R2' }),
          this.makeNode('G3',   'Sybil ID #3',          'attacker', 0.42,  1.52, 0.26, 'right', { visible: false, joined: true, rank: 500, malicious: true, badgeState: 'attack', isSybilGhost: true }),
          this.makeNode('SNew', 'Frost Sensor',         'sensor',  -0.95,  2.42, -0.05,'left',  { visible: true, joined: true, rank: 858, prefParent: 'R2', backupParent: 'S2' }),
          this.makeNode('V1',   'Smart Drip Valve',     'valve',    2.08,  2.38, -0.05,'right', { visible: true, joined: true, rank: 845, prefParent: 'R2' })
        ];
      } else {
        this.nodes = [
          this.makeNode('Root', 'Border Router (Root)', 'root',    0.18, -2.72, 1.52, 'right', { visible: false, joined: true,  rank: 256 }),
          this.makeNode('R1',   'Solar Relay A',        'router', -1.95, -0.95, 0.98, 'left',  { visible: false, joined: false, rank: null }),
          this.makeNode('R2',   'Solar Relay B',        'router',  1.95, -0.90, 0.98, 'right', { visible: false, joined: false, rank: null }),
          this.makeNode('S1',   'Soil Sensor 1',        'sensor', -2.32,  0.88, 0.46, 'left',  { visible: false, joined: false, rank: null }),
          this.makeNode('S2',   'Soil Sensor 2',        'sensor',  0.08,  0.86, 0.46, 'right', { visible: false, joined: false, rank: null }),
          this.makeNode('V1',   'Smart Drip Valve',     'valve',   2.10,  2.38, -0.05,'right', { visible: false, joined: false, rank: null }),
          this.makeNode('SNew', 'New Frost Sensor',     'sensor', -0.95,  2.42, -0.05,'left',  { visible: false, joined: false, rank: null })
        ];
      }
    }

    makeNode(id, name, type, wx, wy, terraceZ, side, extra = {}) {
      const visible = Boolean(extra.visible);
      const prefParent = extra.prefParent || null;
      return {
        id,
        name,
        type,
        wx,
        wy,
        terraceZ,
        side,
        visible,
        appear: visible ? 1 : 0,
        nameReveal: visible ? 1 : 0,
        joined: Boolean(extra.joined),
        offline: false,
        malicious: Boolean(extra.malicious),
        isPortal: Boolean(extra.isPortal),
        isSybilGhost: Boolean(extra.isSybilGhost),
        quarantined: false,
        isNewHighlight: false,
        rank: extra.rank !== undefined ? extra.rank : null,
        ramLoad: null, // null or 0.0..1.0 for Storing-Mode SRAM Routing Table gauge
        customBadge: null,
        badgeState: extra.badgeState || 'ok', // 'ok' | 'warn' | 'attack'
        prefParent,
        backupParent: extra.backupParent || null,
        linkStyle: 'valid', // 'valid' | 'hijack'
        linkGrow: prefParent ? 1 : 0
      };
    }

    getNode(id) {
      return this.nodes.find((n) => n.id === id) || null;
    }

    /* ----------------------------------------------------------------------
       2. Choreography Helpers Used by Section & Attack Files
       ---------------------------------------------------------------------- */
    later(fn, delayMs) {
      const id = setTimeout(fn, delayMs);
      this.timers.push(id);
      return id;
    }

    every(fn, intervalMs) {
      const id = setInterval(fn, intervalMs);
      this.intervals.push(id);
      return id;
    }

    clearChoreography() {
      for (const t of this.timers) clearTimeout(t);
      for (const iv of this.intervals) clearInterval(iv);
      this.timers = [];
      this.intervals = [];
      this.packets = [];
      this.ripples = [];
      this.arrivalRings = [];
      this.loopEdges = [];
      this.wormholeTunnel = null;
      this.sybilTethers = [];
      this.showIrrigationPipe = false;
      this.waterActive = false;
      this.blackholeMode = false;
    }

    revealNodeAnimated(id, delayMs = 0, highlightNew = false) {
      this.later(() => {
        const n = this.getNode(id);
        if (!n) return;
        n.visible = true;
        n.appear = 0.01;
        n.nameReveal = 0;
        n.isNewHighlight = highlightNew;
        this.emitArrivalRing(id, highlightNew ? '#FBBF24' : '#38BDF8');
      }, delayMs);
    }

    setNodeInstant(id, opts) {
      const n = this.getNode(id);
      if (!n) return;
      n.visible = opts.visible !== undefined ? opts.visible : true;
      n.appear = n.visible ? 1 : 0;
      n.nameReveal = n.visible ? 1 : 0;
      n.joined = Boolean(opts.joined);
      n.offline = Boolean(opts.offline);
      n.quarantined = Boolean(opts.quarantined);
      n.customBadge = opts.customBadge || null;
      n.badgeState = opts.badgeState || (n.malicious ? 'attack' : 'ok');
      n.rank = opts.rank !== undefined ? opts.rank : null;
      n.prefParent = opts.prefParent || null;
      n.backupParent = opts.backupParent || null;
      n.linkStyle = opts.linkStyle || 'valid';
      n.linkGrow = n.prefParent ? 1 : 0;
      n.isNewHighlight = Boolean(opts.isNewHighlight);
    }

    setBaseFieldInstant(joinedHop1, joinedHop2, newSensorMode = 'none') {
      this.initTopology('standard');
      this.setNodeInstant('Root', { visible: true, joined: true, rank: 256 });
      this.setNodeInstant('R1', { visible: true, joined: joinedHop1, rank: joinedHop1 ? 512 : null, prefParent: joinedHop1 ? 'Root' : null });
      this.setNodeInstant('R2', { visible: true, joined: joinedHop1, rank: joinedHop1 ? 538 : null, prefParent: joinedHop1 ? 'Root' : null });
      this.setNodeInstant('S1', { visible: true, joined: joinedHop2, rank: joinedHop2 ? 806 : null, prefParent: joinedHop2 ? 'R1' : null, backupParent: joinedHop2 ? 'S2' : null });
      this.setNodeInstant('S2', { visible: true, joined: joinedHop2, rank: joinedHop2 ? 819 : null, prefParent: joinedHop2 ? 'R1' : null, backupParent: joinedHop2 ? 'R2' : null });
      this.setNodeInstant('V1', { visible: true, joined: joinedHop2, rank: joinedHop2 ? 845 : null, prefParent: joinedHop2 ? 'R2' : null, backupParent: joinedHop2 ? 'S2' : null });

      if (newSensorMode === 'joined') {
        this.setNodeInstant('SNew', { visible: true, joined: true, rank: 858, prefParent: 'R2', backupParent: 'S2' });
      } else if (newSensorMode === 'unjoined') {
        this.setNodeInstant('SNew', { visible: true, joined: false, rank: null, isNewHighlight: true });
      } else {
        this.setNodeInstant('SNew', { visible: false, joined: false });
      }
    }

    emitRipple(nodeId, color = '#38BDF8') {
      const n = this.getNode(nodeId);
      if (!n || !n.visible) return;
      this.ripples.push({
        wx: n.wx,
        wy: n.wy,
        wz: this.getEffectiveZ(n),
        radius: 0.15,
        maxRadius: 2.85,
        color,
        alpha: 0.85
      });
    }

    emitArrivalRing(nodeId, color = '#38BDF8') {
      const n = this.getNode(nodeId);
      if (!n) return;
      this.arrivalRings.push({
        nodeId,
        radius: 6,
        maxRadius: 34,
        color,
        alpha: 0.95
      });
    }

    spawnPacket(fromId, toId, type, label, delayMs = 0, onArrive = null) {
      this.later(() => {
        const a = this.getNode(fromId);
        const b = this.getNode(toId);
        if (!a || !b || !a.visible || !b.visible) return;
        this.packets.push({
          fromId,
          toId,
          type,
          label: label || type,
          progress: 0,
          speed: type === 'TUNNEL' ? 1.35 : 0.9,
          history: [],
          onArrive: () => {
            const pal = PACKET_PALETTE[type] || PACKET_PALETTE.DIO;
            this.emitArrivalRing(toId, pal.core);
            if (onArrive) onArrive();
          }
        });
      }, delayMs);
    }

    spawnChain(path, type, label, stepMs = 580, onDone = null) {
      for (let i = 0; i < path.length - 1; i++) {
        const isLast = i === path.length - 2;
        this.spawnPacket(path[i], path[i + 1], type, label, i * stepMs, isLast ? onDone : null);
      }
    }

    setCameraTargets(opts) {
      const { centerRatio = 0.5, zoom = 1.0, panX = 0, panY = 0, yaw = 0.58, rank = 0 } = opts;
      this.lastRawCamera = { centerRatio, zoom, panX, panY, yaw, rank };
      if (this.slidePanelHidden && centerRatio < 0.45) {
        this.targetCenterXRatio = 0.5;
        this.targetZoom = Math.min(1.0, zoom + 0.24);
        this.targetPanX = 0;
        this.targetPanY = panY;
        this.targetYaw = yaw;
        this.targetRankBlend = rank;
      } else {
        this.targetCenterXRatio = centerRatio;
        this.targetZoom = zoom;
        this.targetPanX = panX;
        this.targetPanY = panY;
        this.targetYaw = yaw;
        this.targetRankBlend = rank;
      }
    }

    setSlidePanelHidden(hidden) {
      this.slidePanelHidden = Boolean(hidden);
      if (this.lastRawCamera) this.setCameraTargets(this.lastRawCamera);
    }

    runPresentationAction(actionName) {
      this.clearChoreography();
      const handler = window.RPLRegistry.actions[actionName];
      if (typeof handler === 'function') {
        handler(this);
      }
    }

    /* ----------------------------------------------------------------------
       3. Isometric Projection & Rendering Pipeline
       ---------------------------------------------------------------------- */
    getEffectiveZ(node) {
      const rVal = node.rank || 920;
      const rankZ = Math.max(-0.15, 1.92 - ((rVal - 256) / 256) * 0.62);
      return node.terraceZ * (1 - this.rankBlend) + rankZ * this.rankBlend;
    }

    project(wx, wy, wz) {
      const c = Math.cos(this.yaw);
      const s = Math.sin(this.yaw);
      const rx = wx * c - wy * s;
      const ry = wx * s + wy * c;
      const sc = this.baseScale * this.zoom;
      return {
        x: this.width * this.centerXRatio + this.panX + rx * sc,
        y: this.height * 0.515 + this.panY + ry * sc * this.pitch - wz * sc * 0.84,
        depth: ry + wz * 0.1
      };
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.baseScale = Math.min(this.width / 10.6, this.height / 7.1);
    }

    bindInput() {
      window.addEventListener('resize', () => this.resize());
      this.canvas.addEventListener('pointerdown', (e) => {
        this.isDragging = true;
        this.dragStartX = e.clientX;
      });
      window.addEventListener('pointermove', (e) => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.dragStartX;
        this.targetYaw = Math.max(-0.4, Math.min(1.15, this.targetYaw + dx * 0.005));
        this.dragStartX = e.clientX;
      });
      window.addEventListener('pointerup', () => {
        this.isDragging = false;
      });
    }

    tick(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      const sp = Math.min(1, dt * 4.8);
      this.yaw += (this.targetYaw - this.yaw) * sp;
      this.zoom += (this.targetZoom - this.zoom) * sp;
      this.panX += (this.targetPanX - this.panX) * sp;
      this.panY += (this.targetPanY - this.panY) * sp;
      this.centerXRatio += (this.targetCenterXRatio - this.centerXRatio) * sp;
      this.rankBlend += (this.targetRankBlend - this.rankBlend) * Math.min(1, dt * 4.2);

      if (this.waterActive) this.waterPhase = (this.waterPhase + dt * 2.1) % 1;

      for (const n of this.nodes) {
        if (!n.visible) continue;
        if (n.appear < 1) n.appear = Math.min(1, n.appear + dt * 2.4);
        if (n.appear > 0.35 && n.nameReveal < 1) n.nameReveal = Math.min(1, n.nameReveal + dt * 2.8);
        if (n.prefParent && n.linkGrow < 1) n.linkGrow = Math.min(1, n.linkGrow + dt * 2.2);
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.radius += dt * 1.95;
        r.alpha = Math.max(0, 0.84 * (1 - r.radius / r.maxRadius));
        if (r.radius >= r.maxRadius) this.ripples.splice(i, 1);
      }

      for (let i = this.arrivalRings.length - 1; i >= 0; i--) {
        const ar = this.arrivalRings[i];
        ar.radius += dt * 62;
        ar.alpha = Math.max(0, 1 - ar.radius / ar.maxRadius);
        if (ar.radius >= ar.maxRadius) this.arrivalRings.splice(i, 1);
      }

      for (let i = this.packets.length - 1; i >= 0; i--) {
        const p = this.packets[i];
        p.progress += dt * p.speed;
        const pos = this.computePacketPos(p, Math.min(1, p.progress));
        if (pos) {
          p.history.push(pos);
          if (p.history.length > 10) p.history.shift();
        }
        if (p.progress >= 1) {
          const cb = p.onArrive;
          this.packets.splice(i, 1);
          if (cb) cb();
        }
      }

      this.render(now);
      requestAnimationFrame(this.tick);
    }

    computePacketPos(p, t) {
      const a = this.getNode(p.fromId);
      const b = this.getNode(p.toId);
      if (!a || !b) return null;
      const wx = a.wx + (b.wx - a.wx) * t;
      const wy = a.wy + (b.wy - a.wy) * t;
      const zA = this.getEffectiveZ(a) + 0.28;
      const zB = this.getEffectiveZ(b) + 0.28;
      const arcH = p.type === 'TUNNEL' ? 1.32 : 0.68;
      return {
        wx,
        wy,
        groundZ: zA + (zB - zA) * t - 0.25,
        wz: zA + (zB - zA) * t + Math.sin(t * Math.PI) * arcH
      };
    }

    render(now) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      this.drawAtmosphericGrid(ctx);
      this.drawIslandShadow(ctx);
      this.drawVineyardTerraces(ctx);
      if (this.rankBlend > 0.03) this.drawRankPlanes(ctx);
      this.drawIrrigationPipe(ctx);
      this.drawRipples(ctx);
      this.drawLinks(ctx, now);
      this.drawEntitiesAndNameplates(ctx, now);
      this.drawPackets(ctx);
    }

    drawAtmosphericGrid(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
      ctx.lineWidth = 1;
      for (let g = -6; g <= 6; g++) {
        const a = this.project(g, -4.8, -0.6);
        const b = this.project(g, 4.8, -0.6);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

        const c = this.project(-4.8, g * 0.85, -0.6);
        const d = this.project(4.8, g * 0.85, -0.6);
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      }
      ctx.restore();
    }

    drawIslandShadow(ctx) {
      const pts = [
        this.project(-3.55, -3.65, -0.65),
        this.project(3.55, -3.65, -0.65),
        this.project(3.55, 3.45, -0.65),
        this.project(-3.55, 3.45, -0.65)
      ];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y + 12);
      ctx.lineTo(pts[1].x, pts[1].y + 12);
      ctx.lineTo(pts[2].x, pts[2].y + 12);
      ctx.lineTo(pts[3].x, pts[3].y + 12);
      ctx.closePath();
      ctx.fillStyle = 'rgba(2, 6, 14, 0.45)';
      ctx.fill();
      ctx.restore();
    }

    drawPrism(ctx, xMin, xMax, yMin, yMax, zBot, zTop, colors) {
      const top = [
        this.project(xMin, yMin, zTop),
        this.project(xMax, yMin, zTop),
        this.project(xMax, yMax, zTop),
        this.project(xMin, yMax, zTop)
      ];
      const bot = [
        this.project(xMin, yMin, zBot),
        this.project(xMax, yMin, zBot),
        this.project(xMax, yMax, zBot),
        this.project(xMin, yMax, zBot)
      ];

      const cyTop = (top[0].y + top[1].y + top[2].y + top[3].y) * 0.25;
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if ((top[i].y + top[j].y) * 0.5 >= cyTop - 1) {
          ctx.beginPath();
          ctx.moveTo(top[i].x, top[i].y);
          ctx.lineTo(top[j].x, top[j].y);
          ctx.lineTo(bot[j].x, bot[j].y);
          ctx.lineTo(bot[i].x, bot[i].y);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? colors.sideA : colors.sideB;
          ctx.fill();
          ctx.strokeStyle = colors.stroke || 'rgba(255,255,255,0.08)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      ctx.beginPath();
      ctx.moveTo(top[0].x, top[0].y);
      ctx.lineTo(top[1].x, top[1].y);
      ctx.lineTo(top[2].x, top[2].y);
      ctx.lineTo(top[3].x, top[3].y);
      ctx.closePath();
      ctx.fillStyle = colors.top;
      ctx.fill();
      ctx.strokeStyle = colors.topStroke || 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    drawVineyardTerraces(ctx) {
      const dim = 1 - this.rankBlend * 0.55;
      const terraces = [
        { yMin: -3.55, yMax: -1.82, zTop: 1.52, top: `rgba(52, 114, 88, ${dim})` },
        { yMin: -1.82, yMax: -0.05, zTop: 0.98, top: `rgba(45, 102, 78, ${dim})` },
        { yMin: -0.05, yMax: 1.72, zTop: 0.46, top: `rgba(38, 90, 69, ${dim})` },
        { yMin: 1.72, yMax: 3.35, zTop: -0.05, top: `rgba(32, 78, 60, ${dim})` }
      ];

      const ordered = terraces
        .map((t) => ({ ...t, depth: this.project(0, (t.yMin + t.yMax) * 0.5, t.zTop).depth }))
        .sort((a, b) => a.depth - b.depth);

      for (const t of ordered) {
        const zT = t.zTop * (1 - this.rankBlend * 0.76) + -0.35 * (this.rankBlend * 0.76);
        this.drawPrism(ctx, -3.42, 3.42, t.yMin, t.yMax, -0.56, zT, {
          top: t.top,
          sideA: `rgba(71, 95, 108, ${dim})`,
          sideB: `rgba(48, 66, 78, ${dim})`,
          stroke: 'rgba(148, 184, 168, 0.12)',
          topStroke: 'rgba(167, 243, 208, 0.2)'
        });

        if (this.rankBlend < 0.55 && t.zTop < 1.2 && t.zTop > 0.1) {
          ctx.save();
          ctx.strokeStyle = `rgba(110, 231, 183, ${0.14 * (1 - this.rankBlend)})`;
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          for (const ry of [t.yMin + 0.56, t.yMin + 1.18]) {
            const p1 = this.project(-2.95, ry, zT + 0.03);
            const p2 = this.project(2.95, ry, zT + 0.03);
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    drawRankPlanes(ctx) {
      const levels = [
        { z: 1.92, lbl: 'Rank 256 (Root)' },
        { z: 1.28, lbl: 'Rank ~512' },
        { z: 0.62, lbl: 'Rank ~815' },
        { z: 0.05, lbl: 'Rank ~858' }
      ];
      ctx.save();
      for (const lv of levels) {
        const z = lv.z * this.rankBlend;
        const c = [
          this.project(-3.3, -3.4, z),
          this.project(3.3, -3.4, z),
          this.project(3.3, 3.2, z),
          this.project(-3.3, 3.2, z)
        ];
        ctx.beginPath();
        ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y);
        ctx.lineTo(c[2].x, c[2].y); ctx.lineTo(c[3].x, c[3].y);
        ctx.closePath();
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.26 * this.rankBlend})`;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = `rgba(125, 211, 252, ${0.86 * this.rankBlend})`;
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(lv.lbl, c[0].x + 8, c[0].y + 13);
      }
      ctx.restore();
    }

    drawIrrigationPipe(ctx) {
      if (window.RPLRegistry.topology !== 'standard' && !this.showIrrigationPipe) return;
      const z = -0.04 * (1 - this.rankBlend * 0.76) + -0.34 * (this.rankBlend * 0.76);
      const p1 = this.project(3.15, 2.38, z);
      const p2 = this.project(-3.05, 2.38, z);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = this.waterActive ? 'rgba(34, 211, 238, 0.85)' : 'rgba(148, 163, 184, 0.26)';
      ctx.lineWidth = this.waterActive ? 5.5 : 2.6;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

      if (this.waterActive) {
        ctx.fillStyle = '#A5F3FC';
        for (let i = 0; i < 7; i++) {
          const t = (this.waterPhase + i / 7) % 1;
          const pt = this.project(2.1 - t * 5.0, 2.38, z + 0.03);
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    drawRipples(ctx) {
      ctx.save();
      for (const r of this.ripples) {
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const ang = (i / 40) * Math.PI * 2;
          const pt = this.project(r.wx + Math.cos(ang) * r.radius, r.wy + Math.sin(ang) * r.radius, r.wz + 0.04);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    drawLinks(ctx, now) {
      ctx.save();
      const flow = (now * 0.00055) % 1;

      // 1. Backup Parent links
      for (const n of this.nodes) {
        if (!n.visible || n.offline || n.quarantined || !n.joined || !n.backupParent || n.linkGrow < 0.8) continue;
        const p = this.getNode(n.backupParent);
        if (!p || !p.visible || p.offline) continue;
        const a = this.project(n.wx, n.wy, this.getEffectiveZ(n) + 0.18);
        const b = this.project(p.wx, p.wy, this.getEffectiveZ(p) + 0.18);

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
      }

      // 2. Preferred / Hijacked Parent Beams
      for (const n of this.nodes) {
        if (!n.visible || n.offline || n.quarantined || !n.joined || !n.prefParent || n.linkGrow <= 0) continue;
        const p = this.getNode(n.prefParent);
        if (!p || !p.visible || p.offline) continue;

        const a = this.project(n.wx, n.wy, this.getEffectiveZ(n) + 0.2);
        const fullB = this.project(p.wx, p.wy, this.getEffectiveZ(p) + 0.2);
        const g = easeOutCubic(n.linkGrow);
        const bx = a.x + (fullB.x - a.x) * g;
        const by = a.y + (fullB.y - a.y) * g;
        const isHijack = n.linkStyle === 'hijack';

        ctx.strokeStyle = isHijack ? 'rgba(244, 63, 94, 0.28)' : 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bx, by); ctx.stroke();

        ctx.strokeStyle = isHijack ? '#F43F5E' : '#38BDF8';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bx, by); ctx.stroke();

        if (n.linkGrow > 0.7) {
          const mx = a.x + (fullB.x - a.x) * 0.54;
          const my = a.y + (fullB.y - a.y) * 0.54;
          const ang = Math.atan2(fullB.y - a.y, fullB.x - a.x);
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang);
          ctx.fillStyle = isHijack ? '#FDA4AF' : '#BAE6FD';
          ctx.beginPath(); ctx.moveTo(6.5, 0); ctx.lineTo(-4.5, -4.5); ctx.lineTo(-4.5, 4.5); ctx.closePath(); ctx.fill();
          ctx.restore();

          ctx.beginPath();
          ctx.arc(a.x + (fullB.x - a.x) * flow, a.y + (fullB.y - a.y) * flow, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#E0F2FE';
          ctx.fill();
        }
      }

      // 3. Closed Routing Loop Edges (Increased Rank Attack)
      for (const [idA, idB] of this.loopEdges) {
        const na = this.getNode(idA);
        const nb = this.getNode(idB);
        if (!na || !nb) continue;
        const a = this.project(na.wx, na.wy, this.getEffectiveZ(na) + 0.22);
        const b = this.project(nb.wx, nb.wy, this.getEffectiveZ(nb) + 0.22);

        ctx.strokeStyle = 'rgba(249, 115, 22, 0.34)';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        ctx.fillStyle = '#FED7AA';
        ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -5); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // 4. Out-of-Band Wormhole Portal Conduit (W2 <===> W1)
      if (this.wormholeTunnel) {
        const na = this.getNode(this.wormholeTunnel.fromId);
        const nb = this.getNode(this.wormholeTunnel.toId);
        if (na && nb && na.visible && nb.visible) {
          const isBlocked = this.wormholeTunnel.state === 'blocked';
          const zA = this.getEffectiveZ(na) + 0.34;
          const zB = this.getEffectiveZ(nb) + 0.34;
          const steps = 28;

          const sampleArc = (t) => {
            const wx = na.wx + (nb.wx - na.wx) * t;
            const wy = na.wy + (nb.wy - na.wy) * t;
            const wz = zA + (zB - zA) * t + Math.sin(t * Math.PI) * 1.28;
            return this.project(wx, wy, wz);
          };

          // Outer glow sheath
          ctx.beginPath();
          for (let s = 0; s <= steps; s++) {
            const pt = sampleArc(s / steps);
            if (s === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.strokeStyle = isBlocked ? 'rgba(52, 211, 153, 0.2)' : 'rgba(192, 132, 252, 0.32)';
          ctx.lineWidth = isBlocked ? 5 : 10;
          ctx.stroke();

          // Inner high-speed conduit
          ctx.beginPath();
          for (let s = 0; s <= steps; s++) {
            const pt = sampleArc(s / steps);
            if (s === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.setLineDash(isBlocked ? [6, 7] : [10, 5]);
          ctx.lineDashOffset = isBlocked ? 0 : -(now * 0.045);
          ctx.strokeStyle = isBlocked ? '#34D399' : '#E879F9';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineDashOffset = 0;

          if (!isBlocked) {
            for (let k = 0; k < 3; k++) {
              const ft = ((now * 0.00095) + k / 3) % 1;
              const orb = sampleArc(ft);
              ctx.beginPath();
              ctx.arc(orb.x, orb.y, 3.6, 0, Math.PI * 2);
              ctx.fillStyle = '#F5D0FE';
              ctx.fill();
            }
          }
        }
      }

      // 5. Sybil Identity Tethers (Physical M ---> Phantom Ghosts)
      for (const [masterId, ghostId] of this.sybilTethers) {
        const nm = this.getNode(masterId);
        const ng = this.getNode(ghostId);
        if (!nm || !ng || !nm.visible || !ng.visible) continue;
        const a = this.project(nm.wx, nm.wy, this.getEffectiveZ(nm) + 0.42);
        const b = this.project(ng.wx, ng.wy, this.getEffectiveZ(ng) + 0.34);

        ctx.strokeStyle = ng.quarantined ? 'rgba(52, 211, 153, 0.36)' : 'rgba(192, 132, 252, 0.65)';
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = ng.quarantined ? 0 : -(now * 0.03);
        ctx.lineWidth = 2.1;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
      }
      ctx.restore();
    }

    drawEntitiesAndNameplates(ctx, now) {
      const items = [];
      if (this.rankBlend < 0.78) {
        const zT = 1.52 * (1 - this.rankBlend * 0.76) + -0.35 * (this.rankBlend * 0.76);
        items.push({ kind: 'landmark', z: zT, depth: this.project(-1.35, -2.75, zT).depth });
      }

      for (const node of this.nodes) {
        if (!node.visible) continue;
        const ez = this.getEffectiveZ(node);
        const dropOffset = (1 - easeOutBack(node.appear)) * 0.62;
        const proj = this.project(node.wx, node.wy, ez + dropOffset);
        const groundProj = this.project(node.wx, node.wy, ez);
        items.push({ kind: 'node', node, ez, proj, groundProj, depth: groundProj.depth });
      }

      items.sort((a, b) => a.depth - b.depth);

      for (const it of items) {
        if (it.kind === 'landmark') {
          this.drawReservoirShed(ctx, it.z);
        } else {
          this.drawNodeHardware(ctx, it.node, it.ez, it.proj, it.groundProj, now);
        }
      }

      for (const it of items) {
        if (it.kind === 'node' && it.node.nameReveal > 0.02) {
          this.drawSideNameplate(ctx, it.node, it.proj);
        }
      }
    }

    drawReservoirShed(ctx, zBase) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - this.rankBlend * 1.25);
      this.drawPrism(ctx, -2.4, -1.2, -3.22, -2.35, zBase, zBase + 0.22, {
        top: '#0284C7', sideA: '#64748B', sideB: '#475569', topStroke: '#7DD3FC'
      });
      this.drawPrism(ctx, -1.0, -0.32, -3.15, -2.45, zBase, zBase + 0.45, {
        top: '#CBD5E1', sideA: '#94A3B8', sideB: '#64748B'
      });
      this.drawPrism(ctx, -1.05, -0.27, -3.2, -2.4, zBase + 0.45, zBase + 0.54, {
        top: '#1D4ED8', sideA: '#2563EB', sideB: '#1E3A8A', topStroke: '#93C5FD'
      });
      ctx.restore();
    }

    drawNodeHardware(ctx, node, ez, proj, groundProj, now) {
      if (this.rankBlend > 0.04) {
        const isFakePillar = node.malicious && !node.quarantined;
        this.drawPrism(
          ctx,
          node.wx - 0.17, node.wx + 0.17,
          node.wy - 0.17, node.wy + 0.17,
          -0.35, ez,
          isFakePillar
            ? { top: 'rgba(244, 63, 94, 0.42)', sideA: 'rgba(225, 29, 72, 0.3)', sideB: 'rgba(190, 18, 60, 0.2)', stroke: 'rgba(253, 164, 175, 0.45)', topStroke: '#FDA4AF' }
            : { top: 'rgba(56, 189, 248, 0.34)', sideA: 'rgba(37, 99, 235, 0.24)', sideB: 'rgba(29, 78, 216, 0.15)', stroke: 'rgba(125, 211, 252, 0.3)', topStroke: 'rgba(186, 230, 253, 0.5)' }
        );
      }

      ctx.save();
      const sc = Math.max(0.01, easeOutBack(node.appear));

      // Newcomer spotlight, Malicious aura, or Blackhole singularity
      if (node.malicious) {
        if (this.blackholeMode && !node.quarantined) {
          for (let ring = 0; ring < 3; ring++) {
            const rSize = 18 + ring * 9 + Math.sin(now * 0.006 + ring) * 2;
            ctx.beginPath();
            ctx.ellipse(groundProj.x, groundProj.y, rSize, rSize * 0.52, 0, 0, Math.PI * 2);
            ctx.fillStyle = ring === 0 ? 'rgba(9, 5, 18, 0.86)' : 'rgba(159, 18, 57, 0.14)';
            ctx.fill();
            ctx.strokeStyle = ring === 0 ? '#F43F5E' : 'rgba(168, 85, 247, 0.55)';
            ctx.lineWidth = ring === 0 ? 2.4 : 1.4;
            ctx.stroke();
          }
        } else if (node.isPortal && !node.quarantined) {
          for (let ring = 0; ring < 2; ring++) {
            const rSize = 18 + ring * 9 + Math.sin(now * 0.007 + ring * 1.4) * 2.5;
            ctx.beginPath();
            ctx.ellipse(groundProj.x, groundProj.y, rSize, rSize * 0.52, 0, 0, Math.PI * 2);
            ctx.fillStyle = ring === 0 ? 'rgba(88, 28, 135, 0.46)' : 'rgba(192, 132, 252, 0.14)';
            ctx.fill();
            ctx.strokeStyle = ring === 0 ? '#E879F9' : '#F43F5E';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        } else {
          const pulse = 23 + Math.sin(now * 0.006) * 4;
          ctx.beginPath();
          ctx.ellipse(groundProj.x, groundProj.y, pulse, pulse * 0.52, 0, 0, Math.PI * 2);
          ctx.fillStyle = node.quarantined
            ? 'rgba(52, 211, 153, 0.14)'
            : node.isSybilGhost
            ? 'rgba(192, 132, 252, 0.2)'
            : 'rgba(244, 63, 94, 0.22)';
          ctx.fill();
          ctx.strokeStyle = node.quarantined ? '#34D399' : node.isSybilGhost ? '#C084FC' : '#F43F5E';
          ctx.setLineDash(node.quarantined || node.isSybilGhost ? [4, 4] : []);
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else if (node.isNewHighlight) {
        const pulse = 22 + Math.sin(now * 0.005) * 4;
        ctx.beginPath();
        ctx.ellipse(groundProj.x, groundProj.y, pulse, pulse * 0.52, 0, 0, Math.PI * 2);
        ctx.fillStyle = node.joined ? 'rgba(52, 211, 153, 0.16)' : 'rgba(251, 191, 36, 0.2)';
        ctx.fill();
        ctx.strokeStyle = node.joined ? '#34D399' : '#FBBF24';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      for (const ar of this.arrivalRings) {
        if (ar.nodeId !== node.id) continue;
        ctx.beginPath();
        ctx.ellipse(groundProj.x, groundProj.y, ar.radius, ar.radius * 0.52, 0, 0, Math.PI * 2);
        ctx.strokeStyle = ar.color;
        ctx.globalAlpha = ar.alpha;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.ellipse(groundProj.x, groundProj.y + 2, 13 * sc, 6.5 * sc, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(2, 6, 14, 0.42)';
      ctx.fill();

      const capColor = node.offline || node.quarantined
        ? '#64748B'
        : node.isSybilGhost
        ? '#C084FC'
        : node.isPortal
        ? '#E879F9'
        : node.malicious
        ? '#F43F5E'
        : node.type === 'root'
        ? '#38BDF8'
        : !node.joined
        ? '#FBBF24'
        : node.type === 'router'
        ? '#60A5FA'
        : node.type === 'valve'
        ? '#22D3EE'
        : '#34D399';

      ctx.translate(proj.x, proj.y);
      ctx.scale(sc, sc);
      if (node.isSybilGhost) {
        ctx.globalAlpha = node.quarantined ? 0.42 : 0.78 + Math.sin(now * 0.01) * 0.1;
      }

      const h = node.type === 'root' ? 26 : node.type === 'router' || node.malicious ? 20 : 16;
      const r = node.type === 'root' ? 11.5 : 9.5;

      ctx.fillStyle = node.isSybilGhost && !node.quarantined
        ? 'rgba(243, 232, 255, 0.85)'
        : node.malicious && !node.quarantined
        ? '#FFE4E6'
        : '#E2E8F0';
      ctx.strokeStyle = node.isSybilGhost ? '#A855F7' : node.malicious ? '#E11D48' : '#475569';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-r, -h, r * 2, h, 5);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -h + 2.5, r, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = capColor;
      ctx.fill();

      if (node.type === 'root' || node.type === 'router' || node.malicious) {
        const mastH = node.type === 'root' ? 22 : 14;
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(0, -h - mastH); ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, -h - mastH, node.type === 'root' ? 4.8 : 3.6, 0, Math.PI * 2);
        ctx.fillStyle = capColor;
        ctx.fill();

        if (node.type === 'root') {
          const halo = 8 + Math.sin(now * 0.004) * 2;
          ctx.beginPath();
          ctx.arc(0, -h - mastH, halo, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawSideNameplate(ctx, node, proj) {
      const t = easeOutCubic(node.nameReveal);
      const dir = node.side === 'left' ? -1 : 1;
      const anchorY = proj.y - (node.type === 'root' ? 22 : 14);
      const lineStart = proj.x + dir * 14;
      const lineEnd = proj.x + dir * (14 + 16 * t);

      ctx.save();
      ctx.globalAlpha = t;

      ctx.strokeStyle = node.malicious
        ? '#F43F5E'
        : node.isNewHighlight && !node.joined
        ? '#FBBF24'
        : 'rgba(148, 163, 184, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(lineStart, anchorY); ctx.lineTo(lineEnd, anchorY); ctx.stroke();

      const subText = node.customBadge
        ? node.customBadge
        : node.offline
        ? 'Signal Lost'
        : node.joined && node.rank
        ? `Rank ${node.rank}`
        : node.isNewHighlight
        ? 'New Node'
        : 'Unjoined';

      ctx.font = '600 11.5px "Space Grotesk", sans-serif';
      const nameW = ctx.measureText(node.name).width;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      const subW = ctx.measureText(subText).width;

      const padX = 9;
      const gap = 7;
      const boxW = padX * 2 + nameW + gap + subW + 8;
      const boxH = 24;
      const rawBoxX = dir > 0 ? lineEnd + 3 : lineEnd - 3 - boxW;
      const boxX = Math.max(12, rawBoxX);
      const boxY = anchorY - boxH * 0.5;

      const isGhostActive = node.isSybilGhost && !node.quarantined;
      const isMalActive = node.malicious && !node.quarantined;
      ctx.fillStyle = isGhostActive
        ? 'rgba(34, 14, 52, 0.92)'
        : isMalActive
        ? 'rgba(38, 12, 22, 0.92)'
        : node.isNewHighlight && !node.joined
        ? 'rgba(30, 24, 12, 0.92)'
        : 'rgba(13, 22, 36, 0.88)';

      ctx.strokeStyle = isGhostActive
        ? '#C084FC'
        : isMalActive
        ? '#F43F5E'
        : node.quarantined
        ? '#34D399'
        : node.isNewHighlight && !node.joined
        ? '#FBBF24'
        : node.joined
        ? 'rgba(56, 189, 248, 0.42)'
        : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.2;

      ctx.beginPath(); ctx.roundRect(boxX, boxY, boxW, boxH, 6); ctx.fill(); ctx.stroke();

      ctx.font = '600 11.5px "Space Grotesk", sans-serif';
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.name, boxX + padX, anchorY + 0.5);

      const pillX = boxX + padX + nameW + gap;
      const pillW = subW + 8;
      const pillH = 15;
      const isWarn = node.offline || node.badgeState === 'warn' || (node.customBadge && node.customBadge.includes('Reset'));
      const isAtk = node.badgeState === 'attack' && !node.quarantined;

      ctx.fillStyle = node.quarantined
        ? 'rgba(52, 211, 153, 0.2)'
        : isAtk
        ? 'rgba(244, 63, 94, 0.24)'
        : isWarn
        ? 'rgba(245, 158, 11, 0.22)'
        : node.joined
        ? 'rgba(56, 189, 248, 0.18)'
        : node.isNewHighlight
        ? 'rgba(251, 191, 36, 0.22)'
        : 'rgba(148, 163, 184, 0.16)';
      ctx.beginPath(); ctx.roundRect(pillX, anchorY - pillH * 0.5, pillW, pillH, 4); ctx.fill();

      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = node.quarantined
        ? '#6EE7B7'
        : isAtk
        ? '#FDA4AF'
        : isWarn
        ? '#FCD34D'
        : node.joined
        ? '#7DD3FC'
        : node.isNewHighlight
        ? '#FCD34D'
        : '#94A3B8';
      ctx.textAlign = 'center';
      ctx.fillText(subText, pillX + pillW * 0.5, anchorY + 0.5);

      // Optional Storing-Mode SRAM Routing Table Fill Gauge underneath Nameplate
      if (typeof node.ramLoad === 'number') {
        const barY = boxY + boxH + 3.5;
        const barH = 5;
        const clampLoad = Math.max(0, Math.min(1, node.ramLoad));
        const isCritical = clampLoad >= 0.85;
        const isMed = clampLoad >= 0.5 && !isCritical;

        ctx.fillStyle = 'rgba(13, 22, 36, 0.92)';
        ctx.strokeStyle = isCritical ? 'rgba(244, 63, 94, 0.65)' : 'rgba(148, 163, 184, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(boxX, barY, boxW, barH, 3);
        ctx.fill();
        ctx.stroke();

        if (clampLoad > 0.01) {
          ctx.fillStyle = isCritical ? '#F43F5E' : isMed ? '#F59E0B' : '#34D399';
          ctx.beginPath();
          ctx.roundRect(boxX + 1, barY + 1, Math.max(4, (boxW - 2) * clampLoad), barH - 2, 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawPackets(ctx) {
      ctx.save();
      for (const p of this.packets) {
        const cur = this.computePacketPos(p, Math.min(1, p.progress));
        if (!cur) continue;
        const pal = PACKET_PALETTE[p.type] || PACKET_PALETTE.DIO;

        const sh = this.project(cur.wx, cur.wy, cur.groundZ);
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(2, 6, 14, 0.35)';
        ctx.fill();

        if (p.history.length > 1) {
          for (let i = 0; i < p.history.length - 1; i++) {
            const hA = this.project(p.history[i].wx, p.history[i].wy, p.history[i].wz);
            const hB = this.project(p.history[i + 1].wx, p.history[i + 1].wy, p.history[i + 1].wz);
            const frac = (i + 1) / p.history.length;
            ctx.strokeStyle = `rgba(${pal.trail}, ${frac * 0.65})`;
            ctx.lineWidth = 1.5 + frac * 4;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(hA.x, hA.y); ctx.lineTo(hB.x, hB.y); ctx.stroke();
          }
        }

        const pt = this.project(cur.wx, cur.wy, cur.wz);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${pal.trail}, 0.28)`; ctx.fill();

        ctx.beginPath(); ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = pal.core; ctx.fill();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();

        ctx.font = '700 10px "JetBrains Mono", monospace';
        const tw = ctx.measureText(p.label).width + 12;
        ctx.fillStyle = pal.pill;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(pt.x - tw * 0.5, pt.y - 25, tw, 16, 4); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, pt.x, pt.y - 16.8);
      }
      ctx.restore();
    }
  }

  window.RPLScene25D = RPLScene25D;
})();

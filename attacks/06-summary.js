/* ==========================================================================
   attacks/06-summary.js
   Combined Interactive Q&A Board for Attacks 5 & 6 (Step 13 on wormhole-sybil.html):
     - Wormhole Attack + Packet Leashes / RTT Distance Bounding
     - Sybil Attack + Hardware Crypto IDs & RSSI Spatial Fingerprinting
   ========================================================================== */
window.RPLRegistry.register({
  steps: [
    {
      act: 2,
      scenario: 2,
      action: 'slide13_wormholeSybilSummary',
      showKey: true,
      caption: 'Attacks 5 &amp; 6 complete — click any tile below to demonstrate Wormhole Tunnels, Packet Leashes, Sybil Clones, or RSSI Checks live!',
      nextLabel: 'Restart Deck',
      slide: {
        pillClass: 'pill-info',
        pillText: 'Attacks 5 & 6 Q&A Board',
        title: 'Wormhole & Sybil Recap',
        lead: 'Click any tile below to trigger its live 2.5D demonstration (press H anytime for full-screen 2.5D):',
        summaryTiles: [
          {
            code: 'Wormhole DIO Tunnel',
            color: '#C084FC',
            demo: 'worm02_tunnelRootDIO',
            desc: 'W2 tunnels Root’s DIO (256) to W1 over a private out-of-band link.'
          },
          {
            code: 'Wormhole Hijack',
            color: '#F43F5E',
            demo: 'slide05_wormholeHow',
            desc: 'Sensors bypass Relays A & B into the fake 1-hop Root shortcut.'
          },
          {
            code: 'Fix: Packet Leashes',
            color: '#34D399',
            demo: 'slide06_wormholeSolution',
            desc: 'Temporal RTT (Δt > 2ms) & Geo Leashes sever W1/W2 tunnel.'
          },
          {
            code: 'Sybil Clones',
            color: '#E879F9',
            demo: 'syb07_spawnPhantomIdentities',
            desc: 'One physical radio M fabricates 3 holographic network identities.'
          },
          {
            code: 'DAO & Parent Poison',
            color: '#F97316',
            demo: 'slide11_sybilImpact',
            desc: 'Fake backup diversity + DAO table overflow in Storing Mode.'
          },
          {
            code: 'Fix: RSSI + HW Cert',
            color: '#2DD4BF',
            demo: 'slide12_sybilSolution',
            desc: 'Same RSSI (-54dBm) & 1-chip-1-key certificates purge clones.'
          }
        ]
      }
    }
  ],

  actions: {
    slide13_wormholeSybilSummary(sim) {
      sim.initTopology('sybil');
      sim.sybilTethers = [
        ['M', 'G1'],
        ['M', 'G2'],
        ['M', 'G3']
      ];
      for (const n of sim.nodes) {
        if (n.isSybilGhost) {
          n.visible = true;
          n.appear = 1;
          n.nameReveal = 1;
          n.quarantined = true;
          n.customBadge = 'Purged Clone ✗';
        } else if (n.id === 'M') {
          n.quarantined = true;
          n.prefParent = null;
          n.customBadge = 'Quarantined ✗';
        } else {
          n.customBadge = 'Verified ✓';
        }
      }
      sim.setCameraTargets({ centerRatio: 0.275, zoom: 0.72, panX: 16, panY: 4, yaw: 0.6, rank: 0 });
    }
  }
});

/* ==========================================================================
   presentation/04-rank-and-trickle.js
   Section 4 (Steps 14–15): 2.5D Rank Elevation Pillars, OF0/MRHOF & Trickle Timer
   ========================================================================== */
window.RPLRegistry.register({
  steps: [
    {
      act: 2,
      action: 'slide14_features',
      showKey: true,
      caption: '2.5D Rank Elevation Pillars &amp; Objective Functions (<code>OF0</code> vs. <code>MRHOF</code>).',
      nextLabel: 'Trickle Timer',
      slide: {
        pillClass: 'pill-info',
        pillText: 'Loop Prevention & Path Cost',
        title: 'Rank & Objective Functions',
        lead: 'Watch the 2.5D nodes lift into Rank Elevation Pillars: every upward hop moves strictly toward lower Rank (256), making routing loops mathematically impossible.',
        points: [
          {
            title: 'Monotonic Rank Gradient',
            body: 'Root starts at <code>256</code>; Rank strictly increases downward (<code>512 &rarr; 819 &rarr; 858</code>). A node only picks a parent with lower Rank.'
          },
          {
            title: 'OF0 (Hop Count) vs. MRHOF (Link Quality)',
            body: '<code>OF0</code> picks the fewest hops, while <code>MRHOF</code> measures real packet retries (<code>ETX</code>) and battery level with hysteresis.'
          }
        ]
      }
    },
    {
      act: 2,
      action: 'slide15_trickle',
      showKey: true,
      caption: 'Trickle Timer (RFC 6206): Quiet exponential sleep when stable; instant reset when topology changes.',
      nextLabel: 'Local Repair',
      slide: {
        pillClass: 'pill-dao',
        pillText: 'IETF RFC 6206 · Battery Saver',
        title: 'The Trickle Timer Algorithm',
        quote: '“Stay silent when neighbors agree; wake up and speak immediately when something changes.”',
        quoteColor: '#34D399',
        points: [
          {
            title: '1. Exponential Backoff (Stable Network)',
            body: 'When a router hears consistent neighbor <code>DIO</code>s, it suppresses redundant beacons and <strong>doubles</strong> its timer (<code>Imin &rarr; 2&times; &rarr; 4&times; &rarr; Imax</code>).'
          },
          {
            title: '2. Instant Reset to Imin (Fast Reaction)',
            body: 'Receiving a newcomer’s <code>DIS</code>, parent change, or new DODAG Version immediately resets the timer to <code>Imin</code> (milliseconds).'
          }
        ],
        trickleBar: true
      }
    }
  ],

  actions: {
    slide14_features(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      sim.setCameraTargets({ centerRatio: 0.295, zoom: 0.73, panX: 28, panY: 16, yaw: 0.63, rank: 1 });
      sim.later(() => {
        sim.spawnChain(['SNew', 'R2', 'Root'], 'DATA', 'Rank ↓ Upward', 580);
      }, 420);
    },

    slide15_trickle(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.74, panX: 22, panY: 2, yaw: 0.59, rank: 0 });

      for (const n of sim.nodes) {
        if (n.visible) n.customBadge = 'I = 64s';
      }
      sim.getNode('SNew').customBadge = 'DIS Probe';

      sim.later(() => {
        sim.emitRipple('SNew', '#FBBF24');
        sim.spawnPacket('SNew', 'R2', 'DIS', 'DIS (Wake)', 50, () => {
          const r2 = sim.getNode('R2');
          r2.customBadge = 'Reset 0.5s!';
          sim.emitRipple('R2', '#38BDF8');
          sim.spawnPacket('R2', 'SNew', 'DIO', 'Fast DIO', 90);
        });
        sim.spawnPacket('SNew', 'S2', 'DIS', 'DIS (Wake)', 140, () => {
          const s2 = sim.getNode('S2');
          s2.customBadge = 'Reset 0.5s!';
          sim.emitRipple('S2', '#38BDF8');
          sim.spawnPacket('S2', 'SNew', 'DIO', 'Fast DIO', 90);
        });
      }, 420);
    }
  }
});

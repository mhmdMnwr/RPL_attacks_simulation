/* ==========================================================================
   presentation/05-repairs-and-summary.js
   Section 5 (Steps 16–18): Local Repair, Global Repair & Final Summary Board
   ========================================================================== */
window.RPLRegistry.register({
  steps: [
    {
      act: 2,
      action: 'slide16_localRepair',
      showKey: true,
      caption: 'Local Repair: When <strong>Solar Relay A</strong> loses signal, children switch locally to Backup Parent <strong>Solar Relay B</strong>.',
      nextLabel: 'Global Repair',
      slide: {
        pillClass: 'pill-dis',
        pillText: 'Self-Healing · Localized Fix',
        title: 'Local Repair (Fast Backup Failover)',
        lead: 'When weather or an obstacle blocks a single link (watch Solar Relay A on the left), RPL heals the affected branch locally without waking the entire network:',
        points: [
          {
            title: 'Instant Backup Parent Promotion',
            body: '<strong>Soil Sensor 2</strong> immediately switches from offline Relay A to its pre-validated Backup Parent (<strong>Solar Relay B</strong>), and Sensor 1 routes via Sensor 2.'
          },
          {
            title: 'Sub-DODAG Poisoning & DAO Refresh',
            body: 'If no backup exists, a node advertises <code>Rank = &infin;</code> to prevent loops, probes via <code>DIS</code>, and sends an updated <code>DAO</code> (plus a <code>No-Path DAO</code> to clear the old route).'
          },
          {
            title: 'Key Benefit: Zero Network-Wide Flood',
            body: 'Repairs happen in milliseconds while unaffected branches stay asleep—though paths may temporarily take slightly longer detours.'
          }
        ]
      }
    },
    {
      act: 2,
      action: 'slide17_globalRepair',
      showKey: true,
      caption: 'Global Repair: <strong>Border Router</strong> increments <code>DODAG Version 1 &rarr; 2</code> to rebuild optimal paths everywhere.',
      nextLabel: 'Final Summary',
      slide: {
        pillClass: 'pill-purple',
        pillText: 'DODAGVersionNumber++ · Full Optimization',
        title: 'Global Repair (Network-Wide Rebuild)',
        lead: 'After multiple local detours or major topology shifts, the DODAG Root can cleanly re-optimize the entire mesh from the top down:',
        points: [
          {
            title: 'Triggered Exclusively by the DODAG Root',
            body: 'The <strong>Border Router</strong> increments <code>DODAGVersionNumber</code> (<code>Ver 1 &rarr; Ver 2</code>) and broadcasts a new <code>DIO (Ver 2)</code>.'
          },
          {
            title: 'Clean Re-Convergence',
            body: 'All Trickle timers reset to <code>Imin</code>. Every node recalculates fresh minimum Ranks, restores shortest upward parents, and refreshes <code>DAO</code> tables.'
          },
          {
            title: 'Local vs. Global Trade-off',
            body: '<strong>Local Repair</strong> is fast and energy-cheap for single link drops; <strong>Global Repair</strong> costs more radio energy so it runs sparingly to restore optimal routes.'
          }
        ]
      }
    },
    {
      act: 2,
      action: 'slide18_summary',
      showKey: true,
      caption: 'Presentation complete — click any tile to replay live, or click <strong>Go to Attacks</strong>!',
      nextLabel: 'Restart',
      slide: {
        pillClass: 'pill-info',
        pillText: 'Interactive Q&A Board',
        title: 'Complete RPL Summary',
        lead: 'Click any mechanism below to trigger its live demonstration on the 2.5D vineyard (press H anytime to view full-screen):',
        summaryTiles: [
          {
            code: 'DIS · 0x00',
            color: '#F59E0B',
            demo: 'slide11_dis',
            desc: 'Multicast probe sent by a newcomer to wake nearby routers.'
          },
          {
            code: 'DIO · 0x01',
            color: '#38BDF8',
            demo: 'slide12_dio',
            desc: 'Advertises Rank, Version & OF downward to build upward routes.'
          },
          {
            code: 'DAO & DAO-ACK',
            color: '#34D399',
            demo: 'slide13_dao',
            desc: 'Unicast upward registration & ack building downward routes.'
          },
          {
            code: 'Trickle Timer',
            color: '#6EE7B7',
            demo: 'slide15_trickle',
            desc: 'Doubles sleep interval when consistent; resets to Imin on change.'
          },
          {
            code: 'Local Repair',
            color: '#FBBF24',
            demo: 'slide16_localRepair',
            desc: 'Instant local failover to Backup Parent without flooding the mesh.'
          },
          {
            code: 'Global Repair',
            color: '#C4B5FD',
            demo: 'slide17_globalRepair',
            desc: 'Root increments Version++ to rebuild optimal shortest paths.'
          }
        ]
      }
    }
  ],

  actions: {
    slide16_localRepair(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      sim.setCameraTargets({ centerRatio: 0.295, zoom: 0.75, panX: 28, panY: 4, yaw: 0.59, rank: 0 });

      sim.later(() => {
        const r1 = sim.getNode('R1');
        r1.offline = true;
        r1.joined = false;
        r1.prefParent = null;
        r1.customBadge = 'Signal Lost';
        sim.emitArrivalRing('R1', '#F59E0B');

        const s1 = sim.getNode('S1');
        const s2 = sim.getNode('S2');
        s1.prefParent = null;
        s2.prefParent = null;

        sim.later(() => {
          s2.prefParent = 'R2';
          s2.backupParent = null;
          s2.rank = 864;
          s2.customBadge = 'Via Backup R2';
          s2.linkGrow = 0.01;

          s1.prefParent = 'S2';
          s1.backupParent = null;
          s1.rank = 1120;
          s1.customBadge = 'Local Reroute';
          s1.linkGrow = 0.01;

          sim.spawnChain(['S2', 'R2', 'Root'], 'DAO', 'Repair DAO', 500);
          sim.later(() => {
            sim.spawnChain(['S1', 'S2', 'R2'], 'DAO', 'Repair DAO', 500);
          }, 260);
        }, 420);
      }, 300);
    },

    slide17_globalRepair(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      const r1 = sim.getNode('R1');
      const s1 = sim.getNode('S1');
      const s2 = sim.getNode('S2');
      s2.prefParent = 'R2';
      s2.rank = 864;
      s1.prefParent = 'S2';
      s1.rank = 1120;

      sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.73, panX: 22, panY: 6, yaw: 0.6, rank: 0 });
      sim.getNode('Root').customBadge = 'Ver 2 · 256';

      sim.later(() => {
        sim.emitRipple('Root', '#A78BFA');
        sim.spawnPacket('Root', 'R1', 'DIO', 'DIO (Ver 2)', 60, () => {
          r1.customBadge = 'Ver 2 · 512';
          sim.emitRipple('R1', '#38BDF8');
          sim.spawnPacket('R1', 'S1', 'DIO', 'DIO (Ver 2)', 70, () => {
            s1.prefParent = 'R1';
            s1.backupParent = 'S2';
            s1.rank = 806;
            s1.customBadge = 'Ver 2 · 806';
            s1.linkGrow = 0.01;
          });
          sim.spawnPacket('R1', 'S2', 'DIO', 'DIO (Ver 2)', 140, () => {
            s2.prefParent = 'R1';
            s2.backupParent = 'R2';
            s2.rank = 819;
            s2.customBadge = 'Ver 2 · 819';
            s2.linkGrow = 0.01;
            sim.spawnChain(['S2', 'R1', 'Root'], 'DAO', 'DAO (Ver 2)', 480);
          });
        });

        sim.spawnPacket('Root', 'R2', 'DIO', 'DIO (Ver 2)', 150, () => {
          const r2 = sim.getNode('R2');
          r2.customBadge = 'Ver 2 · 538';
          sim.emitRipple('R2', '#38BDF8');
          sim.spawnPacket('R2', 'SNew', 'DIO', 'DIO (Ver 2)', 80, () => {
            sim.getNode('SNew').customBadge = 'Ver 2 · 858';
          });
          sim.spawnPacket('R2', 'V1', 'DIO', 'DIO (Ver 2)', 140, () => {
            sim.getNode('V1').customBadge = 'Ver 2 · 845';
          });
        });
      }, 280);
    },

    slide18_summary(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      sim.waterActive = true;
      sim.setCameraTargets({ centerRatio: 0.295, zoom: 0.74, panX: 26, panY: 4, yaw: 0.6, rank: 0 });
    }
  }
});

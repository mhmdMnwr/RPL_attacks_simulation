/* ==========================================================================
   presentation/02-new-node-join.js
   Section 2 (Steps 06–09): New Node Appears (DIS -> DIO -> DAO & Irrigation)
   ========================================================================== */
window.RPLRegistry.register({
  steps: [
    {
      act: 1,
      action: 'step06_newNodeAppears',
      showKey: true,
      caption: 'A brand-new device appears in the lower valley: <strong>New Frost Sensor</strong> (unjoined).',
      nextLabel: 'Send DIS Solicitation'
    },
    {
      act: 1,
      action: 'step07_newNodeDIS',
      showKey: true,
      caption: '<strong>New Frost Sensor</strong> broadcasts <code>DIS</code> (“Any network nearby?”) instead of waiting for a slow timer.',
      nextLabel: 'Neighbors Reply DIO'
    },
    {
      act: 1,
      action: 'step08_neighborsReplyDIO',
      showKey: true,
      caption: 'Neighbors wake up and reply with <code>DIO</code>; <strong>New Frost Sensor</strong> joins via <strong>Solar Relay B</strong>.',
      nextLabel: 'Register DAO & Irrigate'
    },
    {
      act: 1,
      action: 'step09_newNodeDAOAndFlow',
      showKey: true,
      caption: '<strong>New Frost Sensor</strong> confirms its path with <code>DAO / DAO-ACK</code>, reports data up, and triggers irrigation down!',
      nextLabel: 'Explain RPL & Messages'
    }
  ],

  actions: {
    step06_newNodeAppears(sim) {
      sim.setBaseFieldInstant(true, true, 'none');
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.03, panX: 14, panY: -10, yaw: 0.55, rank: 0 });
      sim.revealNodeAnimated('SNew', 160, true);
    },

    step07_newNodeDIS(sim) {
      sim.setBaseFieldInstant(true, true, 'unjoined');
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.03, panX: 14, panY: -10, yaw: 0.55, rank: 0 });
      sim.emitRipple('SNew', '#FBBF24');
      sim.spawnPacket('SNew', 'S2', 'DIS', 'DIS', 60);
      sim.spawnPacket('SNew', 'R2', 'DIS', 'DIS', 160);
      sim.spawnPacket('SNew', 'V1', 'DIS', 'DIS', 240);
    },

    step08_neighborsReplyDIO(sim) {
      sim.setBaseFieldInstant(true, true, 'unjoined');
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.03, panX: 12, panY: -10, yaw: 0.56, rank: 0 });
      sim.emitRipple('R2', '#38BDF8');
      sim.later(() => sim.emitRipple('S2', '#38BDF8'), 180);

      sim.spawnPacket('R2', 'SNew', 'DIO', 'DIO (538)', 80);
      sim.spawnPacket('S2', 'SNew', 'DIO', 'DIO (819)', 240, () => {
        const sn = sim.getNode('SNew');
        sn.joined = true;
        sn.rank = 858;
        sn.prefParent = 'R2';
        sn.backupParent = 'S2';
        sn.linkGrow = 0.01;
      });
    },

    step09_newNodeDAOAndFlow(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: -4, yaw: 0.58, rank: 0 });

      sim.spawnPacket('SNew', 'R2', 'DAO', 'DAO', 50, () => {
        sim.spawnPacket('R2', 'Root', 'DAO', 'DAO', 60);
        sim.spawnPacket('R2', 'SNew', 'DAO-ACK', 'DAO-ACK', 110, () => {
          sim.spawnChain(['SNew', 'R2', 'Root'], 'DATA', 'DATA 2.1°C', 520, () => {
            sim.spawnChain(['Root', 'R2', 'V1'], 'CMD', 'OPEN VALVE', 520, () => {
              sim.waterActive = true;
            });
          });
        });
      });
    }
  }
});

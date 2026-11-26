/* ==========================================================================
   presentation/01-dodag-creation.js
   Section 1 (Steps 01–05): Node Appearance & Live DODAG Construction
   ========================================================================== */
window.RPLRegistry.register({
  topology: 'standard',

  steps: [
    {
      act: 1,
      action: 'step01_rootAppear',
      showKey: false,
      caption: 'Smart Vineyard Ridge: <strong>Border Router (Root)</strong> appears at base <code>Rank 256</code>.',
      nextLabel: 'Place Field Nodes'
    },
    {
      act: 1,
      action: 'step02_fieldNodesAppear',
      showKey: false,
      caption: 'Field relays, soil probes, and the drip valve appear with their names beside them—unconnected.',
      nextLabel: 'Send Root DIO'
    },
    {
      act: 1,
      action: 'step03_rootDIO',
      showKey: true,
      caption: '<strong>Border Router</strong> broadcasts <code>DIO</code>; <strong>Solar Relay A</strong> &amp; <strong>Solar Relay B</strong> lock upward routes.',
      nextLabel: 'Propagate Relay DIOs'
    },
    {
      act: 1,
      action: 'step04_relaysDIO',
      showKey: true,
      caption: 'Relays forward <code>DIO</code> down the terraces—sensors choose Preferred (solid) and Backup (dashed) parents.',
      nextLabel: 'Send Upward DAO'
    },
    {
      act: 1,
      action: 'step05_childrenDAO',
      showKey: true,
      caption: 'Nodes send <code>DAO</code> upward and receive <code>DAO-ACK</code> so downward routes are registered. DODAG complete!',
      nextLabel: 'New Node Appears'
    }
  ],

  actions: {
    step01_rootAppear(sim) {
      sim.initTopology('standard');
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.02, panY: 10, yaw: 0.58, rank: 0 });
      sim.revealNodeAnimated('Root', 120, false);
    },

    step02_fieldNodesAppear(sim) {
      sim.initTopology('standard');
      sim.setNodeInstant('Root', { visible: true, joined: true, rank: 256 });
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panY: 0, yaw: 0.58, rank: 0 });
      ['R1', 'R2', 'S1', 'S2', 'V1'].forEach((id, idx) => {
        sim.revealNodeAnimated(id, 90 + idx * 140, false);
      });
    },

    step03_rootDIO(sim) {
      sim.setBaseFieldInstant(false, false, 'none');
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.02, panY: 8, yaw: 0.58, rank: 0 });
      sim.emitRipple('Root', '#38BDF8');

      sim.spawnPacket('Root', 'R1', 'DIO', 'DIO (Rank 256)', 80, () => {
        const r1 = sim.getNode('R1');
        r1.joined = true;
        r1.rank = 512;
        r1.prefParent = 'Root';
        r1.linkGrow = 0.01;
      });

      sim.spawnPacket('Root', 'R2', 'DIO', 'DIO (Rank 256)', 220, () => {
        const r2 = sim.getNode('R2');
        r2.joined = true;
        r2.rank = 538;
        r2.prefParent = 'Root';
        r2.linkGrow = 0.01;
      });
    },

    step04_relaysDIO(sim) {
      sim.setBaseFieldInstant(true, false, 'none');
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panY: -4, yaw: 0.58, rank: 0 });
      sim.emitRipple('R1', '#38BDF8');
      sim.later(() => sim.emitRipple('R2', '#38BDF8'), 220);

      sim.spawnPacket('R1', 'S1', 'DIO', 'DIO (512)', 80, () => {
        const s1 = sim.getNode('S1');
        s1.joined = true;
        s1.rank = 806;
        s1.prefParent = 'R1';
        s1.linkGrow = 0.01;
      });

      sim.spawnPacket('R1', 'S2', 'DIO', 'DIO (512)', 180, () => {
        const s2 = sim.getNode('S2');
        s2.joined = true;
        s2.rank = 819;
        s2.prefParent = 'R1';
        s2.backupParent = 'R2';
        s2.linkGrow = 0.01;
        sim.getNode('S1').backupParent = 'S2';
      });

      sim.spawnPacket('R2', 'S2', 'DIO', 'DIO (538)', 280);
      sim.spawnPacket('R2', 'V1', 'DIO', 'DIO (538)', 340, () => {
        const v1 = sim.getNode('V1');
        v1.joined = true;
        v1.rank = 845;
        v1.prefParent = 'R2';
        v1.backupParent = 'S2';
        v1.linkGrow = 0.01;
      });
    },

    step05_childrenDAO(sim) {
      sim.setBaseFieldInstant(true, true, 'none');
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panY: 0, yaw: 0.58, rank: 0 });

      [
        ['S1', 'R1', 60],
        ['S2', 'R1', 200],
        ['V1', 'R2', 320]
      ].forEach(([child, parent, delay]) => {
        sim.spawnPacket(child, parent, 'DAO', 'DAO', delay, () => {
          sim.spawnPacket(parent, 'Root', 'DAO', 'DAO', 80);
          sim.spawnPacket(parent, child, 'DAO-ACK', 'DAO-ACK', 140);
        });
      });
    }
  }
});

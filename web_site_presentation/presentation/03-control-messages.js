/* ==========================================================================
   presentation/03-control-messages.js
   Section 3 (Steps 10–13): RPL Overview & Control Messages (DIS, DIO, DAO, ACK)
   ========================================================================== */
window.RPLRegistry.register({
  steps: [
    {
      act: 2,
      action: 'slide10_overview',
      showKey: true,
      caption: 'Overview: Why constrained IoT meshes use RPL and a loop-free DODAG.',
      nextLabel: 'Message 1: DIS',
      slide: {
        pillClass: 'pill-info',
        pillText: 'RPL · IETF RFC 6550',
        title: 'Routing for Low-Power & Lossy Networks',
        lead: 'RPL is an IPv6 distance-vector protocol built specifically for tiny battery sensors communicating over unstable wireless links (IEEE 802.15.4 / 6LoWPAN).',
        points: [
          {
            title: 'DODAG Topology (Loop-Free Graph)',
            body: 'Organizes all devices toward one gateway (<code>DODAG Root</code>) while keeping pre-validated <strong>Backup Parents</strong> ready.'
          },
          {
            title: 'Three Traffic Patterns',
            body: 'Supports <code>MP2P</code> (sensors up to Root), <code>P2MP</code> (commands down to actuators), and <code>P2P</code> (sensor-to-actuator).'
          },
          {
            title: 'Built for Multi-Year Battery Life',
            body: 'Separates data forwarding from control beacons so radios sleep over 99% of the time when topology is calm.'
          }
        ]
      }
    },
    {
      act: 2,
      action: 'slide11_dis',
      showKey: true,
      caption: 'Control Message 1 of 4: <code>DIS</code> — Soliciting nearby routers when a new node appears.',
      nextLabel: 'Message 2: DIO',
      slide: {
        pillClass: 'pill-dis',
        pillText: 'ICMPv6 Type 155 · Code 0x00',
        title: 'DIS — DODAG Information Solicitation',
        quote: '“Hello? I just powered on and have no parent yet. Is any RPL router within radio range?”',
        quoteColor: '#F59E0B',
        points: [
          {
            title: 'When It Is Sent',
            body: 'Multicast to <code>ff02::1a</code> when a new node appears—so it joins in milliseconds instead of waiting for a sleeping Trickle timer.'
          },
          {
            title: 'Effect on Neighbors',
            body: 'Nearby routers reset their Trickle interval to minimum (<code>Imin</code>) and answer immediately with fresh <code>DIO</code> offers.'
          }
        ],
        fields: [
          { sub: 'Type', val: '155' },
          { sub: 'Code', val: '0x00 (DIS)' },
          { sub: 'Cast', val: 'Multicast' },
          { sub: 'Option', val: 'Solicited Info' }
        ]
      }
    },
    {
      act: 2,
      action: 'slide12_dio',
      showKey: true,
      caption: 'Control Message 2 of 4: <code>DIO</code> — Building and maintaining Upward Routes.',
      nextLabel: 'Messages 3 & 4: DAO',
      slide: {
        pillClass: 'pill-dio',
        pillText: 'ICMPv6 Type 155 · Code 0x01',
        title: 'DIO — DODAG Information Object',
        quote: '“Join Vineyard DODAG Version 1. My Rank is 538 using MRHOF—forward upward through me to reach the Root.”',
        quoteColor: '#38BDF8',
        points: [
          {
            title: 'Builds Upward Routes (MP2P)',
            body: 'Emitted first by the <strong>Border Router</strong>, then propagated downward by routers according to the Trickle Timer.'
          },
          {
            title: 'Parent Selection',
            body: 'Receivers compute their own <code>Rank</code> from neighbor DIOs, lock onto the best <strong>Preferred Parent</strong>, and keep runner-ups as Backup Parents.'
          }
        ],
        fields: [
          { sub: 'Code', val: '0x01 (DIO)' },
          { sub: 'ID / Ver', val: 'Instance · Ver' },
          { sub: 'Distance', val: '16-bit Rank' },
          { sub: 'Root IPv6', val: '128b DODAGID' }
        ]
      }
    },
    {
      act: 2,
      action: 'slide13_dao',
      showKey: true,
      caption: 'Control Messages 3 &amp; 4: <code>DAO</code> and <code>DAO-ACK</code> — Establishing Downward Routes.',
      nextLabel: 'Rank & Objective Functions',
      slide: {
        pillClass: 'pill-dao',
        pillText: 'Codes 0x02 (DAO) & 0x03 (DAO-ACK)',
        title: 'DAO & DAO-ACK — Downward Routing',
        quote: '“I joined under Solar Relay B—send downward commands for my IPv6 address down this branch.”',
        quoteColor: '#34D399',
        points: [
          {
            title: 'Storing vs. Non-Storing Modes',
            body: 'In <strong>Storing Mode</strong>, each parent keeps a small child table. In <strong>Non-Storing Mode</strong>, <code>DAO</code> goes to the Root for zero-RAM source routing.'
          },
          {
            title: 'DAO-ACK (Code 0x03)',
            body: 'Unicast confirmation returned to the child when the <code>K</code> flag is set, guaranteeing reliable downward registration.'
          }
        ],
        fields: [
          { sub: 'Code', val: '0x02 / 0x03' },
          { sub: 'Flag', val: 'K = 1 (Ack)' },
          { sub: 'Payload', val: 'RPL Target IPv6' },
          { sub: 'Freshness', val: 'DAOSequence' }
        ]
      }
    }
  ],

  actions: {
    slide10_overview(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      sim.waterActive = true;
      sim.setCameraTargets({ centerRatio: 0.295, zoom: 0.74, panX: 26, panY: 6, yaw: 0.6, rank: 0 });
    },

    slide11_dis(sim) {
      sim.setBaseFieldInstant(true, true, 'unjoined');
      sim.setCameraTargets({ centerRatio: 0.295, zoom: 0.78, panX: 32, panY: -8, yaw: 0.56, rank: 0 });
      sim.later(() => {
        sim.emitRipple('SNew', '#FBBF24');
        sim.spawnPacket('SNew', 'S2', 'DIS', 'DIS (0x00)', 50);
        sim.spawnPacket('SNew', 'R2', 'DIS', 'DIS (0x00)', 160);
      }, 260);
    },

    slide12_dio(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      sim.setCameraTargets({ centerRatio: 0.295, zoom: 0.74, panX: 26, panY: 6, yaw: 0.6, rank: 0 });
      sim.later(() => {
        sim.emitRipple('Root', '#38BDF8');
        sim.spawnPacket('Root', 'R1', 'DIO', 'DIO (256)', 60, () => {
          sim.emitRipple('R1', '#38BDF8');
          sim.spawnPacket('R1', 'S1', 'DIO', 'DIO (512)', 70);
          sim.spawnPacket('R1', 'S2', 'DIO', 'DIO (512)', 140);
        });
        sim.spawnPacket('Root', 'R2', 'DIO', 'DIO (256)', 160, () => {
          sim.emitRipple('R2', '#38BDF8');
          sim.spawnPacket('R2', 'SNew', 'DIO', 'DIO (538)', 70);
          sim.spawnPacket('R2', 'V1', 'DIO', 'DIO (538)', 140);
        });
      }, 260);
    },

    slide13_dao(sim) {
      sim.setBaseFieldInstant(true, true, 'joined');
      sim.setCameraTargets({ centerRatio: 0.295, zoom: 0.74, panX: 26, panY: 4, yaw: 0.6, rank: 0 });
      sim.later(() => {
        sim.spawnPacket('SNew', 'R2', 'DAO', 'DAO (0x02)', 60, () => {
          sim.spawnPacket('R2', 'Root', 'DAO', 'DAO (0x02)', 70);
          sim.spawnPacket('R2', 'SNew', 'DAO-ACK', 'DAO-ACK (0x03)', 140);
        });
        sim.spawnPacket('V1', 'R2', 'DAO', 'DAO (0x02)', 220, () => {
          sim.spawnPacket('R2', 'V1', 'DAO-ACK', 'DAO-ACK (0x03)', 140);
        });
      }, 260);
    }
  }
});

/* ==========================================================================
   attacks/04-dis-flooding-attack.js
   Attack Scenario 4 (Steps 09–13 on version-attack.html):
     - DIS Flooding Attack (Control-Plane Solicitation Barrage & Battery Drain)
     - Solution: DIS Rate-Limiting, Trickle Reset Cooldown & Authentication
   ========================================================================== */
(function () {
  'use strict';

  const VICTIMS = ['R1', 'R2', 'S1', 'S2', 'SNew', 'V1'];

  function runDISFloodStorm(sim, centerRatio, zoom, panX, panY, showBatteryDrop) {
    sim.initTopology('attacks');
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.58, rank: 0 });

    const m = sim.getNode('M');
    m.prefParent = null; // Attacker spamming multicast DIS probes without joining cleanly
    m.customBadge = 'DIS Flooder!';
    m.badgeState = 'attack';

    let batteryPct = 86;

    const fireDISWave = () => {
      sim.emitRipple('M', '#F43F5E');
      sim.later(() => sim.emitRipple('M', '#F97316'), 220);

      if (showBatteryDrop) {
        batteryPct = Math.max(12, batteryPct - 18);
      }

      VICTIMS.forEach((id, idx) => {
        sim.spawnPacket('M', id, 'FAKE', 'DIS Flood!', idx * 65, () => {
          const v = sim.getNode(id);
          v.badgeState = 'warn';
          v.customBadge = showBatteryDrop
            ? `I=0.5s · ${batteryPct}%`
            : 'Reset I=0.5s!';

          // Forced amplified DIO broadcast reply from every victim!
          if (showBatteryDrop) {
            sim.emitRipple(id, '#38BDF8');
            sim.spawnPacket(id, 'M', 'DIO', 'Forced DIO', 55);
          }
        });
      });
    };

    fireDISWave();
    sim.every(fireDISWave, 1850);
  }

  function runDISRateLimitDefense(sim, centerRatio, zoom, panX, panY) {
    sim.initTopology('attacks');
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.59, rank: 0 });

    const m = sim.getNode('M');
    m.prefParent = null;
    m.customBadge = 'Spamming DIS';
    m.badgeState = 'attack';

    VICTIMS.forEach((id) => {
      const v = sim.getNode(id);
      v.customBadge = 'Cooldown 64s';
      v.badgeState = 'ok';
    });

    const testFloodBlocked = () => {
      if (m.quarantined) return;
      sim.emitRipple('M', '#F43F5E');

      ['R1', 'R2', 'S2', 'SNew'].forEach((id, idx) => {
        sim.spawnPacket('M', id, 'FAKE', 'DIS Spam', idx * 75, () => {
          const v = sim.getNode(id);
          v.customBadge = 'Rate Limit ✓';
          v.badgeState = 'ok';

          if (idx === 1) {
            sim.spawnPacket('R2', 'M', 'CHECK', 'Muted (Rate > Max)', 60, () => {
              m.quarantined = true;
              m.customBadge = 'Throttled / Muted ✗';
              sim.emitRipple('M', '#34D399');
              VICTIMS.forEach((vid) => {
                sim.getNode(vid).customBadge = 'Sleep 64s ✓';
              });
            });
          }
        });
      });
    };

    sim.later(testFloodBlocked, 240);
  }

  window.RPLRegistry.register({
    steps: [
      /* ================= ACT I: PURE 2.5D DIS FLOODING & SOLUTION ================= */
      {
        act: 1,
        scenario: 2,
        action: 'dis09_spamBarrage',
        showKey: true,
        caption: 'Attack 4 — <strong>DIS Flooding Attack:</strong> <strong>Malicious Node (M)</strong> spams rapid-fire multicast <code>DIS</code> probes across the vineyard.',
        nextLabel: 'Watch DIO Amplification'
      },
      {
        act: 1,
        scenario: 2,
        action: 'dis10_amplificationDrain',
        showKey: true,
        banner: {
          kind: 'attack',
          tag: 'Amplification & Battery Exhaustion',
          title: 'Continuous Trickle Resets & Forced DIO Storms',
          text: 'Every multicast DIS forces nearby routers to reset Trickle to Imin (0.5s) and reply with heavy DIO packets—jamming the radio channel and draining batteries!'
        },
        caption: '<strong>Impact:</strong> Neighbors stay pinned at <code>I = 0.5s</code>, flooding forced <code>DIO</code> replies and rapidly draining battery power!',
        nextLabel: 'Apply Rate-Limit Solution'
      },
      {
        act: 1,
        scenario: 2,
        action: 'dis11_rateLimitFix25D',
        showKey: true,
        banner: {
          kind: 'defense',
          tag: 'Attack 4 Solution',
          title: 'Solution: DIS Rate-Limiting, Trickle Cooldown & Auth',
          text: 'Routers enforce a DIS cooldown threshold—ignoring excess DIS bursts, keeping Trickle timers asleep at 64s, and muting the flooding source!'
        },
        caption: '<strong>Solution Applied:</strong> <strong>DIS Rate-Limiting &amp; Trickle Cooldown</strong> drop excess probes, mute <strong>M</strong>, and preserve 64s battery sleep!',
        nextLabel: 'DIS Flooding Slides'
      },

      /* ================= ACT II: SPLIT-STAGE SLIDES + LIVE 2.5D ================= */
      {
        act: 2,
        scenario: 2,
        action: 'slide12_disFloodExplain',
        showKey: true,
        caption: 'Attack 4 Explained: How <code>DIS</code> solicitation spam turns Trickle against itself.',
        nextLabel: 'DIS Flooding Solution',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'Attack Scenario 4 · Solicitation DoS',
          title: 'DIS Flooding Attack',
          quote: '“Hey! Any network nearby? Any network nearby? Any network nearby?—100 times per second!”',
          quoteColor: '#F43F5E',
          points: [
            {
              title: '1. Abusing Newcomer Discovery',
              body: 'Normally, a sensor sends one multicast <code>DIS (0x00)</code> at boot. An attacker <strong>M</strong> broadcasts continuous high-rate <code>DIS</code> floods across link-local multicast (<code>ff02::1a</code>).'
            },
            {
              title: '2. Trickle Pinning & DIO Amplification',
              body: 'Each received <code>DIS</code> resets neighbor Trickle timers back to <code>Imin</code> and triggers much larger <code>DIO</code> broadcast replies—congesting 802.15.4 airwaves.'
            },
            {
              title: '3. Rapid Energy Depletion',
              body: 'Victim routers can never enter radio sleep mode, exhausting coin-cell batteries and starving legitimate IoT data.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 2,
        action: 'slide13_disFloodSolution',
        showKey: true,
        caption: 'Attack 4 Mitigation: <strong>DIS Rate-Limiting, Adaptive Trickle Cooldown &amp; Authenticated DIS</strong>.',
        nextLabel: 'Attacks 3 & 4 Summary',
        slide: {
          pillClass: 'pill-dao',
          pillText: 'Attack 4 Solution · Flood Suppression',
          title: 'Fix: DIS Rate-Limiting & Trickle Cooldown',
          lead: 'RPL hardens neighbor discovery so solicitation bursts cannot force endless Trickle resets:',
          points: [
            {
              title: '1. DIS Rate-Limiting & Cooldown Window',
              body: 'Routers cap how frequently they respond to <code>DIS</code> messages (token bucket / minimum cooldown). Excess <code>DIS</code> packets are silently dropped without resetting Trickle.'
            },
            {
              title: '2. Adaptive Trickle Suppression & Blacklisting',
              body: 'Tunes Trickle redundancy constant <code>k</code> under abnormal solicitation rates and blacklists/mutes neighbor MAC addresses exceeding the threshold.'
            },
            {
              title: '3. Authenticated DIS (Secure RPL / 802.15.4)',
              body: 'Link-layer <code>AES-128-CCM</code> or Secure RPL (<code>Code 0x80</code>) blocks external unauthenticated nodes from injecting <code>DIS</code> floods.'
            }
          ]
        }
      }
    ],

    actions: {
      dis09_spamBarrage(sim) {
        runDISFloodStorm(sim, 0.5, 1.0, 0, 2, false);
      },

      dis10_amplificationDrain(sim) {
        runDISFloodStorm(sim, 0.54, 0.99, 10, 6, true);
      },

      dis11_rateLimitFix25D(sim) {
        runDISRateLimitDefense(sim, 0.54, 0.99, 10, 6);
      },

      slide12_disFloodExplain(sim) {
        runDISFloodStorm(sim, 0.275, 0.72, 16, 4, true);
      },

      slide13_disFloodSolution(sim) {
        runDISRateLimitDefense(sim, 0.275, 0.72, 16, 4);
      }
    }
  });
})();

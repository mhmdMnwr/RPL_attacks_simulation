/* ==========================================================================
   attacks/04-summary.js
   Combined Interactive Q&A Board for Attacks 3 & 4 (Step 14 on version-attack.html):
     - DODAG Version Number Attack + One-Way Hash Chains (VeRA)
     - DIS Flooding Attack + DIS Rate-Limiting & Trickle Cooldown
   ========================================================================== */
window.RPLRegistry.register({
  steps: [
    {
      act: 2,
      scenario: 2,
      action: 'slide14_exhaustionSummary',
      showKey: true,
      caption: 'Attacks 3 &amp; 4 complete — click any tile below to demonstrate Version Spoofing, VeRA, DIS Flooding, or Rate-Limiting live!',
      nextLabel: 'Restart Deck',
      slide: {
        pillClass: 'pill-info',
        pillText: 'Attacks 3 & 4 Q&A Board',
        title: 'Version & DIS Flooding Recap',
        lead: 'Click any tile below to trigger its live 2.5D demonstration (press H anytime for full-screen 2.5D):',
        summaryTiles: [
          {
            code: 'Version Attack (v2/v3)',
            color: '#F43F5E',
            demo: 'slide06_versionAttackHow',
            desc: 'M spoofs higher DODAG versions to force global rebuild storms.'
          },
          {
            code: 'VeRA Chain Setup',
            color: '#A78BFA',
            demo: 'ver04_veraInitHashChain',
            desc: 'Root pre-computes secret hash chain h_n -> ... -> h1 -> h0.'
          },
          {
            code: 'Fix: VeRA Hash Verify',
            color: '#34D399',
            demo: 'slide08_veraFixSlide',
            desc: 'Blocks M’s un-invertible hash while verifying Root’s DIO (v2, h1).'
          },
          {
            code: 'DIS Flooding Spam',
            color: '#FB7185',
            demo: 'dis09_spamBarrage',
            desc: 'M blasts multicast DIS probes to pin neighbor Trickle timers.'
          },
          {
            code: 'DIO Storm & Drain',
            color: '#F97316',
            demo: 'slide12_disFloodExplain',
            desc: 'Amplified DIO broadcasts jam the channel & drain batteries.'
          },
          {
            code: 'Fix: DIS Rate-Limiting',
            color: '#2DD4BF',
            demo: 'slide13_disFloodSolution',
            desc: 'Cooldown window drops excess DIS bursts & mutes the flooder.'
          }
        ]
      }
    }
  ],

  actions: {
    slide14_exhaustionSummary(sim) {
      sim.initTopology('attacks');
      for (const n of sim.nodes) {
        if (n.id === 'M') {
          n.quarantined = true;
          n.prefParent = null;
          n.customBadge = 'Muted & Blocked ✗';
        } else {
          n.customBadge = 'Protected ✓';
        }
      }
      sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.74, panX: 22, panY: 4, yaw: 0.6, rank: 0 });
    }
  }
});

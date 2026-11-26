/* ==========================================================================
   attacks/08-resources.js
   Academic Resources & Scientific Literature Slide (Step 08 on dao-attack.html)
   ========================================================================== */
window.RPLRegistry.register({
  steps: [
    {
      act: 2,
      wideSlide: true,
      scenario: 2,
      action: 'slide08_academicResources',
      showKey: false,
      caption: 'Scientific References &amp; Literature covering all 7 RPL Security Attacks and Defenses (press <strong>H</strong> to view 2.5D stage).',
      nextLabel: 'Restart Deck',
      slide: {
        pillClass: 'pill-dao',
        pillText: 'Research Bibliography',
        title: 'RPL Security Attacks — Academic Resources',
        resourcesList: [
          {
            num: '01',
            color: '#FB7185',
            attack: 'Rank Attack (Decreased / Increased)',
            citation: 'Le et al. (2013), <em>“The Impact of Rank Attack on Network Topology of Routing Protocol for Low-Power and Lossy Networks”</em>, IEEE Sensors Journal — IEEE Xplore.',
            note: 'Defense: Perrey et al., <a href="https://arxiv.org/abs/1312.0984" target="_blank" rel="noopener noreferrer">TRAIL – arXiv:1312.0984</a>',
            links: [
              { label: 'IEEE Xplore', url: 'https://doi.org/10.1109/JSEN.2013.2266399' }
            ]
          },
          {
            num: '02',
            color: '#F43F5E',
            attack: 'Blackhole & Selective Forwarding (Grayhole)',
            citation: 'Jiang &amp; Liu (2022), <em>“Secure IoT Routing: Selective Forwarding Attacks and Trust-based Defenses in RPL Network”</em> — arXiv:2201.06937 PDF.',
            note: 'Blackhole baseline: Chugh, Lasebae, &amp; Loo (2012), <em>“Case Study of a Black Hole Attack on 6LoWPAN-RPL”</em>, SECURWARE.',
            links: [
              { label: 'arXiv:2201.06937 PDF', url: 'https://arxiv.org/pdf/2201.06937' }
            ]
          },
          {
            num: '03',
            color: '#A78BFA',
            attack: 'DODAG Version Number Attack',
            citation: 'Mayzaud et al. (2014), <em>“A Study of RPL DODAG Version Attacks”</em>, IFIP/Springer AIMS — INRIA HAL PDF.',
            links: [
              { label: 'INRIA HAL PDF', url: 'https://inria.hal.science/hal-01090993/document' }
            ]
          },
          {
            num: '04',
            color: '#F59E0B',
            attack: 'DIS Flooding Attack',
            citation: 'Verma &amp; Ranga (2019), <em>“Addressing Flooding Attacks in IPv6-based Low Power and Lossy Networks”</em>, IEEE TENCON — TechRxiv PDF.',
            links: [
              { label: 'TechRxiv PDF', url: 'https://doi.org/10.36227/techrxiv.10741406' }
            ]
          },
          {
            num: '05',
            color: '#C084FC',
            attack: 'Wormhole Attack',
            citation: 'Pongle &amp; Chavan (2015), <em>“Real Time Intrusion and Wormhole Attack Detection in Internet of Things”</em>, IJCA — Direct PDF.',
            links: [
              { label: 'IJCA Direct PDF', url: 'https://doi.org/10.5120/21565-4589' }
            ]
          },
          {
            num: '06',
            color: '#E879F9',
            attack: 'Sybil Attack',
            citation: 'Murali &amp; Jamalipour (2020), <em>“A Lightweight Intrusion Detection for Sybil Attack Under Mobile RPL in the Internet of Things”</em>, IEEE Internet of Things Journal — IEEE Xplore.',
            links: [
              { label: 'IEEE Xplore', url: 'https://doi.org/10.1109/JIOT.2019.2948149' }
            ]
          },
          {
            num: '07',
            color: '#34D399',
            fullWidth: true,
            attack: 'DAO Flooding (Routing Table Overload / DAO Insider) Attack',
            citation: 'Verma, Verma, &amp; Pandey (2022/2023), <em>“Addressing DAO Insider Attacks in IPv6-Based Low-Power and Lossy Networks”</em> — arXiv:2303.00260.',
            note: 'Builds on Ghaleb et al., <a href="https://doi.org/10.1109/LCOMM.2018.2878151" target="_blank" rel="noopener noreferrer">“Addressing the DAO Insider Attack in RPL’s Internet of Things Networks”</a>, IEEE Communications Letters.',
            links: [
              { label: 'arXiv:2303.00260', url: 'https://arxiv.org/abs/2303.00260' },
              { label: 'IEEE Comm. Letters', url: 'https://doi.org/10.1109/LCOMM.2018.2878151' }
            ]
          }
        ]
      }
    }
  ],

  actions: {
    slide08_academicResources(sim) {
      sim.initTopology('attacks');
      sim.showIrrigationPipe = true;
      sim.waterActive = true;

      for (const n of sim.nodes) {
        if (n.id === 'M') {
          n.quarantined = true;
          n.prefParent = null;
          n.customBadge = 'Isolated ✗';
        } else {
          n.customBadge = 'Secured ✓';
        }
      }
      sim.setCameraTargets({ centerRatio: 0.5, zoom: 0.96, panX: 0, panY: 4, yaw: 0.58, rank: 0 });
    }
  }
});

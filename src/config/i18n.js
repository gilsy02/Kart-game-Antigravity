// Driving modes and multilingual UI dictionary (KR / US / MX)
export const DRIVING_MODES = {
  standard: {
    steerResponse: 32,
    baseForce: 0.035,
    boostBonus: 0.032,
    miniTurboBonus: 0.022,
    brakeForce: 0.056,
    maxSteerLow: 0.42,
    maxSteerHigh: 0.25,
    driftSteerMult: 1.18,
    driftStartKmh: 34,
    driftKeepKmh: 24,
    driftRearGrip: 0.56,
    driftFrontMult: 0.96,
    driftEntryKick: 2.6,
    driftHoldKick: 0.45,
    driftVisualYaw: 0.22,
    miniTurboMinDuration: 0.20,
    miniTurboChargeRate: 1.9,
    yawGain: 13.8,
    yawDampGrip: 4.8,
    yawDampDrift: 2.6,
    stiffF: 5.4,
    stiffRGrip: 6.8,
    stiffRDrift: 2.5,
    latDecayReleased: 0.86,
    driftExitLatDamp: 0.45,
    driftExitYawDamp: 0.30,
    wallBounce: 0.08,
    wallSpeedKeep: 0.96,
    wallAlignRate: 0.22,
    grassGrip: 0.72,
    grassTopSpeed: 0.78,
    curbGrip: 0.94,
    curbTopSpeed: 0.97,
    autoRecoverStrength: 0.0,
    driftTangentAssist: 0.0
  },
  easy: {
    steerResponse: 36,
    baseForce: 0.037,
    boostBonus: 0.033,
    miniTurboBonus: 0.024,
    brakeForce: 0.060,
    maxSteerLow: 0.44,
    maxSteerHigh: 0.26,
    driftSteerMult: 1.20,
    driftStartKmh: 28,
    driftKeepKmh: 20,
    driftRearGrip: 0.65,
    driftFrontMult: 0.98,
    driftEntryKick: 2.1,
    driftHoldKick: 0.35,
    driftVisualYaw: 0.19,
    miniTurboMinDuration: 0.14,
    miniTurboChargeRate: 2.4,
    yawGain: 14.5,
    yawDampGrip: 6.2,
    yawDampDrift: 3.4,
    stiffF: 6.0,
    stiffRGrip: 7.5,
    stiffRDrift: 3.0,
    latDecayReleased: 0.78,
    driftExitLatDamp: 0.30,
    driftExitYawDamp: 0.20,
    wallBounce: 0.04,
    wallSpeedKeep: 0.98,
    wallAlignRate: 0.40,
    grassGrip: 0.86,
    grassTopSpeed: 0.88,
    curbGrip: 0.97,
    curbTopSpeed: 0.99,
    autoRecoverStrength: 1.0,
    driftTangentAssist: 1.0
  }
};

export const I18N = {
  kr: {
    title: 'MARIO KART 3D',
    subtitle: '카트라이더 그랑프리 에디션',
    selectTheme: '🏁 레이싱 트랙 배경 테마를 선택하세요 🏁',
    selectDriveMode: '🎮 운전 모델 선택',
    driveModes: {
      standard: {
        label: '⚡ 카트라이더 표준',
        desc: '즉각 조향 · 부드러운 드리프트 & 순부(미니 부스터) · 벽 슬라이딩'
      },
      easy: {
        label: '🛡️ 카트라이더 입문',
        desc: '드리프트 각도 보정 강화 · 이탈 자동 복귀 보조 · 빠른 N2O 충전'
      }
    },
    themes: {
      witch: {
        name: '마녀 도시',
        desc: '보랏빛 안개와 달빛, 고딕 첨탑과 호박등이 감싸는 신비로운 할로윈 마녀의 밤'
      },
      nyc: {
        name: '뉴욕 도심',
        desc: '화려한 마천루 빌딩 숲과 창문 불빛, 네온사인이 번쩍이는 한밤의 메트로폴리스'
      },
      joseon: {
        name: '조선시대',
        desc: '노을빛 하늘과 청사초롱, 기와 한옥 누각과 돌담길이 어우러진 고궁 레이스'
      }
    },
    trackTitles: {
      witch: '🎃 마녀 도시 문라이트 S-서킷',
      nyc: '🏙️ 뉴욕 메트로폴리스 스카이브릿지',
      joseon: '🏯 조선시대 고궁 산길 헤어핀'
    },
    startBtnReady: '게임 시작 (START RACE)',
    startBtnLoading: '로딩 중...',
    controlsHint: '<strong>[↑] / [W]</strong> 가속 (150 km/h) &nbsp;|&nbsp; <strong>[↓] / [S]</strong> 감속 / 후진 &nbsp;|&nbsp; <strong>[←][→]</strong> 조향<br><strong>[SHIFT]</strong> 드리프트 & 순간부스터 (200 km/h) &nbsp;|&nbsp; <strong>[SPACE]</strong> N2O 부스터 점화 (250 km/h)',
    lapLabel: 'LAP',
    soundBtn: (on) => `🔊 사운드: ${on ? 'ON' : 'OFF'} [M]`,
    driftLabel: 'DRIFT GAUGE',
    cockpitHint: '[SHIFT] 드리프트 | [SPACE] 250km/h 부스터',
    emptySlot: '비어있음',
    rankSuffix: ['위', '위', '위', '위'],
    goText: '출발!',
    podiumTitle: '시상식 & 결과 발표',
    medals: ['🥇 1위 (금메달)', '🥈 2위 (은메달)', '🥉 3위 (동메달)', '4위 (박수)'],
    youTag: '(나)',
    restartBtn: '다시 달리기 (RACE AGAIN)'
  },
  us: {
    title: 'MARIO KART 3D',
    subtitle: 'KartRider Grand Prix Edition',
    selectTheme: '🏁 Select Track Background Theme 🏁',
    selectDriveMode: '🎮 Driving Model',
    driveModes: {
      standard: {
        label: '⚡ KartRider Standard',
        desc: 'Snappy steering · Smooth drift & mini-turbo · Wall sliding'
      },
      easy: {
        label: '🛡️ KartRider Easy',
        desc: 'Extra drift angle assist · Auto track recovery · Faster N2O charge'
      }
    },
    themes: {
      witch: {
        name: 'Witch City',
        desc: 'Mystic Halloween witch night with violet fog, moonlight, gothic spires and jack-o\'-lanterns'
      },
      nyc: {
        name: 'NYC Metropolis',
        desc: 'Midnight metropolis with glittering skyscraper towers, illuminated windows and neon signs'
      },
      joseon: {
        name: 'Joseon Dynasty',
        desc: 'Royal palace circuit surrounded by sunset skies, silk lanterns, hanok pavilions and stone walls'
      }
    },
    trackTitles: {
      witch: '🎃 Witch City Moonlight S-Circuit',
      nyc: '🏙️ NYC Metropolis Skybridge',
      joseon: '🏯 Joseon Palace Switchbacks'
    },
    startBtnReady: 'START RACE',
    startBtnLoading: 'Loading...',
    controlsHint: '<strong>[↑] / [W]</strong> Accelerate (150 km/h) &nbsp;|&nbsp; <strong>[↓] / [S]</strong> Brake / Reverse &nbsp;|&nbsp; <strong>[←][→]</strong> Steer<br><strong>[SHIFT]</strong> Drift & Mini-Turbo (200 km/h) &nbsp;|&nbsp; <strong>[SPACE]</strong> N2O Boost (250 km/h)',
    lapLabel: 'LAP',
    soundBtn: (on) => `🔊 Sound: ${on ? 'ON' : 'OFF'} [M]`,
    driftLabel: 'DRIFT GAUGE',
    cockpitHint: '[SHIFT] Drift | [SPACE] 250km/h Nitro Boost',
    emptySlot: 'EMPTY',
    rankSuffix: ['st', 'nd', 'rd', 'th'],
    goText: 'GO!',
    podiumTitle: 'VICTORY CEREMONY & RESULTS',
    medals: ['🥇 1st (Gold)', '🥈 2nd (Silver)', '🥉 3rd (Bronze)', '4th (Applause)'],
    youTag: '(YOU)',
    restartBtn: 'RACE AGAIN'
  },
  mx: {
    title: 'MARIO KART 3D',
    subtitle: 'Edición Gran Premio KartRider',
    selectTheme: '🏁 Selecciona el Tema de la Pista 🏁',
    selectDriveMode: '🎮 Modelo de Manejo',
    driveModes: {
      standard: {
        label: '⚡ KartRider Estándar',
        desc: 'Dirección ágil · Derrape suave y mini-turbo · Deslizamiento en muro'
      },
      easy: {
        label: '🛡️ KartRider Fácil',
        desc: 'Asistencia de ángulo en derrape · Recuperación automática · Carga N2O rápida'
      }
    },
    themes: {
      witch: {
        name: 'Ciudad Bruja',
        desc: 'Noche mística de brujas con niebla violeta, luna, agujas góticas y calabazas brillantes'
      },
      nyc: {
        name: 'Centro de NY',
        desc: 'Metrópolis de medianoche con rascacielos relucientes, luces de ventanas y letreros de neón'
      },
      joseon: {
        name: 'Dinastía Joseon',
        desc: 'Circuito del palacio real con cielo crepuscular, faroles de seda, hanok tradicional y muros de piedra'
      }
    },
    trackTitles: {
      witch: '🎃 Ciudad Bruja Circuito S Lunar',
      nyc: '🏙️ NYC Metrópolis Puente Elevado',
      joseon: '🏯 Palacio Joseon Curvas de Montaña'
    },
    startBtnReady: 'INICIAR CARRERA',
    startBtnLoading: 'Cargando...',
    controlsHint: '<strong>[↑] / [W]</strong> Acelerar (150 km/h) &nbsp;|&nbsp; <strong>[↓] / [S]</strong> Freno / Reversa &nbsp;|&nbsp; <strong>[←][→]</strong> Dirección<br><strong>[SHIFT]</strong> Derrape y Mini-Turbo (200 km/h) &nbsp;|&nbsp; <strong>[SPACE]</strong> Impulso Nitro N2O (250 km/h)',
    lapLabel: 'VUELTA',
    soundBtn: (on) => `🔊 Sonido: ${on ? 'ON' : 'OFF'} [M]`,
    driftLabel: 'INDICADOR DERRAPE',
    cockpitHint: '[SHIFT] Derrape | [SPACE] 250km/h Nitro Turbo',
    emptySlot: 'VACÍO',
    rankSuffix: ['.°', '.°', '.°', '.°'],
    goText: '¡VAMOS!',
    podiumTitle: 'CEREMONIA DE VICTORIA Y RESULTADOS',
    medals: ['🥇 1.° (Oro)', '🥈 2.° (Plata)', '🥉 3.° (Bronce)', '4.° (Aplausos)'],
    youTag: '(TÚ)',
    restartBtn: 'VOLVER A CORRER'
  }
};

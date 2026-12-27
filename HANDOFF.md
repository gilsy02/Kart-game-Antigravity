# Mario Kart 3D / NYC Open-World — AI 인수인계 문서 (HANDOFF.md)

> **목적**: 이 문서 하나만 읽어도 지금까지 수행한 모든 작업 이력, 현재 코드·에셋·아키텍처 상태, 반드시 지켜야 할 불변 규칙, 그리고 현재 버전의 모든 문제점(물리·그래픽·자유도·기술 부채)과 해결 방향을 정확히 파악하고 즉시 작업을 이어갈 수 있도록 작성되었다.
>
> **작성 시점**: 2026-12-27 (브랜치 `feat/nyc-photoreal-glb-v3`, 최신 커밋 `759b670`, PR #8 오픈 상태 / 미머지)

---

## 1. 프로젝트 개요 및 실행 환경

- **GitHub 저장소**: `https://github.com/gilsy02/Kart-game-Antigravity`
- **사용자 로컬 경로 (Windows)**: `C:\Users\길상연\OneDrive\바탕 화면\Antigravity\Kart game(Antigravity)\mario-kart-3d`
- **기술 스택**: Vanilla HTML/CSS/ES Module (`index.html` 단일 진입점), Three.js r160 (`vendor/three/` 오프라인 내장), WebGL2, Web Audio API, 반응형 UI (데스크톱/모바일 터치).
- **로컬 실행 방법 (Windows PowerShell)**:
  ```powershell
  # PR #8 머지 후:
  git pull origin main
  python -m http.server 8000
  # 브라우저에서 http://localhost:8000 접속
  ```
  *(주의: `models/*.glb`, `textures/*.jpg`, `sounds/*`를 `fetch`/Loader로 불러오므로 `file://` 직접 열기가 아닌 로컬 HTTP 서버 실행이 필요함.)*
- **사용자 제약 조건 (매우 중요)**:
  1. **유료 API / 결제 카드 등록 불가**: Google Photorealistic 3D Tiles 등 결제 카드가 필요한 외부 API는 사용자 계정 명의 문제로 사용 불가. **무료·오픈소스(CC0/MIT)·로컬 에셋 기반**으로만 작업할 것.
  2. **Unreal Engine / 네이티브 설치형 불가**: 브라우저(WebGL / Three.js)에서 바로 돌아가는 웹 앱 유지.
  3. **사용자 선호 스타일**:
     - 실사(Photorealistic) 느낌의 뉴욕 맨해튼 오픈월드 + 높은 자유도 + 정확한 물리 법칙을 원함.
     - 플레이어 차량 선택 가능 유지 (현재 6종).
     - 기존 그랑프리(Grand Prix) 3개 테마(마녀의 숲 / NYC 스카이브릿지 / 조선 한옥)는 회귀 없이 유지.

---

## 2. 지금까지의 전체 작업 이력 (PR #1 ~ PR #8)

| PR / 커밋 | 브랜치 / 내용 | 핵심 성과 |
|---|---|---|
| **초기 커밋** (`4a18703`~`e5020a1`) | 기본 3D 마리오 카트 (`index.html`), 5종 카트 GLB(`kart-oo*.glb`), `kenney_car-kit/`, `sounds/`, `AGENTS.md` | 기본 트랙 주행, AI 카트, Web Audio 엔진 사운드, 다국어(KR/US/MX) |
| **PR #1** (`c2297e6`) | `chore/env-setup` | `.agents/environment.json` 원격 개발 환경 설정 |
| **PR #2** (`88fc982`) | `feat/realistic-3d-physics-and-responsive` | 5단계 3D 카트 물리(서스펜션·하중 이동·타이어 그립·드리프트·부스터), Three.js r160 오프라인 번들(`vendor/three`), 데스크톱/모바일 반응형 터치 UI |
| **PR #3** (`a2d6e56`) | `feat/kartrider-driving-modes` | 카트라이더 스타일 주행 모드 2종(`Standard` / `Easy`) 선택 토글, 벽 슬라이딩 물리 |
| **PR #4** (`49c6731`) | `feat/realistic-3d-themed-circuits` | 3개 테마 서킷(마녀/NYC/조선) 4단계 리얼리스틱 3D 트랙, 뱅킹·고저차, 부스트 패드, 쉐브론 표지판, 연속 가드레일, 터널/교각 구조물, 랜드마크, 스카이돔 |
| **PR #5** (`3d90b85`) | `feat/realistic-pbr-thrill-and-comfort-cam` | 4단계 PBR 그래픽(ACES Filmic 톤매핑, sRGB, 절차적 노멀/러프니스 맵, 라이트 리그), **멀미 방지 컴포트 카메라**(0° 롤, 셰이크 0, FOV 62~73.5), 점프대(Jump Ramp) & 착지 부스트, 3단계 드리프트 스파크, 포디움 세리머니 카메라 수정 |
| **PR #6** (`829e1eb`) | `feat/nyc-manhattan-open-world` | GTA 스타일 NYC 맨해튼 오픈월드 자유주행 모드 최초 구현 (센트럴파크, 타임스퀘어, 브로드웨이, 엠파이어, 크라이슬러, 1WTC, 자유의 여신상, 브루클린 브릿지, 시간대 전환, 텔레포트, 미니맵) |
| **PR #7** (`2057815`) | `feat/nyc-gta-open-world-v2` | 맨해튼 2.2배 대형화 (`X: -880~880`, `Z: -1720~1620`), 브루클린 DUMBO 구역 + **이스트리버 쌍둥이 다리(맨해튼 브릿지 Z=560 + 브루클린 브릿지 Z=880)**, 32대 NPC 교통 + OBB 충돌 물리, 3개 콘크리트 부두 점프대 |
| **PR #8 (현재 오픈, 미머지)** (`759b670`) | `feat/nyc-photoreal-glb-v3` | **실사화 1차 업그레이드**: ① 플레이어 3D GLB 차량 6종 선택 UI (`#vehicle-select-section`, `[V]` 키, HUD 동적 차량명 표시) ② NPC 트래픽 32대 전체를 Kenney 3D GLB 12종(`InstancedMesh` + 회전 바퀴 + 접지 그림자 + 라이트)으로 교체 ③ CC0 2K 실사 스카이 3장(`sky_day/sunset/night.jpg`) + PMREM 환경 반사 + 벽돌/수면/잔디 실사 텍스처 5장 ④ 맨해튼 빌딩 PBR 러프니스/노멀 맵, 셋백 포디움, 바닥 AO 그림자, 옥상 물탱크, FAA 항공등, 화강암 연석, 방파제 배칭 |

---

## 3. 현재 디렉터리 구조 및 에셋 목록

```text
Kart-game-Antigravity/
├── index.html                  # 전체 게임 코드 (12,291줄, ~2.45MB; HTML+CSS+JS+Base64 카트 일부 내장)
├── AGENTS.md                   # 프로젝트 경로 및 기본 컨텍스트
├── README.md                   # 프로젝트 소개
├── HANDOFF.md                  # ★ 본 인수인계 문서
├── .agents/environment.json    # 원격 환경 설정
├── vendor/three/               # 오프라인 Three.js r160 (three.module.js, GLTFLoader.js 등)
├── kenney_car-kit/             # 원본 Kenney Car Kit (CC0, GLB/FBX/OBJ + colormap.png)
├── models/                     # 게임에서 실제 로드하는 17종 GLB (총 3.5MB)
│   ├── kart-oobi.glb, kart-oodi.glb, kart-ooli.glb, kart-oopi.glb, kart-oozi.glb  # 기존 카트 5종
│   └── sedan-sports.glb, race.glb, suv-luxury.glb, police.glb, taxi.glb,          # PR #8 추가 12종
│       sedan.glb, hatchback-sports.glb, suv.glb, van.glb, delivery.glb,           # (내부 이미지/샘플러 제거,
│       ambulance.glb, firetruck.glb                                               #  sharedColormapTexture 공유)
├── textures/                   # PR #8 추가 CC0 실사 텍스처 8장 (총 2.8MB)
│   ├── sky_day.jpg             # 2048x1024 Equirectangular (Poly Haven royal_esplanade)
│   ├── sky_sunset.jpg          # 2048x1024 Equirectangular (Poly Haven spruit_sunrise)
│   ├── sky_night.jpg           # 2048x1024 Equirectangular (Poly Haven moonless_golf)
│   ├── brick_diffuse.jpg       # 1024x1024 벽돌 디퓨즈
│   ├── brick_bump.jpg          # 1024x1024 벽돌 범프
│   ├── brick_roughness.jpg     # 1024x1024 벽돌 러프니스
│   ├── waternormals.jpg        # 1024x1024 수면 노멀맵
│   └── grass.jpg               # 1024x1024 센트럴파크 잔디
└── sounds/                     # 오디오 9종 (engine_idle/accel.ogg, skid.wav, crash.ogg, boost.mp3 등)
```

---

## 4. `index.html` 코드 아키텍처 & 라인 맵 (총 12,291줄)

현재 전체 게임이 `index.html` 단일 파일에 들어 있다. 핵심 구간은 아래와 같다:

| 라인 범위 | 역할 | 주요 심볼 / 함수 |
|---|---|---|
| `1 ~ 1660` | HTML `<head>`, 전체 CSS (데스크톱/모바일/HUD/시작화면/차량 선택 칩 `.vehicle-select-section`, `.vehicle-chip-btn`) | `#hud-vehicle-btn`, `#vehicle-select-section`, `#hud-tod-btn` |
| `1661 ~ 1979` | HTML `<body>` DOM (로딩 오버레이, 시작 메뉴, 인게임 HUD, 모바일 터치 컨트롤, 포디움 모달), `<script type="module">` 시작, Three.js import 및 `COLORMAP_DATA_URI` / `KART_BASE64` | `const sharedColormapTexture = textureLoader.load(COLORMAP_DATA_URI);` |
| `1980 ~ 2360` | 다국어 사전(`I18N`), WebGLRenderer 설정(ACESFilmic, sRGB), PostFX 파이프라인(Bloom/Vignette 등) | `initPostFX`, `renderSceneFrame` |
| `2361 ~ 3590` | 그랑프리 3개 테마 정의(`TRACK_THEMES`), 트랙 스플라인/곡률/뱅킹 계산, 절차적 도로/연석/지형 텍스처 & 트랙 메시 생성 | `setActiveTrackCurve`, `buildTrackMesh`, `getTrackDistanceInfo` |
| `3591 ~ 4940` | 그랑프리 기믹(부스트 패드, 쉐브론, 가드레일, 3D 점프대), 터널/교각 구조물, 스카이돔·환경맵·히어로 랜드마크 | `buildTrackGimmicks`, `buildTrackStructures`, `buildSkyAndHorizon` |
| `4942 ~ 5635` | **NYC 오픈월드 엔진 상수 & 텍스처/하늘/시간대**: 다국어(`OPEN_WORLD_I18N`), 맨해튼 좌표 규격(`MANHATTAN_SPEC`), 스폰/텔레포트, 시간대 프리셋(`TIME_OF_DAY_PRESETS`), 절차적 파사드·도로·AO 텍스처, CC0 실사 텍스처 비동기 로더 & PMREM 생성 | `MANHATTAN_SPEC` (`5035`), `initOpenWorldPhotographicAssets` (`5429`), `applyTimeOfDay` (`5583`) |
| `5637 ~ 5736` | **오픈월드 지형 높이 & 브릿지 수학 + 공간 해시 콜라이더 등록** | `getBridgeY` (`5637`), `getBridgeSlopeX` (`5642`), `getOpenWorldSurfaceInfo` (`5657`), `registerOpenWorldCollider` (`5719`) |
| `5737 ~ 6426` | **맨해튼 8대 랜드마크 & 스카이라인 빌딩 생성** (타임스퀘어, 센트럴파크+저수지, 엠파이어, 크라이슬러, 1WTC, 자유의 여신상, 브루클린/맨해튼 브릿지 현수탑·케이블, 987개 콜라이더, 셋백 포디움, 물탱크, FAA 항공등, 화강암 연석) | `buildManhattanLandmarks` (`5737`), `buildManhattanBuildings` (`5991`) |
| `6427 ~ 6516` | **오픈월드 AABB 충돌 해결** (2-pass 원-AABB 슬라이딩, 정면 충돌 vs 측면 스침 분기) | `resolveOpenWorldCollisions` (`6427`) |
| `6518 ~ 7108` | **오픈월드 부두 점프대 3개 & 32대 GLB NPC 트래픽 시스템** (`ARCH_SPECS`, GLB 지오메트리 추출·캐싱, `InstancedMesh` 차체/좌우 바퀴/그림자/라이트, OBB 차량 충돌) | `buildOpenWorldExtras` (`6518`), `extractTrafficGlbGeometries` (`6763`), `preloadTrafficGlbTemplates` (`6872`), `updateOpenWorldTraffic` (`6921`) |
| `7109 ~ 7486` | 맨해튼 도로망·이스트리버 수면·센트럴파크·방파제 생성, 오픈월드 활성화/스폰/HUD 모드 전환 | `buildManhattanWorld` (`7136`), `activateOpenWorld` (`7426`), `updateHudModeVisibility` (`7450`) |
| `7487 ~ 8337` | 그랑프리 테마 전환 (`applyTheme`) 및 테마별 장식 오브젝트 생성 | `applyTheme` (`7487`) |
| `8338 ~ 9540` | 스키드마크, 충돌/드리프트 스파크, 부스터 불꽃, 포디움 세리머니, 차량 라이트 리그, `EngineAudio` Web Audio 합성기 | `SkidmarkManager`, `createKartLightRig`, `EngineAudio` |
| `9541 ~ 9689` | **플레이어 차량 6종 로더**: `PLAYER_VEHICLES`, clearcoat `MeshPhysicalMaterial`, `targetLen` 스케일링, 접지 그림자 데칼 | `PLAYER_VEHICLES` (`9560`), `setupModelContainer` (`9571`), `loadVehicleModel` (`9652`) |
| `9690 ~ 10868` | **`class Kart` (핵심 차량 물리 엔진)**: 가속/조향/드리프트/부스트/서스펜션/점프대/공중 물리, 오픈월드 경계·브릿지·충돌 처리(`updateDistanceToTrack` `9991~10160`), 차량 모델 핫스왑(`setVehicleModel`) | `class Kart` (`9690`), `updateDistanceToTrack` (`9991`) |
| `10869 ~ 11416` | 카트 간 충돌, `setLanguage`, `resetRace`, `selectPlayerVehicle` (`11177`), `cyclePlayerVehicle` (`11194`), 키보드 이벤트(`KeyV`, `KeyT`, `KeyR`, `Tab`, `Esc`), `setGameMode` (`11300`) | `selectPlayerVehicle`, `setGameMode` |
| `11417 ~ 12291` | 미니맵(`drawMinimap`), 플레이어/AI 업데이트, 컴포트 카메라(`updateCamera`), HUD 업데이트, 모바일 터치, 메인 루프(`animate`) | `updateCamera` (`11760`), `animate` (`12141`) |

---

## 5. 반드시 지켜야 할 불변 규칙 (Invariants)

작업 시 아래 사항을 깨뜨리지 말 것:

1. **그랑프리(Grand Prix) 0 회귀**: `witch`, `nyc`, `joseon` 3개 서킷, `standard`/`easy` 주행 모드, 포디움 세리머니, 리셋 모두 정상 동작해야 함.
2. **멀미 방지 카메라 유지**: 카메라 롤 `0°` 고정, 카메라 셰이크 `0`, FOV `62 ~ 73.5` 범위 유지.
3. **성능 & 메시 예산**: 60 FPS 목표. 오픈월드 총 메시 수 `< 210` 유지 (현재 `177`개 — `InstancedMesh` 배칭 적극 활용).
4. **오프라인 & 무과금**: 외부 런타임 CDN(`unpkg`, `jsdelivr` 등) 추가 금지, 유료 API 키 금지. 모든 에셋은 로컬(`vendor/`, `models/`, `textures/`, `sounds/`).
5. **단일 파일 유지 시 번들러 불변 조건** *(모듈 분할 리팩터링 전까지)*:
   - `index.html` 내 `<script type="module">` 태그는 정확히 1개.
   - `const sharedColormapTexture = textureLoader.load(COLORMAP_DATA_URI);` 라인 보존.
   - JS 문자열 안에 리터럴 `</script` 금지.

---

## 6. 현재 버전의 핵심 문제점 & 원인 분석 (우선순위별)

사용자가 직접 지적한 3대 핵심 과제(**물리 법칙 부정확(특히 브릿지) / 그래픽 실사도 부족 / 오픈월드 자유도 부족**)와 코드 분석으로 발견한 정확한 근본 원인은 다음과 같다.

### [P0] 물리 법칙 부정확 — 특히 브릿지(Brooklyn / Manhattan Bridge) 구간

코드(`index.html:5035-5057`, `5637-5717`, `6427-6515`, `9991-10150`)를 직접 정밀 분석한 결과, **브릿지 구간에 6가지 명확한 물리 버그**가 존재한다:

1. **진입로(Approach) 도로 교차 시 공중 순간이동/단차 버그 (`index.html:5040-5056`, `5660-5673`)**
   - **원인**: 맨해튼 동쪽 애비뉴가 `x = 810` (`halfRoadW = 12`, 즉 `x ∈ [798, 822]`), 브루클린 DUMBO 애비뉴가 `x = 1440` (`x ∈ [1428, 1452]`)인데, 두 다리의 `startX = 790`, `endX = 1450`가 **이 두 애비뉴와 직접 겹친다**.
   - `getOpenWorldSurfaceInfo(x, z)`는 순수 2D 함수여서 현재 차량 높이 `this.pos.y`를 고려하지 않고 다리 구간을 무조건 1순위로 반환한다. 따라서 `x = 810` 애비뉴를 남북으로 달리다 `z = 560` 또는 `z = 880`을 지나면 다리 진입로 높이로 갑자기 솟구치거나 걸린다.
   - **해결책**: ① 다리 시점/종점과 교차 애비뉴의 평면 접속(at-grade junction)을 정확히 맞추거나(`startX = 822`, `endX = 1428` 등), ② `getOpenWorldSurfaceInfo(x, z, currentY)`로 3D 높이 인식 레이어 분리(고가 위 vs 고가 아래 도로)를 구현할 것.

2. **다리 진입로 측면 이탈 시 순간 낙하 & 난간(Parapet) 부재 (`index.html:10021-10026`)**
   - **원인**: 다리 난간 Z-클램프는 `this.pos.x > isl.maxX - 7 (873) && this.pos.x < bk.minX + 7 (1347)` 구간(강 위)에만 적용된다.
   - 그러나 실제 다리 데크는 `x = 790`부터 이미 상승(`x = 873`에서 높이 약 `2.2m`)한다. **`x ∈ [790, 873]` 및 `x ∈ [1347, 1450]` 구간에는 측면 난간 충돌체가 전혀 없어서**, 경사로 도중 옆으로 핸들을 꺾으면 높이 `2.2m`에서 `0.0m`로 1프레임 만에 중력 없이 순간 워프 낙하한다.
   - **해결책**: 다리 전체 길이(`startX ~ endX`)에 연속적인 측면 난간 콜라이더를 배치하되, 지상 접속부(`y < 0.35m`)만 열어둘 것.

3. **강 경계 이탈 시 브루클린 브릿지로 강제 순간이동 버그 (`index.html:10021-10026`)**
   - **원인**: `const br = activeBr || sp.bridge;` 구문 때문에, 다리가 없는 `z` 위치에서 고속 충돌/점프 등으로 `x > 873`을 넘어가면 `activeBr`이 `null`이 되어 기본값 `sp.bridge`(브루클린 브릿지 `z = 880`)로 `this.pos.z`가 강제 클램프(순간이동)된다.
   - **해결책**: `inBridgePortalZ`가 아닐 때는 강 쪽으로 `x` 자체가 진입하지 못하도록 `x`를 먼저 클램프하고, 만약 물에 빠졌을 때는 물 스플래시 + 리스폰 처리할 것.

4. **다리 정상(Crest) 고속 통과 시 점프(관성 이탈) 부재 & Y좌표 강제 스냅 (`index.html:10066-10067`)**
   - **원인**: 매 프레임 `this.groundHeight = owAfter.surfaceY`로 차량을 코사인 곡면에 접착시킨다. 시속 250km/h로 다리 정상(`maxH = 14.5~15.0m`)을 넘어도 수직 관성(`vy`)에 의한 공중 부양(Crest Jump)이 전혀 일어나지 않는다.
   - **해결책**: 이전 프레임 대비 지면 곡률/수직 속도(`vy = vx * slopeX`)를 추적해, 하향 구심 가속도가 중력 `g`를 초과하거나 지면이 급락하면 `this.isAirborne = true`, `this.airVelY = vy`로 자연스럽게 이륙시킬 것.

5. **다리 경사면 횡방향(Roll) 물리 및 중력 미끄러짐 부재 (`index.html:10106`)**
   - **원인**: `this.slopeSin = owAfter.onBridge ? clamp(owAfter.slopeX * fwdX, -0.35, 0.35) : 0;`
     - 첫째, `slopeX`는 `dy/dx = tan(θ)`인데 이를 `sin(θ)`로 근사 사용.
     - 둘째, **차량이 다리 위에서 90° 회전(남북 방향)할 때 횡방향 경사(`slopeX * leftX`)가 `0`으로 무시**된다(`currentBankSlope = 0`). 그 결과 차량이 경사면에서 수평으로 떠서 한쪽 바퀴는 데크를 뚫고 들어가고 반대쪽 바퀴는 허공에 뜬다. 경사면 아래로 미끄러지는 중력 성분도 없다.
   - **해결책**: `pitch = atan(slopeX * fwdX)`, `roll = atan(slopeX * leftX)`를 차체 섀시(카메라 롤은 멀미 방지 위해 0° 유지!)에 적용하고, 횡방향 중력 가속도 `-g * sin(roll)`을 `lateralSpeed`에 반영할 것.

6. **현수교 주탑(Tower) 콜라이더 누락 & 비현실적 1D 코사인 프로파일 (`index.html:5637-5640`, `5909-5976`)**
   - **원인**: 브루클린/맨해튼 브릿지 주탑(`x = 990`, `x = 1250`) 다리와 아치 기둥에 충돌 박스가 없어 차량이 주탑 기둥을 통과(클리핑)한다. 또한 `1 - cos(2πu)` 단일 곡선은 실제 교량의 직선 경사로 + 완만한 포물선 중앙부(sag/crest curve)와 달라 위화감이 크다.
   - **해결책**: 주탑 좌/우/중앙 기둥에 정확한 AABB 콜라이더 추가, 다리 프로파일을 실제 토목 규격(진입 완충구간 → 일정 경사 4~5% → 중앙 포물선 크레스트 → 하강 경사)으로 교체.

---

### [P1] 그래픽이 아직 "완벽 실사(Photorealistic)"에 못 미치는 원인 & 업그레이드 방향

PR #8로 실사 2K 스카이·PMREM 반사·GLB 차량·기본 PBR 맵을 넣었지만, 아래 **7가지 이유** 때문에 여전히 "게임/장난감 티"가 난다:

1. **Kenney Car Kit 모델 자체의 로우폴리(Low-Poly) & 플랫 컬러맵 한계**:
   - 현재 `models/*.glb` 12종은 Kenney CC0 로우폴리 에셋(단색 팔레트 `colormap.png` 1장 공유)이라 유리창·헤드라이트·크롬 그릴·타이어 트레드·차체 패널 라인의 재질 분리가 없다.
   - **개선안**: ① Sketchfab(CC-BY/CC0) 또는 Quaternius/Poly Pizza 등의 고디테일 PBR 차량 GLB(분리된 유리/금속/고무/도장 머티리얼 + 텍스처 포함)로 플레이어 차량 6종 우선 교체, 또는 ② 최소한 현 GLB에서 유리창/바퀴/차체 머티리얼을 분리해 유리는 반투명 반사(`transmission`/`metalness`), 타이어는 매트 고무(`roughness: 0.9`), 차체는 메탈릭 클리어코트로 분리.
2. **실시간 그림자(Real-time Shadows) & 접촉 그림자 품질 부족**:
   - 현재 `directionalLight.castShadow`가 오픈월드 전체에 걸쳐 고해상도 CSM(Cascaded Shadow Maps)으로 작동하지 않아 빌딩 그림자가 도로에 길게 드리워지지 않는다. (낮/노을 시간대에 실사감이 떨어지는 가장 큰 원인!)
   - **개선안**: 플레이어 중심 추적형 `DirectionalLight` 그림자(예: 150m×150m 2048×2048 PCFSoftShadowMap, 매 프레임 플레이어 위치에 스냅) 또는 Three.js `CSM` 도입.
3. **절차적 Canvas 빌딩 파사드의 반복감**:
   - 맨해튼 빌딩 대부분이 Canvas로 그린 격자 창문 텍스처를 반복 사용한다. 유리 반사(EnvMap reflection)가 창문 영역에만 선택적으로 강하게 걸리지 않고 벽 전체에 균일하게 걸려 플라스틱처럼 보인다.
   - **개선안**: Poly Haven / AmbientCG(CC0) 실제 건물 파사드·콘크리트·아스팔트·보도블록 1K PBR 세트(Albedo + Normal + Roughness + Metalness) 도입, 창문 마스크 기반 `metalnessMap` 적용해 유리창만 하늘을 반사하도록 분리.
4. **도로 디테일 부족 (아스팔트 균열·맨홀·횡단보도·신호등·노면 표시)**:
   - 도로가 너무 깨끗하고 균일하다. 실제 뉴욕의 젖은 아스팔트 반사, 차선 페인트 마모, 교차로 횡단보도(Zebra crossing), 정지선, 맨홀 뚜껑, 가로수 보호대, 소화전, 쓰레기봉투, 스팀 벤트(맨해튼 하수구 수증기!)가 부족하다.
5. **센트럴파크 & 수목 표현**:
   - 나무가 단순 원뿔/구체 기반 저폴리 지오메트리라 가까이서 보면 인공적이다. 알파 컷아웃 잎사귀 클러스터(Instanced foliage cards) + 나무껍질 노멀맵 도입 필요.
6. **포스트프로세싱 & 대기 원근감(Atmospheric Perspective)**:
   - 현재 PostFX가 제한적이다. **GTAO/SSAO(환경 차폐)**, **선택적 Bloom(야경 타임스퀘어 전광판·헤드라이트·브레이크등)**, **실제 대기 산란(Aerial Perspective / Exponential Height Fog)**, **비/젖은 노면 반사(Wet asphalt roughness variation)**를 추가하면 실사감이 극적으로 올라간다.
7. **수면(East River / Hudson River) 퀄리티**:
   - 현재 단일 평면에 노멀맵만 입힌 형태. Three.js `Water` 셰이더(실시간 평면 반사 또는 EnvMap + 프레넬 + 스크롤링 노멀 2중 레이어 + 해안가 파도 폼)로 업그레이드 가능.

---

### [P2] 오픈월드 자유도 및 게임플레이 깊이 부족

현재 오픈월드는 "맵 돌아다니기 + 점프대 3개 + 시간대/차량/텔레포트 전환" 수준으로, GTA/포르자 호라이즌급 자유도에 비해 아래 요소가 빠져 있다:

1. **차량별 물리 성능 차별화 없음**: 6종 차량(`sedan-sports`, `race`, `suv-luxury`, `police`, `taxi`, `kart-oobi`)이 **외형 모델만 다르고 최고속도·가속·무게·그립·드리프트·엔진음이 완전히 동일**하다! 차량별 스펙 테이블 도입 + 경찰차 사이렌(경광등 점멸 + 사이렌 사운드 토글) 구현 필요.
2. **목표/미션/활동 콘텐츠 부재**:
   - 스트리트 체크포인트 레이스, 스피드 트랩(과속 단속 카메라), 드리프트 존, 스턴트 점프 챌린지(거리 측정 + 기록 저장), 택시 승객 운송 미니미션, 경찰 추격전(신호 무시/충돌 시 수배 레벨 & NYPD 추격 AI) 등.
3. **살아있는 도시 인터랙션 부재**:
   - 보행자(인도 위 걷는 NPC, 차가 오면 피함), 교차로 신호등(실제 적/황/녹 신호 + NPC 트래픽 신호 정지/출발), 파괴 가능한 가로등·소화전·표지판·쓰레기통(충돌 시 날아감), 경적(Honk)에 반응하는 NPC 차량.
4. **카메라 & 시점 자유도 부족**:
   - 현재 3인칭 고정 추적 카메라 1개만 존재. **1인칭 보닛/운전석 시점**, **마우스 드래그 360° 오빗 카메라**, **시네마틱/포토 모드**, **후방 미러(Back View `[B]`)** 추가 필요.
5. **탐험 공간 다양성 부족**:
   - 지하 터널(Lincoln/Holland Tunnel 스타일), 입체 주차장(나선형 램프 타고 옥상까지 올라가기), 공원 내부 오프로드 산책로, 부두/헬리패드, 동적 날씨(맑음/비/안개/눈) 및 실시간 낮→노을→밤 시간 흐름 옵션.

---

### [P3] 기타 기술 부채 & 마이너 버그

1. **`index.html` 12,291줄 단일 파일 모놀리스**:
   - 한 파일이 2.45MB(12,291줄)에 달해 AI 컨텍스트/편집 효율이 급격히 떨어지고 유지보수가 어렵다.
   - **권장**: Vite 또는 순수 ES Modules(`src/physics/`, `src/world/`, `src/vehicles/`, `src/render/`, `src/ui/`, `src/audio/`)로 점진적 모듈 분리. (로컬 HTTP 서버로 이미 실행하므로 빌드 도구 없이도 순수 ES Module 분할 가능!)
2. **그랑프리 `joseon` 테마 랜덤 프롭 클리어런스 간헐 실패**:
   - `applyTheme('joseon')`에서 일부 장식 나무가 `Math.random()`으로 배치되어 간헐적으로 트랙 클리어런스(`13.45m`) 안쪽(`13.38m`)에 걸리는 현상 있음 → 시드 난수(seeded PRNG) + `isClearOfTrack` 여백 보강 필요.
3. **차량 충돌 시 2D 원형 히트박스(`kartR = 2.05`) 한계**:
   - 스포츠카/SUV/소방차 등 길이가 다른 차량도 모두 반지름 `2.05m` 원으로 빌딩과 충돌 판정됨 → 플레이어 차량도 2D OBB(회전 경계 상자) 충돌로 업그레이드 필요.
4. **경량/헤드리스 소프트웨어 WebGL 성능**:
   - 32대 GLB + 987 빌딩 + 2K 스카이 환경에서 GPU 없는 헤드리스 환경은 프레임이 매우 느려짐. 그래픽 품질 프리셋(`Low / Medium / High / Ultra`) 및 LOD(원거리 빌딩/차량 단순화) 도입 권장.

---

## 7. 다음 AI를 위한 권장 작업 로드맵

다른 AI가 이 문서를 받고 작업을 이어갈 때, **아래 순서대로 단계별 진행**하는 것을 강력히 권장한다:

### Phase 1: 브릿지 및 오픈월드 물리 근본 수정 (최우선 P0)
1. `getOpenWorldSurfaceInfo(x, z, currentY)`에 3D 높이 인식 도입 + `MANHATTAN_SPEC` 다리 시점/종점과 애비뉴(`x=810`, `x=1440`) 교차 버그 수정.
2. 다리 전 구간(`startX ~ endX`) 난간 충돌체 + 주탑 기둥 AABB 콜라이더 추가 + 강 경계 이탈 시 브루클린 브릿지 강제 워프 버그 제거.
3. 다리 프로파일을 실제 토목 곡선으로 개선하고, 정상 고속 통과 시 수직 관성 점프(`airVelY`) + 경사면 3D 차체 Pitch/Roll(카메라 롤은 0° 유지) 및 횡방향 중력 미끄러짐 구현.
4. 플레이어 차량 OBB 충돌 + 6종 차량별 고유 물리 스펙(최고속/가속/그립/무게/경찰차 사이렌) 적용.

### Phase 2: 아키텍처 모듈화 (선택이지만 강력 권장)
- `index.html`에서 오픈월드/물리/차량/렌더링 로직을 `src/*.js` ES 모듈로 분리 (순수 `<script type="module">` 유지 시 별도 빌드 스텝 없이 `python -m http.server 8000`으로 즉시 실행 가능).

### Phase 3: 실사 그래픽 2차 혁신 (P1)
1. 플레이어 추적형 실시간 그림자(2048×2048 PCFSoftShadowMap 또는 CSM) 활성화.
2. CC0 실제 PBR 텍스처 세트(아스팔트, 보도블록, 유리/석재 빌딩 파사드 + `metalnessMap`으로 창문만 선택적 하늘 반사).
3. 고디테일 차량 GLB(또는 유리/금속/타이어 머티리얼 분리) + 젖은 노면 반사 + 야경 Bloom + SSAO/안개 + 교차로 횡단보도/신호등/스팀 벤트.

### Phase 4: 오픈월드 자유도 확장 (P2)
1. 시점 전환(`[C]` 키: 3인칭 / 보닛 / 1인칭 운전석 / 마우스 자유 회전 / 후방 시점).
2. 교차로 신호등 연동 NPC 트래픽 + 인도 보행자 + 파괴 가능한 가로등/소화전.
3. 자유주행 활동(스피드 트랩, 드리프트 존, 스턴트 점프 기록, 체크포인트 스트리트 레이스, 경찰 추격전) + 동적 날씨(비/안개/맑음).

---

## 8. 참고: 현재 Git 상태 요약

- **현재 브랜치**: `feat/nyc-photoreal-glb-v3` (PR #8 오픈: `https://github.com/gilsy02/Kart-game-Antigravity/pull/8`)
- **기본 브랜치**: `main` (커밋 `2057815`, PR #7까지 머지됨)
- **주의**: PR #8을 머지한 뒤 새 브랜치에서 Phase 1을 시작하거나, `feat/nyc-photoreal-glb-v3` 위에서 이어서 작업하면 됨.

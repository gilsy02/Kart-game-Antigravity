# Mario Kart 3D / NYC Open-World — Kart-Rider 작업 기록

> **목적**: 이 문서 하나만 읽어도 초기 커밋부터 지금까지 수행한 모든 작업 이력, 현재 코드·에셋·아키텍처 상태, 반드시 지켜야 할 불변 규칙, 그리고 현재 남은 문제점(그래픽·물리·하드웨어 제약)과 다음 단계 선택지를 정확히 파악하고 즉시 작업을 이어갈 수 있도록 작성되었다.
>
> **최종 업데이트**: 2026-12-27 (브랜치 `feat/phase4-openworld-freedom`, 최신 커밋 `2c93007` / PR #8 머지 완료 후 16개 커밋 전체 반영)

---

## 1. 프로젝트 개요 및 실행 환경

- **GitHub 저장소**: `https://github.com/gilsy02/Kart-game-Antigravity`
- **사용자 로컬 경로 (Windows)**: `C:\Users\길상연\Desktop\AI\Antigravity\Kart game(Antigravity)\mario-kart-3d`
- **기술 스택**: Vanilla HTML/CSS + 네이티브 ES Modules (`index.html` + `src/**/*.js`), Three.js r160 (`vendor/three/` 오프라인 내장, `DRACOLoader` / `SkeletonUtils` 포함), WebGL2, Web Audio API, 반응형 UI (데스크톱/모바일 터치).
- **로컬 실행 방법 (Windows PowerShell)**:
  ```powershell
  cd "C:\Users\길상연\Desktop\AI\Antigravity\Kart game(Antigravity)\mario-kart-3d"
  python -m http.server 8000
  # 브라우저에서 http://localhost:8000 접속
  ```
  *(주의: `models/*.glb`, `textures/*.jpg`, `sounds/*`, `src/*.js`를 모듈/로더로 불러오므로 `file://` 직접 열기가 아닌 로컬 HTTP 서버 실행이 필요함.)*
- **사용자 환경 및 제약 조건 (매우 중요)**:
  1. **하드웨어**: **외장 GPU 없음(내장 GPU PC)**, 내장 SSD 여유 공간 제한적, **외장 HDD 보유**.
  2. **유료 API / 결제 카드 등록 불가**: Google Photorealistic 3D Tiles 등 결제 카드가 필요한 외부 API는 사용자 계정 명의 문제로 사용 불가. **무료·오픈소스(CC0/MIT)·로컬 에셋 기반**으로 작업할 것.
  3. **사용자 목표 및 선호**:
     - 실제 뉴욕 맨해튼(센트럴파크 포함)의 구조와 디테일을 그대로 옮긴 듯한 실사감 + 높은 자유도 + 물체 통과 없는 정확한 물리 법칙을 원함.
     - 플레이어 차량 선택 가능 유지 (현재 6종).
     - 기존 그랑프리(Grand Prix) 3개 테마(마녀의 숲 / NYC 스카이브릿지 / 조선 한옥)는 회귀 없이 유지.

---

## 2. 전체 작업 이력 (초기 커밋 ~ `2c93007`)

### 2-1. 초기 개발 ~ PR #8 (머지 완료)

| PR / 커밋 | 브랜치 / 내용 | 핵심 성과 |
|---|---|---|
| **초기 커밋** (`4a18703`~`e5020a1`) | 기본 3D 마리오 카트 (`index.html`), 5종 카트 GLB(`kart-oo*.glb`), `kenney_car-kit/`, `sounds/`, `AGENTS.md` | 기본 트랙 주행, AI 카트, Web Audio 엔진 사운드, 다국어(KR/US/MX) |
| **PR #1** (`c2297e6`) | `chore/env-setup` | `.agents/environment.json` 원격 개발 환경 설정 |
| **PR #2** (`88fc982`) | `feat/realistic-3d-physics-and-responsive` | 5단계 3D 카트 물리(서스펜션·하중 이동·타이어 그립·드리프트·부스터), Three.js r160 오프라인 번들(`vendor/three`), 데스크톱/모바일 반응형 터치 UI |
| **PR #3** (`a2d6e56`) | `feat/kartrider-driving-modes` | 카트라이더 스타일 주행 모드 2종(`Standard` / `Easy`) 선택 토글, 벽 슬라이딩 물리 |
| **PR #4** (`49c6731`) | `feat/realistic-3d-themed-circuits` | 3개 테마 서킷(마녀/NYC/조선) 4단계 리얼리스틱 3D 트랙, 뱅킹·고저차, 부스트 패드, 쉐브론 표지판, 연속 가드레일, 터널/교각 구조물, 랜드마크, 스카이돔 |
| **PR #5** (`3d90b85`) | `feat/realistic-pbr-thrill-and-comfort-cam` | 4단계 PBR 그래픽(ACES Filmic 톤매핑, sRGB, 절차적 노멀/러프니스 맵, 라이트 리그), **멀미 방지 컴포트 카메라**(0° 롤, 셰이크 0, FOV 62~73.5), 점프대 & 착지 부스트, 3단계 드리프트 스파크, 포디움 카메라 수정 |
| **PR #6** (`829e1eb`) | `feat/nyc-manhattan-open-world` | GTA 스타일 NYC 맨해튼 오픈월드 자유주행 모드 최초 구현 (센트럴파크, 타임스퀘어, 브로드웨이, 엠파이어, 크라이슬러, 1WTC, 자유의 여신상, 브루클린 브릿지, 시간대 전환, 텔레포트, 미니맵) |
| **PR #7** (`2057815`) | `feat/nyc-gta-open-world-v2` | 맨해튼 2.2배 대형화 (`X: -880~880`, `Z: -1720~1620`), 브루클린 DUMBO 구역 + 이스트리버 쌍둥이 다리(맨해튼·브루클린 브릿지), 32대 NPC 교통 + OBB 충돌, 부두 점프대 3개 |
| **PR #8** (`759b670`, `0e02f8f`, 머지 `3ecaa30`) | `feat/nyc-photoreal-glb-v3` | 플레이어 GLB 차량 6종 선택 UI, NPC 32대 Kenney GLB 12종(`InstancedMesh`), CC0 2K 실사 스카이 3장 + PMREM + 실사 텍스처 5장, 맨해튼 빌딩 PBR·셋백·물탱크·FAA 항공등·화강암 연석 + 최초 인수인계 문서 작성 |

### 2-2. PR #8 이후 최신 작업 (`feat/phase4-openworld-freedom`, 2026-12-27, 총 16개 커밋)

| 커밋 | 변경 파일 | 작업 내용 및 핵심 성과 |
|---|---|---|
| `0dd2607` | `index.html` | **Phase 1 물리**: 브릿지 3D 물리, SAT OBB 충돌, 6종 차량별 고유 물리 스펙, NYPD 사이렌 구현 |
| `e7348e8` | `index.html` | `PLAYER_VEHICLES` 호이스팅으로 부팅 TDZ 크래시 해결 및 시작 화면 클리핑 수정 |
| `889082d` | `index.html`, `src/assets/embeddedData.js`, `src/audio/engineAudio.js`, `src/config/i18n.js`, `src/config/openWorldSpec.js`, `src/physics/bridgeMath.js`, `src/physics/collision2d.js` | **Phase 2 모듈화**: 모놀리스 `index.html`에서 데이터·오디오·다국어·오픈월드 스펙·브릿지 수학·2D 충돌을 네이티브 ES 모듈(`src/`)로 분리 |
| `4b52c99` | `textures/sky_day.jpg` | 실내 HDRI(`royal_esplanade`)였던 `textures/sky_day.jpg`를 끊김 없는 야외 주간 하늘로 교체 |
| `9375f9f` | `index.html`, `src/render/phase3Graphics.js` | **Phase 3 그래픽**: 실시간 그림자, PBR 아스팔트/보도/유리/차량 맵, 시간대별 Bloom, 맨해튼 도로 스팀 벤트 추가 |
| `0802628` | `index.html`, `src/openworld/phase4Gameplay.js`, `src/render/phase3Graphics.js` | **Phase 4 자유도**: 카메라 시점 전환, 실시간 교차로 신호등, 보행자, 파괴 가능 소품, 자유주행 활동, 동적 날씨 + 스팀 벤트 보완 |
| `fd5bb1e` | `index.html`, `src/config/openWorldSpec.js`, `src/openworld/phase4Gameplay.js`, `src/render/phase3Graphics.js` | GTA V NYC 리밸런싱: 컬링 버그 수정, 96대 차량 & 240명 보행자, 주간 PBR 보정, 미니멀 HUD |
| `f6c0ba9` | `index.html`, `src/openworld/phase4Gameplay.js`, `src/physics/bridgeMath.js` | 관절 3D 보행자 애니메이션 + 다리 내·외측 난간 충돌체 보강 |
| `5dbd1b5` | `index.html`, `src/openworld/phase4Gameplay.js` | 다리 난간 OBB/`prevPos` 벽 관통 수정 + **180대 NYC 차량 & 600명 근접 스트리밍 보행자**로 확장 |
| `925ce1f` | `index.html`, `src/openworld/phase4Gameplay.js` | 오프라인 Draco Ferrari 458 (`models/real/ferrari.glb`) 및 실사 휴먼 LOD 로더 연동 |
| `2ddff9a` | `index.html`, `src/openworld/phase4Gameplay.js` | 살아있는 NYC 거리: 180대 NPC 교통 AI(준법 ~86%, 과속 ~8%, 신호위반 ~6%, 교차로 충돌), 횡단보도 대기·무단횡단·상점 구경 보행자 AI, NYC 거리 소품 |
| `804a956` | `src/openworld/phase4Gameplay.js` | 위화감 있던 `Soldier.glb`·춤추는 `Michelle.glb` 제거, 카페 파라솔·지하철 지구본 기둥 접지, 푸드카트 디테일 강화 |
| `5c1ec91` | `index.html`, `src/openworld/phase4Gameplay.js` | 전수 시각 감사 수정(옥상 물탱크 받침·지붕 접지, 소화전, 개방형 버스정류장, 계단형 MTA 지하철 입구, 브로드웨이 클리어런스 필터) + Quaternius CC0 남녀 시민 GLB 11종(`models/real/civilians/manifest.json`) 로더 연동 |
| `d885251` | `index.html`, `src/config/openWorldSpec.js` | `camera.near = 0.65 / far = 3200`, 도로 Z-fighting 레이어 분리(`0.050..0.125`), `openWorldGroup` 전체 16× 이방성 필터링, 그림자 bias/normalBias, 주간 시네마틱 라이팅·안개 대비, `suv-luxury` 슬롯에 실사 Ferrari 3D 모델 적용 |
| `bfebbaf` | `index.html`, `src/openworld/nycWorldEnrichment.js` | `nycWorldEnrichment.js` 신설: 센트럴파크 3단 수목·구조물, 맨해튼 인도 가로수(철제 보호대), 타임스퀘어 LED 전광판, USPS 우체통, 가판대, 노상 주차 차량, 빌딩 필라스터·돌출 간판, SUV 크로스오버 비율 보정 |
| `2c93007` | `src/openworld/nycWorldEnrichment.js` | 센트럴파크 실사 구조 대규모 보강: **The Lake + 물 위 Bow Bridge + Loeb Boathouse 선착장 & 노 젓는 보트 10척**, **The Pond + Gapstow Bridge**, **The Mall American Elm Allee**, 호숫가 수양버들, **맨해튼 편암(Manhattan Schist)** 암반, 관목 160개, 계절 화단 80개, 곡선형 **Olmsted Park Drive** 순환로, 1939년 클래식 벤치 80개 |

---

## 3. 현재 디렉터리 구조 및 주요 파일

```text
Kart game(Antigravity)/
└── mario-kart-3d/
    ├── index.html                          # 메인 진입점 (HTML/CSS + <script type="module"> 1개)
    ├── Kart-Rider 작업 기록.md              # ★ 본 작업 기록 / 인수인계 문서 (구 HANDOFF.md)
    ├── README.md / AGENTS.md
    ├── docs/superpowers/                   # 과거 카트라이더 빌리지 개편 기획/스펙 문서 (2026-09~10, untracked)
    ├── src/                                # Phase 2~4에서 분리된 네이티브 ES 모듈 9개
    │   ├── assets/embeddedData.js          # 내장 Base64 에셋 데이터
    │   ├── audio/engineAudio.js            # Web Audio 엔진/사이렌/효과음 합성기
    │   ├── config/i18n.js                  # 다국어(KR/US/MX) 사전
    │   ├── config/openWorldSpec.js         # 맨해튼 좌표, 시간대 프리셋, 라이팅/안개 스펙
    │   ├── physics/bridgeMath.js           # 다리 높이/경사/지표면 계산
    │   ├── physics/collision2d.js          # 2D 충돌 유틸리티
    │   ├── render/phase3Graphics.js        # Phase 3 그림자/PBR/Bloom/스팀 벤트
    │   ├── openworld/phase4Gameplay.js     # 180대 교통 AI, 600명 시민, 신호등, 날씨, 거리 소품
    │   └── openworld/nycWorldEnrichment.js # 센트럴파크 실사 구조물/조경, 가로수, 타임스퀘어, 빌딩 깊이
    ├── vendor/three/                       # 오프라인 Three.js r160 + GLTFLoader + DRACOLoader + SkeletonUtils
    ├── models/
    │   ├── kart-oo*.glb (5종) + Kenney 차량 12종 (sharedColormapTexture 공유)
    │   └── real/                           # ★ 현재 Git 미추적(untracked) 로컬 실사 모델
    │       ├── ferrari.glb                 # 오프라인 Draco Ferrari 458
    │       └── civilians/                  # Quaternius CC0 남녀 시민 GLB 11종 + manifest.json
    │           ├── man_Beach.glb, man_Casual.glb, man_Casual2.glb, man_Punk.glb, man_Suit.glb, man_Worker.glb
    │           ├── woman_Casual.glb, woman_Formal.glb, woman_Punk.glb, woman_Suit.glb, woman_Worker.glb
    │           └── manifest.json
    ├── textures/ & Textures/               # 스카이 3장, 벽돌/수면/잔디 + 아스팔트/보도/차량 PBR 맵 (일부 untracked)
    └── sounds/                             # 오디오 9종
```

---

## 4. 반드시 지켜야 할 불변 규칙 (Invariants)

1. **그랑프리(Grand Prix) 0 회귀**: `witch`, `nyc`, `joseon` 3개 서킷, `standard`/`easy` 주행 모드, 포디움 세리머니, 리셋 모두 정상 동작 유지.
2. **멀미 방지 컴포트 카메라 유지**: 카메라 롤 `0°` 고정, 카메라 셰이크 `0`, FOV `62 ~ 73.5` 범위 유지.
3. **성능 & 메시 예산**: 60 FPS 목표. 오픈월드 총 메시 수 `< 210` 유지 (`InstancedMesh` 배칭 적극 활용).
4. **오프라인 & 무과금**: 외부 런타임 CDN 추가 금지, 유료 API 키 금지.
5. **엔트리 구조 불변 조건**:
   - `index.html` 내 `<script type="module">` 태그는 정확히 1개.
   - `sharedColormapTexture` 참조 보존.
   - JS 문자열 안에 리터럴 `</script` 금지.

---

## 5. 현재 남은 한계점 & 2026-12-27 논의 정리 (내일 이어갈 결정 사항)

### 5-1. 사용자가 지적한 핵심 불만 사항
1. **그래픽 퀄리티 & 실제 뉴욕 재현도**: Three.js 절차적 빌딩/도로/수목 기반의 구조적 한계로 인해 여전히 "실제 뉴욕시를 그대로 복붙한 듯한" 현실감과 몰입감이 부족함.
2. **물리 법칙**: 수동 2D/간이 OBB 충돌 기반이라 물체 통과(클리핑), 충돌 반발 부자연스러움 등 물리 완성도에 불만이 남아 있음.

### 5-2. 엔진 전환 및 인프라 검토 결과 (2026-12-27 논의)
- **Unreal Engine 5 + City Sample**:
  - 로컬 설치 시 엔진(50~60 GB) + City Sample(압축 해제 ~205 GB) + 셰이더 캐시까지 **SSD 300~350 GB 이상** + **외장 GPU(VRAM 8 GB 이상)** 필요.
  - **외장 GPU 없는 현재 PC**, **구글 드라이브 실시간 스트리밍**(I/O 지연·로컬 캐시·파일 잠금 충돌), **외장 HDD 직접 실행**(랜덤 읽기 병목·심한 스터터링)으로는 실행 불가.
- **클라우드 GPU PC (Vagon / AirGPU / Paperspace / Shadow PC)**:
  - 외장 GPU 없이 원격으로 UE5 실행 가능하나 유료 과금(시간당 \$0.65~\$1.67 또는 월 \$37.99) + 대용량 스토리지 월 고정비 + 해외 서버 입력 지연이 있음. (결제 수단 제약도 고려 필요)
- **외장 HDD 활용 가능 범위**:
  - 용량이 가벼운 프로젝트(**Unity URP**, **Godot 4**, **현재 웹 프로젝트**) 저장·작업 및 백업용으로는 충분히 사용 가능.

### 5-3. 내일 선택할 다음 단계 옵션
1. **옵션 A — 현재 웹 프로젝트(`mario-kart-3d`)에 진짜 3D 물리 엔진 도입 (`Rapier3D` WASM)**:
   - 추가 설치·디스크 부담 거의 없음, 무료·오프라인 번들 가능, 내장 GPU 구동 가능.
   - 수동 충돌 코드를 `Rapier3D` 강체/콜라이더/레이캐스트 차량 물리로 교체해 **물체 통과·벽 끼임·차량 충돌 문제를 근본적으로 해결**.
   - 그래픽은 무료 **OpenStreetMap(OSM) 실측 맨해튼 건물 풋프린트/높이 데이터**를 오프라인 JSON으로 전처리해 반영하는 방식으로 실제 뉴욕 구조에 더 가깝게 고도화 가능.
2. **옵션 B — 가벼운 네이티브 3D 엔진(`Unity URP` 또는 `Godot 4`)으로 전환**:
   - 디스크 10~20 GB(외장 HDD 활용 가능) + 내장 GPU에서도 동작.
   - **PhysX(Unity) / Jolt(Godot 4)** 진짜 3D 물리 엔진이 기본 내장되어 차량 서스펜션·충돌·물체 통과 방지가 웹 수동 구현보다 훨씬 안정적.
3. **옵션 C — 추후 클라우드 GPU PC 도입 시 UE5 + Cesium 검토**:
   - City Sample(300 GB+) 대신 UE5 + Cesium 조합(80~100 GB)으로 스토리지 비용 최소화.

---

## 6. 현재 Git 상태 & 주의사항

- **현재 브랜치**: `feat/phase4-openworld-freedom` (HEAD: `2c93007`, tracked 코드 파일은 모두 커밋된 상태).
- **주의 — Git 미추적(`untracked`) 로컬 에셋 존재**:
  - `models/real/` (`ferrari.glb`, `civilians/*.glb` 11종, `manifest.json`)
  - `Textures/` (신규 아스팔트·보도·차량 PBR 맵)
  - `vendor/three/examples/jsm/loaders/DRACOLoader.js`, `vendor/three/examples/jsm/utils/SkeletonUtils.js`, `vendor/three/examples/jsm/libs/`
  - 다른 PC로 옮기거나 GitHub에 푸시하기 전에 위 필수 런타임 에셋들을 커밋에 포함할지 결정할 것.

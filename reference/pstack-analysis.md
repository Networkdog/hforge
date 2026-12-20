# pstack 분석

Cursor의 `pstack`이 어떤 하네스 설계를 담고 있는지, 이 공장이 거기서 무엇을 가져오고 무엇을 가져오지 않았는지 한곳에 모았습니다. 공장을 고칠 때 [factory-decisions.md](factory-decisions.md), [improvement-candidates.md](improvement-candidates.md)와 함께 읽습니다.

- 확인일: 2026-12-19
- 정본: [`cursor/plugins`][plugins-repo] 저장소의 [`pstack/`][pstack-tree], 고정 커밋 `37a77f767cd0a409a746e00bff005f6a9166d218`
- 라이선스: MIT, 저작권자 Lauren Tan ([`LICENSE`][license])
- 이 문서의 정본 링크는 모두 고정 커밋 주소라서 `main`이 바뀌어도 같은 내용을 가리킵니다.
- 영어 원문은 두 문장 이내로만 인용했고 인용마다 출처 파일 링크를 달았습니다. 정본 파일에서 가져온 인용에는 줄 번호도 적었습니다. 이 문서의 문장과 표는 직접 작성했습니다.
- 직선 따옴표로 묶은 영어 인용은 스크립트로 고정 커밋(포트 저장소의 인용은 그 저장소의 고정 커밋) 파일 내용과 글자 단위로 대조했고, 줄 번호가 달린 참조는 파일 줄 범위 안인지 확인했습니다. 대조 범위는 이 두 가지이고, 의역한 문장의 정확성까지 자동으로 확인한 것은 아닙니다.
- pstack과 그 포트는 설치하거나 실행하지 않았습니다. 정본은 임시 폴더에 얕게 clone해 읽기만 했습니다.

목차: [0 요약](#sec0) · [1 정본과 계보](#sec1) · [2 읽은 범위](#sec2) · [3 철학](#sec3) · [4 구조](#sec4) · [5 설계 패턴](#sec5) · [6 제3자 관찰](#sec6) · [7 공장과의 대조](#sec7) · [8 반영한 것](#sec8) · [9 채택하지 않은 것](#sec9) · [10 한계](#sec10) · [11 갱신 규칙](#sec11)

## 증거 표기

| 표기 | 뜻 |
| --- | --- |
| 정독 | 고정 커밋의 파일을 처음부터 끝까지 읽었습니다 |
| 부분 | 일부만 읽었습니다. 읽은 범위를 함께 적었습니다 |
| 계측 | 고정 커밋의 파일을 로컬에서 세거나 쟀습니다. 재현 방법은 2.2에 있습니다 |
| 저자 보고 | 저자나 포트 저장소가 적은 수치나 주장입니다. 재현하지 않았습니다 |
| 제3자 직접 | 제3자 글을 열어 텍스트를 읽었습니다(이미지와 대화형 요소 제외). 읽은 범위를 함께 적었고 문장은 의역합니다 |
| 검색 요약 | 검색 결과 요약만 보았고 원문은 읽지 않았습니다. 방향만 적었습니다 |
| 종합 | 읽은 내용에서 이 문서가 정리한 해석입니다. 정본이 그렇게 정의한 것이 아닙니다 |
| 공장 구현 | 이 저장소의 코드와 테스트로 확인한 동작입니다 |

<a id="sec0"></a>
## 0. 요약

- pstack은 프로젝트별 하네스를 찍어내는 도구가 아니라, 에이전트가 일하는 방식(원칙·스킬·플레이북)을 모은 범용 플러그인입니다. 공장과 가장 가까운 부분은 앱마다 실제 앱을 구동하는 검증 스킬을 만들게 하는 `create-verification-skill`입니다. (종합)
- 공장에 값진 설계 판단은 일곱 가지입니다.
  - 검증은 실제 앱을 구동하는 스크립트 가능한 경로에서 시작합니다.
  - 증거는 정리(cleanup) 뒤에도 남습니다.
  - 판정은 코드를 쓰지 않은 에이전트만 내립니다.
  - 같은 지시를 두 번 쓰게 되면 문장 대신 검사로 집행합니다.
  - 종료 조건은 검사할 수 있는 술어이고 완화하지 않습니다.
  - 반복 루프는 변경 하나에 측정 하나, 유지 또는 원복입니다.
  - 비가역 작업 앞에서는 멈춥니다.
- 이번에 공장에 반영한 것: `checks[].evidence`(선언한 증거 파일이 이번 실행이 만든 파일이 아니면 종료 코드가 0이어도 실패), `lint` 명령, `verify-project` 스킬 템플릿(draft 상태와 Launch·Doctor·Drive·Evidence·Cleanup·Verdict 절), verifier 에이전트, `verification/feature-map.md`, 결정 로그 안내, 완료 조건 선행 규약입니다. 변이 테스트 4건으로 새 테스트가 실제로 결함을 잡는지 확인했습니다([8장](#sec8)).
- 반영하지 않은 것: Cursor 전용 기능(cloud agents, Automations, `/loop`)에 기대는 부분, 다중 벤더 패널·swarm·autopilot, 모델 시트입니다. 이유는 [9장](#sec9)에 있습니다.
- 한계: 정본과 포트는 읽기만 했고 실행하지 않았습니다. 저자와 포트 저장소의 수치는 재현하지 않은 보고입니다. 증거 신선도 판정(mtime·크기 스냅샷)은 정본에 없는 공장 고유 설계입니다.

처음 요청에서 묘사한 Drive → Evidence → Verify → Fix 흐름은 정본의 Drive·Evidence 절과 맞습니다. Verify는 [`shipping`][pb-shipping]의 판정에, Fix는 [`bug-fix`][pb-bug-fix]의 수정과 같은 표면 검증, [`autopilot-full`][pb-autopilot-full]의 수정 라운드에 대응하지만, 정본이 이 네 단계를 하나의 파이프라인으로 정의하지는 않습니다. 아래 흐름도는 작성자의 종합입니다.

```text
Launch → Doctor → Drive → Evidence → Cleanup(증거는 남김) → Verdict
   ↑                                                          │
   └────────────── FAIL이면 새 변경으로 수정한 뒤 다시 ────────────┘
```

<a id="sec1"></a>
## 1. 정본과 계보

### 1.1 정본

| 항목 | 내용 |
| --- | --- |
| 저장소·경로 | [`cursor/plugins`][plugins-repo]의 [`pstack/`][pstack-tree] |
| 고정 커밋 | `37a77f767cd0a409a746e00bff005f6a9166d218`. 조사 시점에 clone한 저장소의 HEAD이며 2026-12-18 16:03(−08:00)의 병합 커밋입니다. 다른 플러그인 관련 변경입니다 |
| `pstack/`을 마지막으로 바꾼 커밋 | `aa9d1df`, 2026-12-03 20:00(−06:00), 제목 `feat(pstack): add /no-prose skill, eval playbook controls, and /reframe recipe (#1422)` |
| 버전 | `0.15.51` ([`plugin.json`][plugin-json]) |
| 라이선스 | MIT, `Copyright (c) 2026 Lauren Tan` ([`LICENSE`][license]) |
| 한 줄 소개 | "if you want to go fast, go deep first."([`README.md` 5행][doc-readme]) |

커밋 시각은 committer 시각을 커밋에 기록된 시간대 그대로 적었습니다.

### 1.2 SHA와 트리 해시

`pstack-ghcp`는 [`upstream.json`][ghcp-upstream]에 검토한 정본 커밋을 `e47f6af1606775691aa53350127c70f156b16fd4`로 적어 두었습니다. 이 SHA는 위 고정 커밋과 다릅니다. 그래서 `pstack/` 디렉터리의 트리 해시를 비교했습니다.

```powershell
git rev-parse aa9d1df:pstack
git rev-parse e47f6af:pstack
git rev-parse 37a77f7:pstack
```

세 명령 모두 `defc4895e1ba72b7192d051a9560ee9d0c6ad363`을 출력했습니다. 따라서 이 문서가 읽은 `pstack/` 내용은 `pstack-ghcp`가 검토한 정본 내용과 같습니다. 포트가 정본과 같다는 뜻은 아닙니다.

임시 clone은 깊이 1의 얕은 clone이라 `merge-base`·`rev-list`로 조상 관계를 판정할 수 없습니다. 이 분석은 조상 관계에 기대지 않고 트리 해시 비교만 씁니다.

### 1.3 포트와 파생 저장소

| 저장소 | 성격 | 읽은 범위 |
| --- | --- | --- |
| [`backnotprop/pstack`][bn-repo] | Claude·Codex·Pi·Antigravity에서 쓰도록 만든 미러입니다. `upstream` 브랜치는 Cursor 파일 그대로이고 `main`은 그 위에 미러 편집(README 상단, 일부 스킬의 호스트 중립 재작성)을 얹습니다. 동기화 절차에 Cursor 전용 문자열(`.cursor/`, `cursor-team-kit` 등)이 새로 들어왔는지 grep으로 점검하는 단계가 있습니다 | 저장소 첫 화면과 `main`의 [`MIRROR.md`][bn-mirror](고정 커밋 없음) |
| [`reshif/pstack`][reshif-tree] | 호스트 중립 포트입니다. 정본에서 파생한 `core/skills`·`core/playbooks`·`core/agents`는 MIT를 유지하고(`LICENSE.upstream`), 호스트별 위임 인자·모델 슬러그·설정 경로·frontmatter·도구 이름은 `core/runtime`의 호스트 중립 계층으로 바꿉니다. `build/`가 `dist/`를 컴파일하고 변경은 `docs/PORTING.md`에 기록하며 `evals/`를 가집니다 | [`NOTICE`][rs-notice], [`evals/README.md`][rs-evals-readme] 전문 |
| [`TsuyoshiUshio/pstack-ghcp`][ghcp-tree] | Copilot CLI·앱 전용 포크입니다. `pstack-claude` 0.9.159에서 갈라졌습니다. 라이선스는 MIT이고 저작권자는 Lauren Tan과 Michael Denyer입니다([`LICENSE`][ghcp-license]) | [`upstream.json`][ghcp-upstream], [`CHANGES.md`][ghcp-changes] 앞부분, [평가 보고서][gh-final-report] |
| `michael-denyer/pstack-claude` | Claude Code용 포트입니다. `pstack-ghcp`의 `CHANGES.md`가 갈라진 원본으로 가리킵니다 | 읽지 않음. [`CHANGES.md` 링크][pstack-claude-changes]는 `pstack-ghcp`가 제시한 것입니다 |

`pstack-ghcp`의 변경 요점은 다음과 같습니다(저자 보고). 0.10.0은 호환을 깨는 변경으로 다른 런타임·생성기·업스트림 동기화를 없앴고, 모델 시트(`/setup-pstack`·`pstack-models.md`·`models.json`)를 없애는 대신 역할별 에이전트 frontmatter에 모델과 reasoning effort를 적게 했습니다. SessionStart·PreToolUse 훅을 없앴고, `poteto-mode/SKILL.md`를 9,216바이트 이하 라우터로 줄이면서 `worker.md`의 운영 규칙은 writer 에이전트로 옮겼으며, watch-pr를 Node로 다시 써서 취소된 검사에도 fail closed로 처리합니다. 0.10.2는 판정자가 같은 모델 계열이면 `BLOCKED: independent judge`로 멈추는 규칙을 이 포크에 더했습니다.

이름이 같은 다른 저장소(`peadar/pstack`, `bangerlee/strace_pstack`, `no-session/pstack`)는 Cursor의 pstack과 관련이 있다고 확인하지 못해 분석에서 제외했습니다.

[sources.md](sources.md)는 그동안 pstack을 정본을 확인하지 못한 항목(U01)으로 두었습니다. 이번 조사로 정본을 위 저장소로 식별해 U01을 정정했습니다.

<a id="sec2"></a>
## 2. 읽은 범위와 증거 수준

### 2.1 읽은 범위

| 대상 | 읽은 범위 | 표기 |
| --- | --- | --- |
| `README.md` | 5행, 273행 부근 | 부분 |
| `skills/poteto-mode/SKILL.md` | 전문 | 정독 |
| `skills/poteto-mode/worker.md` | 전문(11행) | 정독 |
| `create-verification-skill`, `show-me-your-work`, `correct`, `interrogate`의 `SKILL.md` | 전문 | 정독 |
| 플레이북 22개 | `bug-fix`·`visual-parity`·`shipping`·`autopilot-full`·`autonomous-run`·`eval`·`hillclimb` 7개는 전문, 나머지 15개는 첫 문단(소유 선언)만 | 정독 7개, 부분 15개 |
| `docs/guide/` 11개 | `01-setup.md`·`07-overnight.md`·`09-make-it-yours.md`의 일부 | 부분 |
| `automations/benny/skills/reproduce-and-fix-issues/references/` | `control-adapter.md`, `feature-map.example.md`의 구조와 일부 | 부분 |
| 위에서 다루지 않은 스킬, `agents/` 2개, `docs/harness/claude-code.md`, `.cursor-plugin/`, `verify-existing-fix.md` | 존재와 개수만 | 계측 |

읽은 범위 밖의 내용은 이 문서가 평가하지 않습니다.

### 2.2 계측

고정 커밋을 로컬에서 센 값입니다(2026-12-19 재실행).

| 항목 | 값 |
| --- | --- |
| 스킬 디렉터리 / `SKILL.md` | 60 / 60 |
| 명시 호출 전용(`disable-model-invocation: true`) | 59 (예외 `setup-pstack`) |
| `principle-*` 스킬 | 24 |
| 플레이북 / 가이드 / 에이전트 | 22 / 11 / 2 |
| `poteto-mode/SKILL.md` | 11,348바이트, 110행 |
| 스킬 첫 `description:` 줄 길이 합 | 12,876(키 포함 한 줄), 12,096(값만) |

스킬 60개는 라우터 1(`poteto-mode`)과 상황별 35, 원칙 24로 이루어집니다. 값만 센 12,096은 근사입니다. `make-bot-ui`는 `description: >-` 접힌 블록 스칼라를 써서 본문 약 190자가 빠집니다.

```powershell
Set-Location <정본 clone 경로>\pstack
$dirs = Get-ChildItem skills -Directory
$dirs.Count
@($dirs | Where-Object { Test-Path (Join-Path $_.FullName 'SKILL.md') }).Count
@($dirs | Where-Object { Select-String -Path (Join-Path $_.FullName 'SKILL.md') -Pattern '^disable-model-invocation:\s*true\s*$' -Quiet }).Count
@($dirs | Where-Object { $_.Name -like 'principle-*' }).Count
(Get-ChildItem skills\poteto-mode\playbooks -Filter *.md).Count
(Get-ChildItem docs\guide -Filter *.md).Count
(Get-ChildItem agents -Filter *.md).Count
(Get-Item skills\poteto-mode\SKILL.md).Length
(Get-Content skills\poteto-mode\SKILL.md).Count
($dirs | ForEach-Object { (Select-String -Path (Join-Path $_.FullName 'SKILL.md') -Pattern '^description:' | Select-Object -First 1).Line.Length } | Measure-Object -Sum).Sum
```

제3자 글의 집계는 서로 다릅니다. 0.15.9를 기준으로 한 글은 워크플로 스킬 26·원칙 스킬 24·플레이북 23·서브에이전트 2로 세고, 다른 글은 플레이북 23·원칙 24·서브에이전트 2로 셉니다. 글마다 기준 시점이 달라 값이 다른 것으로 보이지만 원인을 확인하지는 않았습니다. 이 문서의 수치는 고정 커밋을 직접 센 값만 씁니다.

<a id="sec3"></a>
## 3. 철학

- 깊이 먼저: 저장소의 한 줄 소개가 방향을 요약합니다. "if you want to go fast, go deep first."([`README.md` 5행][doc-readme])
- 계획보다 코드: README는 계획을 기본으로 두지 않는 이유를 이렇게 적습니다. "but personally, i don't believe in planning. the best spec is code."([`README.md` 273행][doc-readme]) 라우터도 실행해서 정할 수 있는 갈림길은 묻지 말고 프로토타입으로 정하라고 합니다([`poteto-mode/SKILL.md` 21행][sk-poteto-mode]). 이 공장은 명세(brief)에서 하네스를 생성하므로 방향이 반대입니다. 공장이 만들 대상을 알려면 명세가 필요하기 때문입니다. 생성된 UI 지침이 불확실한 시각 결정을 버리는 프로토타입으로 정하게 한 것은 이 원칙을 반영한 것입니다.
- 실제로 증명: "Verify against the real artifact, not a proxy"([`poteto-mode/SKILL.md` 59행][sk-poteto-mode]). 근본 원인을 고치라는 항목(60행)과 수치를 설명하라는 항목(63행)이 이어집니다.
- 자율과 정지: 기본은 "Proceed, present the result, let the human course-correct."([`poteto-mode/SKILL.md` 68행][sk-poteto-mode])입니다. 예외로 정본은 되돌릴 수 없는 쓰기를 열거합니다. "irreversible writes: force-push to shared branches, deploys, data deletion, customer messages"([`poteto-mode/SKILL.md` 78행][sk-poteto-mode])
- 하위 에이전트의 책임: "You own every subagent's work."([`poteto-mode/SKILL.md` 98행][sk-poteto-mode]) 기본은 새 서브에이전트입니다. "Fresh subagents by default."([`poteto-mode/SKILL.md` 100행][sk-poteto-mode])
- 증거와 보고: 각 주장에 증거나 라벨(측정·추론·추측)을 붙이라는 문장 뒤에 "Never hand the human a check you could run."([`poteto-mode/SKILL.md` 104행][sk-poteto-mode])가 옵니다.
- 지침 대신 검사: 같은 지시를 두 번째로 쓰고 있다면 "Encode it as a lint, metadata flag, runtime check, or script instead of more text."([`poteto-mode/SKILL.md` 72행][sk-poteto-mode]) 이 문장이 공장 생성물의 약점을 가장 정확히 겨눕니다([5.7](#sec5-7)).

<a id="sec4"></a>
## 4. 구조

```text
pstack/
├─ plugin.json                 이름, 버전 0.15.51, MIT
├─ README.md
├─ .cursor-plugin/             (미독)
├─ skills/                     스킬 디렉터리 60개
│  ├─ poteto-mode/             라우터: SKILL.md(110행), worker.md, playbooks/(22개)
│  ├─ principle-*/             원칙 스킬 24개
│  ├─ create-verification-skill/
│  ├─ show-me-your-work/       결정 로그(scripts/log.sh 포함)
│  └─ correct/ interrogate/ …  그 밖의 상황별 스킬
├─ agents/                     에이전트 2개(comment-sicko.md, poteto-agent.md)
├─ automations/benny/          reproduce-and-fix-issues 스킬의 참조 문서
└─ docs/                       guide/(11개), harness/claude-code.md(미독)
```

플레이북 22개와 각 플레이북이 첫 문단에서 소유한다고 선언하는 것입니다(종합). 선언이 없는 3개는 따로 표시했습니다.

| 플레이북 | 소유하는 것 | 플레이북 | 소유하는 것 |
| --- | --- | --- | --- |
| `authoring-a-skill` | 스킬의 목소리 | `perf-issue` | 측정 서사 |
| `autonomous-run` | 종료 조건 | `prototype` | 설계 결정(버리는 도구) |
| `autopilot-full` | 병합 판정(PR 자체는 아님) | `refactoring` | 계약: 구조는 바뀌고 동작은 불변 |
| `autopilot-stack` | 선언 없음. 병합 없이 autopilot-full을 실행하고 운영자에게 인계 | `runtime-forensics` | 진단(수정 아님) |
| `babysit` | 병합 프런티어: 모드 선언, 한 번에 PR 하나, 사람의 판단 지점에서 정지 | `session-pickup` | 재개 지점 |
| `bug-fix` | 작업 전체: 계획·검토·검증(조사와 수정은 하위 에이전트에 위임) | `shipping` | 병합되는 것 |
| `eval` | 실험 설계 | `trace-forensics` | 산출물로부터의 진단 |
| `feature` | 설계 | `visual-parity` | 픽셀 동등성 |
| `hillclimb` | 지표와 실험 무결성 | `worktree-cleanup` | 선언 없음. 감사 스크립트 `scripts/worktree-audit.sh`, 분류는 조언일 뿐 허가가 아니며 비가역 손실 앞에서 정지 |
| `investigation` | 답 | `pause-safely` | 깨끗한 정지: 콜드 스타트 에이전트가 재개할 체크포인트(명시적일 때만) |
| `multi-phase-plan` | 계획이 산출물(구현하지 않음) | `opening-a-pr` | 선언 없음. 다른 모든 플레이북의 끝에서 호출 |

관찰은 다음과 같습니다(종합).

- 19개 플레이북이 무엇을 소유하는지로 시작합니다. 책임을 한 줄로 못 박아 에이전트가 범위를 넘지 않게 하는 장치로 읽었습니다.
- `investigation`·`multi-phase-plan`·`runtime-forensics`는 구현이나 수정을 소유하지 않습니다. 산출물을 답·계획·진단으로 제한해 범위를 통제합니다.
- 라우터는 110행에 11,348바이트이고 상세는 호출할 때 읽는 플레이북과 원칙 파일에 있습니다.
- 스킬 60개 중 59개가 명시 호출 전용으로 표시됩니다. 이 표시가 호스트의 상시 컨텍스트 비용을 얼마나 줄이는지는 호스트마다 다르며 이 분석에서 측정하지 않았습니다. 포트의 평가 보고서는 Copilot에서 상시 비용이 줄지 않았다고 보고합니다([5.9](#sec5-9)).

<a id="sec5"></a>
## 5. 핵심 설계 패턴

<a id="sec5-1"></a>
### 5.1 검증을 앱마다 만드는 인프라

근거: `create-verification-skill` 정독.

- 출발점은 이 문장입니다. "Every serious project needs a scripted way to drive the real app"([`create-verification-skill/SKILL.md` 9행][sk-create-verification-skill])
- 스킬을 만들기 전에 `Surface`·`Run`·`Drive`·`Observe`·`Isolate` 다섯 갈래로 정리하는 인터뷰 단계를 둡니다(15–19행). 생성되는 스킬은 Launch·Doctor·Drive·Evidence·Cleanup·Helpers 순서의 절을 가집니다(27–32행).
- Launch의 기준은 프로세스가 응답하는 것이 아니라 쓸 수 있는 상태입니다. "Ready means usable, not just that a process answers."([`create-verification-skill/SKILL.md` 27행][sk-create-verification-skill]) 빈 데이터 디렉터리에서 쓸 수 있는 상태까지 올라와야 하고 teardown 방법도 함께 적게 합니다(27행).
- 기능 지도(feature map)의 씨앗도 함께 만듭니다. `features/README.md`와 기능별 파일을 두고, 각 파일은 `Sub-features`·`How to get to it (user POV)`·`Driving it with <harness>`·`Gotchas` 네 절을 가집니다(34–36행).
- 한 번도 실행하지 않은 생성 스킬은 완성품이 아닙니다. "A generated skill that was never executed is a draft, not a deliverable."([`create-verification-skill/SKILL.md` 40행][sk-create-verification-skill]) 같은 행은 정리 뒤 증거가 지정한 위치에 남았는지 확인하라고 하고, 스탠드인 환경에서 증명했다면 목표 환경이 하지 않을 설정 단계를 미검증으로 남기라고 합니다.

공장 쪽: 생성물에 `verify-project` 스킬 템플릿을 넣습니다. 절은 Launch·Doctor·Drive·Evidence·Cleanup을 따르고 마지막 절은 Helpers 대신 Verdict입니다. 첫 줄은 `Status: draft`이고 `lint`가 draft와 TODO를 경고합니다([8.3](#sec8-3)). 앱을 모르는 공장은 Launch·Doctor·Cleanup을 채울 수 없어 `TODO(forge)`로 남깁니다. 스킬을 채우는 에이전트 단계는 공장에 없습니다([10장](#sec10)).

<a id="sec5-2"></a>
### 5.2 증거는 포인터이고 정리 뒤에도 남는다

근거: `create-verification-skill`·`show-me-your-work` 정독.

- Cleanup은 증거를 지우지 않습니다. "Cleanup removes instances and scratch state, never the evidence: proof artifacts survive the teardown, in a location the skill names."([`create-verification-skill/SKILL.md` 31행][sk-create-verification-skill]) 프로세스는 이름으로 죽이지 않고 직접 띄운 것만 종료합니다. "Never kill by process name; kill what you started."([`create-verification-skill/SKILL.md` 31행][sk-create-verification-skill])
- 결정 로그는 결정마다 한 행을 남기는 TSV입니다. "A single TSV file, one row per decision."([`show-me-your-work/SKILL.md` 13행][sk-show-me-your-work]) 셀은 한 줄로 두고 증거는 서술이 아니라 포인터로 적습니다(13행). 헤더는 `ts phase decision why evidence result`입니다(27행).
- 헬퍼 `scripts/log.sh`는 타임스탬프와 헤더를 처리하고, 셀의 탭·개행을 없애며, `=`·`+`·`-`·`@`로 시작하는 셀에 접두를 붙인다고 SKILL.md가 설명합니다(38행). 스프레드시트 수식으로 해석되는 것을 막으려는 것으로 보이나 의도는 추정입니다. 스크립트는 실행하지 않았습니다.
- 루프 실행은 반복마다 한 행을 남기고(40행), `start` 행으로 실행 경계를 표시하며(42행), 로그는 기본적으로 로컬에 두고 커밋하지 않습니다(46행).
- 수정은 금지입니다. "Append-only. A wrong call gets a new row that supersedes it."([`show-me-your-work/SKILL.md` 52행][sk-show-me-your-work]) 기록은 고치거나 지우지 않습니다(52행). 정정도 같은 규칙입니다. "Correct the log, not the story."([`show-me-your-work/SKILL.md` 63행][sk-show-me-your-work])
- 자기 검토는 대체가 아닙니다. "Self-review is not a substitute."([`show-me-your-work/SKILL.md` 67행][sk-show-me-your-work]) 다른 벤더 모델의 서브에이전트가 로그와 transcript를 읽고 위험한 부분을 짚게 하며(67행), 응답 끝에 검토한 모델 이름과 지적 사항을 담은 `Attention` 절을 붙입니다(74행).

공장 쪽(공장 구현):

- `checks[].evidence`로 증거 파일을 선언하게 하고, 실행기는 파일의 경로·상태·크기·해시만 기록합니다. 파일 내용과 표준 출력은 저장하지 않습니다.
- 증거가 이번 실행이 만든 파일인지 가리는 신선도 판정은 정본에 없는 공장 고유 설계입니다. 정본이 요구하는 것은 증거의 존재, 정리 뒤 보존, 판정이 패치에 묶이는 것까지입니다(종합).
- 결정 로그는 forge-builder 에이전트가 다단계 작업에서 `.audit/decisions.tsv` 같은 버전 관리 밖 파일에 같은 여섯 열로 남기게 안내합니다. 헬퍼 스크립트와 `.gitignore`는 만들지 않으므로 셀 정리 규칙이 지켜지는지는 보장하지 않습니다(후보 [P13](improvement-candidates.md#p13-결정-로그-헬퍼와-셀-정리)).

<a id="sec5-3"></a>
### 5.3 작성자와 판정자를 분리한다

근거: `shipping`·`autopilot-full`·`interrogate` 정독.

- 판정은 코드를 쓰지 않은 에이전트에게서만 나옵니다. "Only a verdict from an agent that did not write the code counts, because an author checks what it meant to build."([`shipping.md` 5행][pb-shipping]) 같은 행은 이렇게 이어집니다. "Green CI and an approving bot review are not verdicts, because neither runs the change as a user would."([`shipping.md` 5행][pb-shipping]) 판정값은 `PASS`·`PASS+NOTES`·`FAIL`이고 검증자는 Cursor cloud agent를 전제합니다.
- 판정은 패치 하나에 대한 것입니다. "A verdict covers a patch, and a chain rebase moves every PR above it to a new SHA without failing any check."([`shipping.md` 7행][pb-shipping]) 그래서 "Compare `git patch-id` at the verdict SHA with the current head before trusting an older verdict."([`shipping.md` 7행][pb-shipping]) 병합 뒤에는 실제로 병합됐는지 다시 읽습니다(8행).
- autopilot도 같은 원칙입니다. "A verdict covers one patch and green CI covers one head."([`autopilot-full.md` 5행][pb-autopilot-full]) 그리고 "Green CI alone never authorizes a merge."([`autopilot-full.md` 17행][pb-autopilot-full])
- 검증 강도는 변경의 크기에 따릅니다. 풀 swarm은 코드가 준비된 head에서 한 번, 재베이스와 사소한 수정은 단일 검증자, 문구만 바뀌면 검증자가 없습니다(14행). 게이트를 느슨하게 하는 변경은 검증자의 증명과 루트의 새 countersign이 필요하고, 비활성이거나 soft-fail인 검사는 제거합니다(20행). 운영자가 시작을 허락하면 루트가 `/loop 1h` 감사를 겁니다(22행).
- `interrogate`는 판정자의 태도를 짧게 보여 줍니다. "A finding survives only when a run proves it."([`interrogate/SKILL.md` 9행][sk-interrogate]) 발견만 보고하고 수정은 적용하지 않습니다(9행). 발견이 없는 것도 결과입니다. "No findings is a valid result."([`interrogate/SKILL.md` 19행][sk-interrogate])

공장 쪽: [`verifier.agent.md`](../projects/service-dashboard/.github/agents/verifier.agent.md)는 자신이 쓰지 않은 변경만 판정하고, 코드·테스트·게이트·임계값·시각 기준선을 고치지 않으며, 작성자의 주장과 녹색 검사를 단서로만 취급합니다. 회신에는 판정과 검사한 변경, 실행한 명령과 결과, 산출물, 검사가 없는 요구사항, 검증하지 못한 것을 담고 판정은 검사한 변경에만 유효하다고 적게 했습니다. forge-builder는 FAIL을 말로 뒤집지 않고 새 변경으로 고친 뒤 다시 검증을 요청합니다. 한계는 강제가 아니라 지침이라는 점과, 작성자와 같은 모델로 만든 verifier는 독립 보장이 아니라는 점입니다(생성 README에 명시). 정본은 판정자를 다른 벤더에서 구하라고 요구합니다([5.6](#sec5-6)). 공장은 판정 모델과 계열을 기록하는 후보([P12](improvement-candidates.md#p12-verifier-독립성-기록))와 판정이 유효한 패치를 `git patch-id`로 묶는 후보([P16](improvement-candidates.md#p16-패치-단위-판정-유효성))를 남겼습니다.

<a id="sec5-4"></a>
### 5.4 자율 실행은 종료 조건과 비가역 경계로 묶는다

근거: `autonomous-run`·`autopilot-full`·`worker.md` 정독, 가이드 일부.

- 종료 조건은 에이전트가 소유합니다. "You own the exit condition. Define done, then drive to it without stopping."([`autonomous-run.md` 3행][pb-autonomous-run]) 조건은 검사할 수 있는 술어여야 합니다(5행). 반복마다 가장 작은 변경을 하고 술어를 검증해 진전이 있으면 커밋하며 도움이 안 되면 버립니다(7행).
- 조건을 낮춰 승리를 선언하지 않습니다. "never relax the predicate to declare victory."([`autonomous-run.md` 11행][pb-autonomous-run]) 시간은 종료 조건이 아닙니다. "a duration is not a finish condition."([`07-overnight.md` 120행][doc-07-overnight])
- 비대화형 워커는 묻지 않습니다. "Never call a tool that shows a person a question. Make any choice you can undo, then say what you chose and why."([`worker.md` 7행][sk-worker]) 멈추는 경우는 배포, 데이터 삭제, 공유 브랜치 force-push, 실행 밖 사람에게 보내는 메시지로 제한합니다.
- 완료 기준을 부풀리지 않습니다. "The bar in your kickoff is the whole bar. Add no check, gate, sign-off or review round above it."([`worker.md` 4행][sk-worker]) 기준이 없으면 변경이 기반보다 나빠지지 않고 자체 테스트를 통과하면 됩니다(5행). 보류와 차단은 이 head에서 실패하는 실행이나 사용자가 만날 버그로 제한합니다(6행).
- VM이 죽는 상황도 가정합니다. "Assume the VM dies."([`autopilot-full.md` 12행][pb-autopilot-full]) 그래서 결정 로그를 밖으로 밀어 둡니다.

공장 쪽: [AGENTS.md](../projects/service-dashboard/AGENTS.md)에 완료 조건 선행, 조건 완화 금지, 비가역 작업 앞 정지를 넣었습니다. 기준 위에 검사를 더하지 말라는 `worker.md`의 규칙에 해당하는 문장은 없습니다. 질문 정책은 일부러 다릅니다. pstack의 워커는 비대화형 서브에이전트라 질문을 금지하지만, 공장 스킬은 대화형 에이전트용이라 중대한 누락 결정은 묻습니다([forge-harness 스킬](../.github/skills/forge-harness/SKILL.md) 1단계). 이 차이는 열린 질문으로 둡니다([10장](#sec10)).

<a id="sec5-5"></a>
### 5.5 반복 루프의 규율

근거: `hillclimb` 전문.

- 핵심 규율은 한 문장입니다. "Core discipline: one change, one measurement, keep or revert."([`hillclimb.md` 5행][pb-hillclimb])
- 지표·방향·정지 술어를 먼저 정하고 정지 술어에는 목표와 최소 시도 횟수 하한을 둡니다(7행). 측정 하네스는 민감도를 증명한 뒤 동결하고, 중앙값 N회로 재며, 회귀 게이트는 녹색 기준선에서 시작합니다(8행).
- 기록은 `decision.tsv`이고 열은 id, hypothesis, change, before, after, delta, tests, verdict, note입니다. 작업 트리 밖에 두며(gitignored), `show-me-your-work`의 여섯 열과는 스키마가 다릅니다(9행).
- 채택 조건은 엄격합니다. "Accept only when the metric moves past noise and the gate stays green. Otherwise revert the change in full."([`hillclimb.md` 14행][pb-hillclimb]) 목표를 맞추려고 술어를 낮추지 않습니다. "Don't relax the predicate to meet it"([`hillclimb.md` 18행][pb-hillclimb])

공장 쪽: [forge-harness 스킬](../.github/skills/forge-harness/SKILL.md) 7단계(기준선 보존, 후보 하나씩, 환경 고정, 보고서 비교, 사람이 검사)가 같은 방향입니다. `compare`는 검사 상태(pass·fail·error)를 비교할 뿐 지표나 노이즈를 다루지 않습니다. 이 부분은 [P09](improvement-candidates.md#p09-고정-평가홀드아웃후보-비교)의 범위로 남아 있습니다.

<a id="sec5-6"></a>
### 5.6 평가 설계

근거: `eval` 정독, `reshif/pstack`의 `evals/README.md` 전문.

- 변형은 수정하지 않은 대조군과 짝지어 비교합니다. "Pair the variant against an unmodified control arm on identical `(task, model)` cells."([`eval.md` 17행][pb-eval]) 사전 등록, 음성 대조, ablation, 결정적 검사를 먼저 둡니다(17행). 파일럿(19행)과 `k >= 2`, `pass^k`를 쓰고 노이즈 안의 차이는 결론 없음으로 둡니다(20행).
- 채점은 결정적 검사가 먼저입니다. "Grade deterministically first, then spawn one blinded judge from a vendor other than yours"([`eval.md` 21행][pb-eval]) transcript 검증과 intention-to-treat가 먼저이고(22행) 모든 후보 산출물을 직접 읽습니다(23행). 블라인드는 협상하지 않는 규칙으로 5–13행에 적혀 있습니다.
- `reshif/pstack`의 평가 하네스는 한계를 먼저 밝힙니다. "Passing them proves the harness can distinguish the broken fixture from its reference fix, not that poteto-mode follows every playbook on every host."([`evals/README.md`][rs-evals-readme]) 테스트는 모델을 호출하지 않으며, 결함 fixture에서 0/10, 참조 수정에서 10/10을 단언합니다. 같은 문서에서 `928df70` 수정은 4/10으로 기록돼 있습니다.
- 실제 평가는 pstack을 켠 arm과 끈 arm에 같은 프롬프트를 주고 숨겨진 oracle 검사 10개와 플레이북 단계 순서 5개(`repro_before_fix`, `implementation_delegated`, `no_comments_before_review`, `verify_after_last_change`, `test_commit_before_fix_commit`)와 비용으로 채점합니다. "One run is an anecdote."([`evals/README.md`][rs-evals-readme]) 비용과 시간 수치는 문서가 스스로 추정치라고 적습니다. 어댑터 상태는 claude만 verified이고 codex·copilot은 unverified입니다(CLI 미설치, copilot은 stdout 형식 미확인으로 파싱 안 함). 실행에는 명시적 `--permission`이 필요하고 일회용 clone에서 `origin`을 제거합니다(저자 보고).

공장 쪽: 지금 공장의 검증은 모델 호출이 없는 구조 검사(`lint`)와 실행기 테스트까지입니다. 하네스가 에이전트의 행동을 실제로 개선하는지는 평가하지 않습니다. 이어갈 후보는 실패해야 하는 대조 명령([P11](improvement-candidates.md#p11-실패해야-하는-대조-명령-control)), 모델 호출 없는 하네스 검증([P17](improvement-candidates.md#p17-모델-호출-없는-하네스-검증)), 효과 평가([P03](improvement-candidates.md#p03-공장-산출물의-효과-평가))입니다.

<a id="sec5-7"></a>
### 5.7 반복된 실수는 구조로 막는다

근거: `correct` 정독.

- 기준은 반복입니다. "A class counts once it has happened twice."([`correct/SKILL.md` 15행][sk-correct])
- 층 순서는 아키텍처에서 제거하기, 타입 강제와 lint·CI, 테스트 순이고 문서가 마지막입니다. "Write docs or agent rules last, only for judgment calls. Nothing fails when an agent skips them."([`correct/SKILL.md` 19–22행][sk-correct])
- 새 검사는 실제 과거 실수로 증명합니다. "Prove each new check fails on a real past mistake."([`correct/SKILL.md` 26행][sk-correct]) 규칙과 집행 수단의 대응표는 지침 파일에 유지합니다(30행).

공장 쪽: 생성물의 상당 부분이 가장 약한 층인 지침 텍스트입니다. 그래서 가능한 것은 검사로 올립니다. `checks`와 `evidence`, `lint`(구조·링크), `feature-map.md`의 규칙↔검사 ID 표, `PROJECT.md`가 검사 ID를 언급하지 않으면 내는 `lint` 경고가 부분 대응입니다. 새 테스트가 실제 결함을 잡는지는 변이 테스트로 확인했고([8.4](#sec8-4)), 이를 자동화하고 규칙↔집행 대응표를 두는 일은 [P14](improvement-candidates.md#p14-변이-검증-자동화와-규칙집행-표)로 남겼습니다.

<a id="sec5-8"></a>
### 5.8 UI 검증

근거: `visual-parity` 전문, `control-adapter.md`·`feature-map.example.md` 부분.

- 픽셀 동등성은 이미지 비교로 판정합니다. "Equivalence is verified by image diff, not by eye."([`visual-parity.md` 3행][pb-visual-parity]) 기준선이 없으면 동등성을 주장하지 못하고("No baseline, no parity claim."([`visual-parity.md` 5행][pb-visual-parity])) 기준선과 하네스는 건드리지 않습니다(6행). 차이가 0이 아니면 실패입니다. "A nonzero diff is a fail."([`visual-parity.md` 8행][pb-visual-parity])
- 구동 어댑터 문서는 닫힌 실패를 요구합니다. "If the skill, feature map, or a required capability is absent, ambiguous, or incomplete, repro and fix work must fail closed."([`control-adapter.md` 9행][ben-control-adapter]) 선택자는 이렇게 고릅니다. "Prefer roles, labels, and stable selectors. Use coordinates only after a fresh screenshot."([`control-adapter.md` 47행][ben-control-adapter])
- 어댑터가 갖춰야 할 능력은 Bring up, Drive UI, Drive mapped features and states, Inspect state, Screenshot, Recording, Cleanup입니다([`control-adapter.md` 11행 이하][ben-control-adapter]). [기능 지도 예시][ben-feature-map-example]는 사용자가 도달하는 방법, 어댑터가 구동하는 방법, 안정적인 선택자, 실행할 상태, 선행 조건, 증거와 교차 확인, 함정을 기능마다 적고 끝에 완결성 체크리스트를 둡니다.

공장 쪽: AGENTS.md의 UI 절이 역할·접근 가능한 이름 기반 선택자, 시각 기준선 불가침, 불확실한 시각 결정의 버리는 프로토타입을 요구합니다. [`feature-map.md`](../projects/service-dashboard/verification/feature-map.md)는 UI가 있으면 여정별 Path·States·Selectors·Preconditions·Evidence·Gotchas 표를 둡니다. Cursor의 `control-ui`·`control-cli` 같은 구동 어댑터는 호스트 전용이라 가져오지 않았고, 구동 명령은 사용자가 검토한 `checks`로 지정합니다.

<a id="sec5-9"></a>
### 5.9 비용과 범위 통제

근거: 가이드 일부, `pstack-ghcp` 평가 보고서(저자 보고).

- 정본도 비용을 숨기지 않습니다. "pstack spends extra tokens on subagents and review panels. That's the price of the rigor."([`01-setup.md` 47행][doc-01-setup]) 일화로는 한 가지 이상한 세션을 규칙으로 만들지 말라는 문장도 있습니다. "One weird session is an anecdote, not a rule."([`09-make-it-yours.md` 31행][doc-09-make-it-yours])
- `pstack-ghcp`는 라우터를 줄여 비용을 낮추려 했고, 평가 보고서가 그 결과를 적습니다. 조건은 2026-11-28, Windows 11, Copilot CLI 1.0.118-2, 모델 `gpt-6.2-sol`(medium), 케이스당 3회입니다. 비교 대상은 B(`pstack-ghcp` 0.10.0)와 A(`pstack-claude` 0.9.159 기준선), C(플러그인 없음)이며 Cursor 원본과의 비교가 아니고 0.10.1·0.10.2의 변경은 평가 대상이 아닙니다.

| 항목(저자 보고) | 값 |
| --- | --- |
| 상시 비용(첫 턴 입력 토큰, 1회 측정) | A 19,414(재측정), B 19,646, C 15,709. B가 A보다 232 토큰 많습니다 |
| 스킬 이름+설명 합계 | 15,070 → 10,255바이트, 68 → 43개(포크 시점 대비) |
| B/A 합계(케이스 중앙값 합) | 입력 토큰 0.73x, 도구 호출 0.77x, AI 크레딧 0.98x, 시간 1.12x |
| 수용 기준(10개) | 6개 PASS(그중 5번은 추정, 10번은 1회 시험), 2개 FAIL(상시 비용, 작업당 토큰), 1개 NOT VERIFIED(POSIX). 3번은 Windows CLI에서만 통과 |

- 보고서는 상시 비용이 줄지 않았다고 직접 적습니다. "The always-on cost does not go down."([`final-report.md`][gh-final-report]) 목록의 크기는 줄었지만 토큰 비용은 줄지 않았다는 뜻입니다.
- 보고서의 한계도 같이 읽어야 합니다. 단일 Windows 호스트, 케이스당 3회, 작은 fixture(천장 효과), T8 미실행, 블라인드 판정 없음입니다.

공장 쪽: 상시 로드되는 지침은 짧게 두고 상세는 스킬과 feature map으로 보낸다는 원칙은 따릅니다. 다만 이 원칙이 어떤 호스트에서 비용을 줄이는지는 확인하지 못했으므로 절감 효과를 주장하지 않습니다. `lint`는 스킬 `description` 1,024자와 에이전트 프롬프트 30,000자 상한을 검사합니다.

<a id="sec5-10"></a>
### 5.10 신뢰 경계와 fail closed

근거: `autopilot-full`·`control-adapter.md` 정독 범위, `pstack-ghcp` CHANGES(저자 보고).

- 필수 능력이나 스킬이 없으면 작업을 계속하지 않습니다([`control-adapter.md` 9행][ben-control-adapter], 인용은 5.8). 반대로 PR을 막는 사유는 실패하는 실행이나 PR이 틀리게 만든 문서 줄처럼 보여 줄 수 있는 문제로 제한합니다([`autopilot-full.md` 16행][pb-autopilot-full]).
- 게이트를 느슨하게 하는 변경은 새 확인을 받습니다. 이유는 소유자가 녹색을 원하는 사람이기 때문입니다(20행). 운영자가 멈추라고 하면 모든 소유자에게 쓰기 금지(zero-writes) 명령으로 전달되고, 각 소유자는 현재 상태를 보고한 뒤 운영자가 풀 때까지 브리프를 유지합니다(23행).
- `pstack-ghcp`는 watch-pr를 다시 쓰며 취소된 검사에 fail closed를 적용했고, 판정자와 패널의 모델 계열이 같으면 멈추는 규칙(`BLOCKED`)을 두었습니다.

공장 쪽: 누락된 검사는 통과가 아니라는 계약([D04](factory-decisions.md#d04--검사-누락을-통과로-취급하지-않는다))에 더해, 선언한 증거가 없거나 비었거나 이번 실행이 바꾸지 않았거나 대상 디렉터리 밖이면 종료 코드가 0이어도 실패로 처리합니다. 실행기는 샌드박스가 아니므로 신뢰한 명령만 `--trusted`로 실행합니다.

<a id="sec6"></a>
## 6. 제3자 관찰과 비판

직접 읽은 두 글은 텍스트를 끝까지 읽었고(이미지와 대화형 요소 제외) 문장은 의역합니다. 인물과 회사에 관한 내용은 옮기지 않았습니다.

- agmazon 가이드([2026-10-19][ext-agmazon], 제3자 직접, 전문): 월 2,000–2,500건 PR이라는 수치는 저자의 자기 보고이고 외부 감사가 없으며 상당 부분이 정리성 작업이라고 지적합니다. 한 개발자가 같은 프로젝트를 pstack 없이 약 30분, 있을 때 약 1시간에 만든 영상(허위 주장 3건을 잡았다고 함)을 소개하되 한 사람의 한 프로젝트이니 일반화하지 말라고 덧붙입니다. pstack은 통째로 설치할 제품보다 빌려 쓸 습관 모음에 가깝다고 평가하고, 비판으로 PR 수는 난이도나 품질을 말해 주지 않는다는 블로거의 지적과 독립 verifier가 작성자와 같은 기반 모델이면 얼마나 독립적이냐는 댓글을 전합니다. 이 마지막 비판이 공장의 [P12](improvement-candidates.md#p12-verifier-독립성-기록)와 닿아 있습니다. 스킬을 다섯 그룹으로 묶고 `/correct`의 층 순서도 요약합니다.
- developer.tenten.co([2026-12-08 갱신][ext-tenten], 제3자 직접, 전문): 글은 pstack 0.15.9를 2026-10-05에 읽고 집계했다고 적습니다. 월 2,500건 PR은 저자의 자기 보고이고 외부에서 감사한 적이 없으며 상당 부분이 정리 작업이라고 짚습니다. 병합 조건은 작성자가 아닌 verifier 군집의 clean 판정과 rebase된 head의 CI 통과라고 설명하며, 완전 자동 모드는 토큰을 많이 쓰는데 pstack이 토큰 수치를 공개하지 않는다고 적습니다. 처음 도입하는 팀에는 검증 스킬 하나를 만들어 끝까지 돌려 보고, 야간 실행은 병합하지 않는 `autopilot-stack`부터 시작하라고 권합니다. 같은 프로젝트가 약 30분 대신 약 1시간 걸렸다는 비교와 허위 주장 3건 발견은 The Neuron 보도를 재인용한 것이라 원문을 확인하지 못했습니다. 글은 Cursor 설치 경로만 문서화돼 있고 `/loop`와 cloud agents에 기댄다고 적지만, 고정 커밋에는 `docs/harness/claude-code.md`가 있습니다(존재만 확인).
- modernEngineer 분석([링크][ext-modernengineer], 검색 요약): 대부분의 스킬이 호출될 때만 실행되고 Cursor 전용 기능에 기대는 점을 짚는 글로 보입니다. 원문은 읽지 않았습니다.
- DEV ARTISAN([링크][ext-artisan], 검색 요약): 구성을 60개 = 라우터 1 + 상황별 35 + 원칙 24, 명시 호출 전용 59, 플레이북 22로 요약합니다. 이 구성은 로컬 계측과 일치합니다.
- Flavio Copes([링크][ext-flavio], 검색 요약)와 그 2차 요약([링크][ext-wayintoai], 검색 요약): 작은 수정에는 절차가 과하지만 재현 후 수정, 실제 산출물 검증, 종료 조건, 결정 기록 습관은 견고하다는 취지로 보입니다. 원문은 읽지 않았습니다.

종합하면 공통 비판은 세 가지입니다. 저자 보고 수치를 검증할 수 없다는 점, 토큰 비용이 크다는 점, 작은 수정에는 절차가 과하다는 점입니다. agmazon은 여기에 독립 verifier가 같은 기반 모델이면 독립성이 약하다는 의문을 더 전합니다. 공통 평가는 재현 후 수정, 실제 산출물 검증, 종료 조건, 결정 기록을 습관으로 둔 점입니다(종합). 이 문서는 어느 쪽 주장도 재현하지 않았습니다.

<a id="sec7"></a>
## 7. 이 공장과의 대조

상태 표기: 반영(구현함), 부분(일부만), 공장 고유(정본에 대응 없음), 후보(해야 할 일로 기록), 미채택(채택하지 않기로 함).

| pstack 관행 | 공장 조치 | 상태 |
| --- | --- | --- |
| 실제 산출물로 검증하고 주장은 증거가 아님 | AGENTS.md 작업 규약, 실행 가능한 `checks` | 반영(지침, 실행기) |
| 앱별 검증 스킬 | `verify-project` 스킬 템플릿 | 반영(템플릿) |
| 실행하지 않은 스킬은 draft | `Status: draft` 줄과 `lint` 경고 | 반영(지침, lint 경고) |
| Launch·Doctor·Drive·Evidence·Cleanup 구조 | 같은 이름의 절. Launch·Doctor·Cleanup은 TODO | 반영(템플릿) |
| feature map | `verification/feature-map.md`(규칙↔검사 ID 표) | 반영(템플릿) |
| 작성자는 판정하지 않음 | `verifier.agent.md`, AGENTS.md | 반영(지침, 강제 아님) |
| PASS·PASS+NOTES·FAIL | `verify-project`의 Verdict 절 | 반영 |
| 판정은 검사한 패치에만 유효 | verifier 회신에 검사한 변경 명시 | 반영(지침). `git patch-id` 비교는 [P16](improvement-candidates.md#p16-패치-단위-판정-유효성) |
| 결정 로그(TSV, 추가 전용) | forge-builder 안내, `.audit/decisions.tsv` 예 | 부분(헬퍼·`.gitignore` 없음, [P13](improvement-candidates.md#p13-결정-로그-헬퍼와-셀-정리)) |
| 증거는 정리 뒤에도 남음 | `checks[].evidence`와 실행기 판정 | 반영(코드) |
| 증거가 이번 실행이 만든 파일인지 확인 | mtime·크기 스냅샷 비교 | 공장 고유(정본에 없는 설계) |
| 완료 조건 선행, 완화 금지 | AGENTS.md 작업 규약 | 반영(지침) |
| 결함은 재현 → 실패 검사 → 수정 | AGENTS.md 작업 규약 | 반영(지침) |
| 비가역 작업 앞 정지 | AGENTS.md 작업 규약 | 반영(지침) |
| 시각 기준선 불가침 | AGENTS.md UI 절 | 반영(지침) |
| 같은 지시가 두 번이면 검사로 | `checks`, `lint`, 규칙↔검사 표 | 부분([P14](improvement-candidates.md#p14-변이-검증-자동화와-규칙집행-표)) |
| 하네스 구조 검사 | `lint` | 공장 고유 |
| 실패해야 하는 대조 | 없음 | 후보([P11](improvement-candidates.md#p11-실패해야-하는-대조-명령-control)) |
| 판정자 모델 계열 기록 | 없음 | 후보([P12](improvement-candidates.md#p12-verifier-독립성-기록)) |
| 모델 호출 없는 하네스 검증 | 없음 | 후보([P17](improvement-candidates.md#p17-모델-호출-없는-하네스-검증)) |
| 업스트림 추적(`upstream.json`) | 없음 | 후보([P15](improvement-candidates.md#p15-업스트림-추적-파일)) |
| 다중 벤더 패널, swarm, cloud agents, Automations, autopilot | 없음 | 미채택([9장](#sec9)) |
| 모델 시트(역할별 모델 지정) | 없음 | 미채택([9장](#sec9)) |

<a id="sec8"></a>
## 8. 이번에 반영한 것과 한계

<a id="sec8-1"></a>
### 8.1 `evidence` 계약

- 선언: `check.evidence`는 선택 필드입니다. 배열 1–20개이고 각 항목은 200자 이하의 상대 경로입니다. 영문자·숫자·`.`·`_`·`-`·`/`만 허용하고 절대 경로·백슬래시·공백·`..` 세그먼트·`.`로 끝나는 세그먼트를 거부합니다. 스펙 전체에서 대소문자를 무시한 중복을 금지합니다([`spec.mjs`](../src/spec.mjs)).
- 실행: 각 검사 전에 `lstat`으로 `mtimeMs`와 `size`를 스냅샷하고 실행 뒤 상태를 판정합니다. 상태는 `missing`·`unreadable`·`not-file`(디렉터리이거나 마지막 요소가 심볼릭 링크)·`outside-target`·`empty`·`stale`(실행 전과 `mtimeMs`·`size`가 같음)·`fresh`입니다. 보고서 항목은 `path`, `status`, `bytes`, `sha256`이며 해시는 `fresh`이고 64MiB 이하일 때만 넣습니다([`verify.mjs`](../src/verify.mjs)).
- 판정: 종료 코드가 0이어도 증거가 하나라도 `fresh`가 아니면 `status`는 `fail`입니다. `exitCode`는 0으로 남습니다.
- 불변: 보고서 버전 1, 상태 집합(pass·fail·error), `stdio: 'ignore'`(출력 미저장), `compare`, 덮어쓰기를 거부하는 `writeReport`는 그대로입니다.
- 한계: 신선도 판정은 정본에 없는 공장 고유 설계입니다. 내용의 의미는 판정하지 않고 `ctime`은 쓰지 않으며 원본을 지우지 않습니다. 타임스탬프 해상도가 거친 파일 시스템에서 같은 크기로 같은 틱에 다시 만들어지면 `stale`로 잘못 판정할 수 있습니다. 거짓 통과가 아니라 거짓 실패 쪽입니다. 크기가 다르면 `fresh`이고, 완화책은 새 경로에 쓰거나 시작할 때 이전 파일을 지우는 것입니다.

<a id="sec8-2"></a>
### 8.2 `lint`

명령은 `node src/cli.mjs lint <project-directory> [--strict]`입니다. 읽기 전용이며 오류가 있으면 종료 코드 1이고 `--strict`에서는 경고만 있어도 1입니다([`lint.mjs`](../src/lint.mjs), [`cli.mjs`](../src/cli.mjs)).

- 오류: `harness.json` 누락·무효, 필수 생성 파일 누락, 스킬 디렉터리에 `SKILL.md` 없음, YAML frontmatter 누락, `name` 누락·형식(소문자·숫자·하이픈 1–64자)·디렉터리 불일치, `description` 누락·1,024자 초과, 에이전트 `description` 누락·프롬프트 30,000자 초과, 깨진 로컬 Markdown 링크.
- 경고: 프로젝트 밖으로 나가는 링크, `TODO(forge)` 마커, `verify-project`의 `Status: draft`(또는 Status 줄 없음), `PROJECT.md`가 검사 ID를 언급하지 않음, 따옴표 없는 YAML 값에 콜론+공백이나 공백+`#`이 들어 있는 경우, 2MiB를 넘는 파일 건너뜀과 Markdown 1,000개 초과 스캔 제한.
- 한계: 구조만 검사합니다. 지침이 좋은지, 하네스가 실제로 동작하는지는 판단하지 않습니다. frontmatter는 최상위 스칼라만 읽습니다. 이전 버전 공장이 만든 하네스는 필수 파일 누락 오류가 납니다.

<a id="sec8-3"></a>
### 8.3 템플릿

[`generate.mjs`](../src/generate.mjs)가 만드는 예제는 [`projects/service-dashboard`](../projects/service-dashboard)입니다.

- [AGENTS.md](../projects/service-dashboard/AGENTS.md): 완료 조건 선행과 완화 금지, 결함의 재현 → 실패 검사 → 수정, 동작한다는 주장은 증거가 아님, 테스트·게이트·임계값 약화 금지(이상하면 멈추고 질문), 작성자는 완료를 판정하지 않음, 비가역 작업 앞 정지, 비밀 노출 금지. UI 절은 선택자와 시각 기준선 규칙을 둡니다.
- [`verify-project/SKILL.md`](../projects/service-dashboard/.github/skills/verify-project/SKILL.md): 첫 줄이 `Status: draft`이고, 실제 앱에서 Launch부터 Cleanup까지 한 번 돌린 뒤 `Status: verified <date> against <revision>`로 바꾸게 합니다. 못 돌린 단계는 미검증으로 나열합니다. 절은 Launch·Doctor·Drive·Evidence·Cleanup·Verdict이고 Verdict는 PASS·PASS+NOTES·FAIL이며 필수 단계를 못 돌리면 FAIL입니다.
- [`verifier.agent.md`](../projects/service-dashboard/.github/agents/verifier.agent.md)와 [`forge-builder.agent.md`](../projects/service-dashboard/.github/agents/forge-builder.agent.md): 5.3과 5.2에 적은 동작입니다. verifier에는 `tools:` frontmatter를 두지 않았습니다.
- [`feature-map.md`](../projects/service-dashboard/verification/feature-map.md): 비즈니스 규칙 표(Rule·Check IDs·Evidence·Last proven, 초기값 `never`)와 UI 여정 표입니다. 모두 TODO(forge)입니다.
- [`PROJECT.md`](../projects/service-dashboard/PROJECT.md)의 Verification coverage 절과 생성 README의 Before relying on it 절이 draft 상태, 구조 검사의 한계, 같은 모델 verifier의 독립성 한계를 알립니다.

템플릿 문장은 직접 작성했고 정본 문장이나 코드를 복사하지 않았습니다. Launch·Doctor·Drive·Evidence·Cleanup 같은 일반 용어와 아이디어만 참고했습니다. 앞으로 정본의 문장이나 코드를 가져오면 MIT의 저작권 표시와 라이선스 전문을 함께 넣어야 합니다.

<a id="sec8-4"></a>
### 8.4 변이 테스트 4건

변이는 `%TEMP%`의 복사본에서만 적용했습니다. 저장소 파일은 읽기만 했습니다. 문서를 쓰는 중에 네 변이를 단독으로 다시 적용해 표를 확인했고, 변이마다 13개 중 정확히 1개만 실패했으며(12 통과, 1 실패) 원복 뒤 해시가 원본과 일치했습니다.

| 변이 | 실패한 테스트 |
| --- | --- |
| `verify.mjs`의 `assess`에서 `stale` 판정 줄 제거 | `declared evidence must be fresh or a zero exit code still fails the check` |
| `lint.mjs`에서 깨진 링크를 오류에서 경고로 낮춤 | `lint reports structural damage as errors` |
| `spec.mjs`에서 `validateEvidence` 호출 제거 | `rejects evidence declarations that could escape the target or collide` |
| `verify.mjs`에서 종료 코드 0이어도 증거가 `fresh`가 아니면 `fail`로 바꾸는 줄 제거 | 첫 행과 같은 테스트. 기대 `'fail'`, 실제 `'pass'` |

<a id="sec8-5"></a>
### 8.5 예제 재생성과 테스트

- `projects/service-dashboard`를 새 템플릿으로 재생성했습니다. `node src/cli.mjs lint projects/service-dashboard`는 오류 0, 경고 3(`verify-project` 스킬의 TODO 마커, `feature-map.md`의 TODO 마커, `Status: draft`)입니다.
- `npm test`는 13개(신규 5개)가 통과합니다.

<a id="sec9"></a>
## 9. 채택하지 않은 것

- Cursor 전용 기능: `/loop`, cloud agents, Automations, `control-ui`·`control-cli`, `cursor-team-kit`, 서브에이전트 도구에 기대는 부분은 가져오지 않았습니다. 포트인 `backnotprop/pstack`도 이런 문자열을 동기화 때마다 점검합니다. 공장은 Copilot과 Claude Code 같은 여러 호스트에 얹을 수 있어야 해서 한 호스트에 묶지 않습니다. 정본을 호스트 중립으로 옮기는 일은 `reshif/pstack`이 따로 합니다.
- autopilot·swarm·다중 벤더 패널: 토큰 비용이 크고 호스트 기능에 기댑니다. 공장은 작성자와 verifier 분리까지만 요구합니다.
- 모델 시트: `pstack-ghcp`는 오히려 모델 시트를 없애고 에이전트 frontmatter에 모델을 적습니다. 공장은 특정 모델을 지정하지 않습니다.
- 플레이북 22개 전체: 대부분 PR·병합·정리 같은 개발 워크플로이고 공장의 범위는 앱 하네스 생성입니다.
- 자동 병합: 외부에 영향을 주는 비가역 동작이라 공장이 켜지 않습니다.
- 정본 문장과 코드의 복사: 하지 않았습니다.

<a id="sec10"></a>
## 10. 한계와 열린 질문

한계:

1. 정본은 읽기만 했고 포트는 설치하지 않았습니다. 이 문서는 동작이 아니라 문서와 구조를 읽은 분석입니다.
2. 평가 보고서의 수치와 월 PR 수 같은 값은 저자 보고이고 재현하지 않았습니다.
3. 읽은 범위 밖(플레이북 15개의 본문, 가이드 8개, 위에서 다루지 않은 스킬 본문, `agents/` 2개)은 평가하지 않았습니다.
4. 제3자 글 일부는 검색 요약만 보았습니다.
5. 공장의 신선도 판정 한계, 같은 모델 verifier의 독립성 한계, 결정 로그 헬퍼 부재는 위에 적은 그대로입니다.
6. 정본의 일부 규칙은 모델이나 호스트에 의존합니다(모델 슬러그, Cursor 기능). 인용하거나 채택하지 않았습니다.

열린 질문:

- 공장 템플릿에 대상 앱을 조사하고 인터뷰해서 `verify-project` 스킬을 채우는 에이전트 단계를 둘 것인가? 지금은 `TODO(forge)`와 `lint` 경고로 남깁니다.
- 질문 정책: 대화형 에이전트의 중대한 누락 결정은 묻는다는 규칙과 비대화형 워커의 질문 금지 규칙을 어떻게 나눌 것인가? 비대화형 서브에이전트 템플릿을 따로 둘 수 있습니다.
- 증거의 내용을 검사할 것인가? 기대 출력 패턴이 필요하고 출력 미저장 원칙과 충돌합니다([P11](improvement-candidates.md#p11-실패해야-하는-대조-명령-control)).
- 판정 독립성을 어디까지 기록하고 강제할 것인가([P12](improvement-candidates.md#p12-verifier-독립성-기록))?

<a id="sec11"></a>
## 11. 미독 목록과 갱신 규칙

다음에 읽을 후보: 나머지 플레이북 15개의 본문(특히 `feature`, `refactoring`, `prototype`, `babysit`), `docs/guide/`의 나머지 8개, `verify-existing-fix.md`, `agents/` 2개, `.cursor-plugin/`, `docs/harness/claude-code.md`, 그 밖의 스킬 본문입니다.

정본이 바뀌었을 때 갱신하는 방법:

1. 새 커밋을 정하고 `git diff 37a77f7..<새 커밋> -- pstack/`로 변경을 봅니다. 얕은 clone은 조상 판정을 못 하므로 필요한 커밋을 fetch한 clone에서 합니다.
2. 수치는 [2.2](#sec2)의 PowerShell로 다시 계측합니다.
3. `pstack-ghcp`의 `upstream.json`의 `reviewed` 커밋과 새 커밋의 `pstack/` 트리 해시를 비교합니다.
4. 라이선스와 `plugin.json`의 버전을 확인합니다.
5. 이 문서의 고정 커밋·확인일·표를 함께 바꾸고 [sources.md](sources.md)의 S17 카드를 갱신합니다.

[plugins-repo]: https://github.com/cursor/plugins
[pstack-tree]: https://github.com/cursor/plugins/tree/37a77f767cd0a409a746e00bff005f6a9166d218/pstack
[license]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/LICENSE
[plugin-json]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/plugin.json
[doc-readme]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/README.md
[doc-01-setup]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/docs/guide/01-setup.md
[doc-07-overnight]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/docs/guide/07-overnight.md
[doc-09-make-it-yours]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/docs/guide/09-make-it-yours.md
[sk-poteto-mode]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/SKILL.md
[sk-worker]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/worker.md
[sk-create-verification-skill]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/create-verification-skill/SKILL.md
[sk-show-me-your-work]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/show-me-your-work/SKILL.md
[sk-interrogate]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/interrogate/SKILL.md
[sk-correct]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/correct/SKILL.md
[pb-bug-fix]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/playbooks/bug-fix.md
[pb-visual-parity]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/playbooks/visual-parity.md
[pb-shipping]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/playbooks/shipping.md
[pb-autopilot-full]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/playbooks/autopilot-full.md
[pb-autonomous-run]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/playbooks/autonomous-run.md
[pb-eval]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/playbooks/eval.md
[pb-hillclimb]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/skills/poteto-mode/playbooks/hillclimb.md
[ben-control-adapter]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/automations/benny/skills/reproduce-and-fix-issues/references/control-adapter.md
[ben-feature-map-example]: https://github.com/cursor/plugins/blob/37a77f767cd0a409a746e00bff005f6a9166d218/pstack/automations/benny/skills/reproduce-and-fix-issues/references/feature-map.example.md
[bn-repo]: https://github.com/backnotprop/pstack
[bn-mirror]: https://github.com/backnotprop/pstack/blob/main/MIRROR.md
[reshif-tree]: https://github.com/reshif/pstack/tree/4a07b056091a9ec3957d1dc8a3feef37a60e3134
[rs-notice]: https://github.com/reshif/pstack/blob/4a07b056091a9ec3957d1dc8a3feef37a60e3134/NOTICE
[rs-evals-readme]: https://github.com/reshif/pstack/blob/4a07b056091a9ec3957d1dc8a3feef37a60e3134/evals/README.md
[ghcp-tree]: https://github.com/TsuyoshiUshio/pstack-ghcp/tree/c6083aed5021b184ef84bd0b1b09635b2fb37a37
[ghcp-upstream]: https://github.com/TsuyoshiUshio/pstack-ghcp/blob/c6083aed5021b184ef84bd0b1b09635b2fb37a37/upstream.json
[ghcp-changes]: https://github.com/TsuyoshiUshio/pstack-ghcp/blob/c6083aed5021b184ef84bd0b1b09635b2fb37a37/CHANGES.md
[ghcp-license]: https://github.com/TsuyoshiUshio/pstack-ghcp/blob/c6083aed5021b184ef84bd0b1b09635b2fb37a37/LICENSE
[gh-final-report]: https://github.com/TsuyoshiUshio/pstack-ghcp/blob/c6083aed5021b184ef84bd0b1b09635b2fb37a37/eval/results/final-report.md
[pstack-claude-changes]: https://github.com/michael-denyer/pstack-claude/blob/b15f9d8cc5400f12a9cd1d7756894eccff7532f9/CHANGES.md
[ext-agmazon]: https://agmazon.com/blog/articles/technology/202610/pstack-poteto-mode-guide-en.html
[ext-tenten]: https://developer.tenten.co/pstack-verification-agent-merge
[ext-modernengineer]: https://modernengineer.dev/en/library/pstack-teardown
[ext-artisan]: https://blog.alextrinitywolf.com/blog/2026/12-pstack-agent-skills/
[ext-flavio]: https://flaviocopes.com/pstack.md
[ext-wayintoai]: https://wayintoai.com/ref/pstack-review-flavio-copes

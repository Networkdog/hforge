# 출처와 개발자들의 결과물

모든 카드의 확인일은 **2026-12-19**입니다. S01–S10은 초기 공장 구현에서 확인한 자료이며, S08의 구현 저장소와 S11–S16의 상세 내용은 이번 문서화에서 보완했습니다. S17–S20은 pstack을 분석하며([pstack-analysis.md](pstack-analysis.md)) 추가한 자료입니다. 외부 도구의 설치·실행·벤치마크 재현은 하지 않았습니다.

<a id="s01"></a>
## S01 — GitHub Copilot 사용자 지정

- **원문:** [Customization cheat sheet](https://docs.github.com/en/copilot/reference/customization-cheat-sheet), [Agent skills](https://docs.github.com/en/copilot/concepts/customizations/agent-skills).
- **확인 범위:** 공식 문서의 기능 역할, 저장 경로, IDE·CLI·클라우드 표면별 지원 설명.
- **문제와 결과물:** 항상 적용할 지침, 수동으로 선택할 에이전트·프롬프트, 필요할 때 로드할 스킬, lifecycle hook, 외부 시스템용 MCP를 구분합니다. 같은 설정이 모든 표면에서 동일하게 지원되지는 않습니다.
- **공장 적용:** 프로젝트별 지침·에이전트·스킬을 생성하되 실제 앱 workspace에서의 발견과 적용을 확인해야 합니다.
- **한계:** 문서 경로와 형식이 맞는 것만으로 활성화나 권한 제한을 증명할 수 없습니다. Hooks/MCP의 지원과 보안 정책은 사용하는 표면에서 재확인해야 합니다.

<a id="s02"></a>
## S02 — Agent Skills 공개 명세

- **원문:** [Specification](https://agentskills.io/specification).
- **확인 범위:** 디렉터리 구성, frontmatter 필드, 이름 제약, 점진적 로딩, 검증 도구 안내.
- **문제와 결과물:** `SKILL.md`의 `name`·`description`을 중심으로 스킬을 발견하고, 자세한 지침과 `scripts`·`references`·`assets`를 필요에 따라 읽는 형식입니다.
- **공장 적용:** 짧은 진입 스킬과 별도 프로젝트 명세·디자인 계약으로 문맥을 나눕니다.
- **한계:** 표준 형식 준수와 스킬의 실제 성능은 다른 문제입니다. 현재 공장은 명세에서 안내하는 `skills-ref` 검증기를 통합하지 않았습니다. 공장의 `lint`는 이름 형식·디렉터리 이름 일치·description 길이 같은 일부 규칙만 점검하며 `skills-ref`를 대체하지 않습니다.

<a id="s03"></a>
## S03 — Anthropic skill-creator

- **원문:** [공개 스킬](https://github.com/anthropics/skills/tree/main/skills/skill-creator), [초기 조회 커밋의 SKILL.md](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md).
- **확인 범위:** GitHub MCP로 조회한 스킬의 개요, 의도 수집, 인터뷰·리서치, 평가·개선 절차.
- **문제와 결과물:** 스킬의 목적·발동 조건·출력·검증 가능성을 확인하고, 초안과 테스트 프롬프트를 만든 뒤 정성·정량 평가 및 피드백으로 반복 개선합니다. 설명의 발동 정확도 개선도 다룹니다.
- **공장 적용:** 앱 요구사항을 먼저 수집하고, 생성 결과의 유용성을 평가할 절차를 별도로 둡니다.
- **한계:** “스킬 생성기는 문서만 만들고 평가가 약하다”는 일반화는 이 자료와 맞지 않습니다. 다만 앱의 코어·비즈니스·UI 검증 계약까지 우리 공장에서 자동으로 갖추게 되는 것은 아닙니다.

<a id="s04"></a>
## S04 — Anthropic frontend-design

- **원문:** [공개 스킬](https://github.com/anthropics/skills/tree/main/skills/frontend-design), [초기 조회 커밋의 SKILL.md](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/SKILL.md).
- **확인 범위:** 제품·대상 사용자에 근거한 시각 방향, 타이포그래피, 레이아웃, 디자인 계획·비평, UI 문구.
- **문제와 결과물:** 비슷한 템플릿을 반복하는 대신 제품의 목적에 맞는 시각적 선택을 설명하고, 구현 전 계획과 구현 후 비평을 수행하도록 안내합니다.
- **공장 적용:** 프로젝트별 방향·여정, 상태·반응형 설계, 실제 화면 검토를 디자인 계약에 포함합니다.
- **한계:** 스타일 가이드는 미적 품질을 자동 판정하는 검사기가 아닙니다. 자동화할 수 있는 UI 요건과 사람의 취향·브랜드 판단을 분리해야 합니다.

<a id="s05"></a>
## S05 — SWE-agent

- **원문:** [공식 안내](https://swe-agent.com/latest/), [구현 저장소](https://github.com/SWE-agent/SWE-agent).
- **확인 범위:** 공식 시작 문서의 도구 사용·설정·연구 목적과 mini-SWE-agent 권장 안내.
- **문제와 결과물:** 모델이 저장소를 조사하고 도구를 실행해 문제를 해결하도록 구성하는 코딩 에이전트입니다. 도구나 history processor를 바꾸는 실험에 사용할 수 있습니다.
- **공장 적용:** 문서 생성만으로 완료하지 않고 실제 앱 실행과 검사 결과를 확인한다는 원칙을 참고했습니다.
- **한계:** 공장에 SWE-agent를 내장하지 않았습니다. 공식 시작 문서는 현재 개발의 중심이 mini-SWE-agent로 옮겨갔다고 안내하므로 새 통합은 S16과 함께 검토해야 합니다.

<a id="s06"></a>
## S06 — Inspect AI

- **원문:** [공식 문서](https://inspect.aisi.org.uk/).
- **확인 범위:** 프레임워크 개요, `Task`의 Dataset·Solver·Scorer 구성, 에이전트·도구·sandbox·뷰어 안내.
- **문제와 결과물:** 평가 입력, 문제 해결 과정, 판정을 분리한 평가 프레임워크입니다. 에이전트 평가, MCP 도구와 다양한 실행 격리 환경을 지원한다고 설명합니다.
- **공장 적용:** 하네스 실행과 평가 기준을 구분하고, 결과를 후속 분석에서 읽을 수 있게 관리하는 방향을 참고했습니다.
- **한계:** 내장 통합은 없습니다. 새 통합 시 모델·데이터셋·판정기·격리 환경을 명시해야 하며, 모델 판정 결과를 결정론적 테스트 결과와 섞어 하나의 확정적 판정으로 취급하지 않습니다.

<a id="s07"></a>
## S07 — Promptfoo

- **원문:** [Assertions & metrics](https://www.promptfoo.dev/docs/configuration/expected-outputs/), [Eval guides](https://www.promptfoo.dev/docs/guides/).
- **확인 범위:** 기대 출력·구조·사용자 정의 조건을 검사하는 assertion 설명과 평가 가이드 목록.
- **문제와 결과물:** 출력에 대한 조건을 명시하고 반복 평가하는 도구입니다. equality·JSON 구조·유사도·사용자 정의 함수 등 판정 방식을 구분합니다.
- **공장 적용:** 실행 여부와 합격 조건을 명시하고, 같은 기준으로 후보를 비교하는 방향을 참고했습니다.
- **한계:** 공장의 종료 코드 검증은 Promptfoo assertion과 같지 않습니다. 모델 호출, 비용 측정, trace 평가와 red-team 기능은 통합하지 않았습니다.

<a id="s08"></a>
## S08 — ADAS / Meta Agent Search

- **원문:** [논문 v2](https://arxiv.org/abs/2408.08435v2), [공개 구현](https://github.com/ShengranHu/ADAS).
- **확인 범위:** 논문 초록과 제출 이력, 구현 README의 Meta Agent Search·도메인 확장·안전 경고.
- **문제와 결과물:** 사람이 고정한 에이전트 설계 대신, 이전 발견을 참조해 메타 에이전트가 새 에이전트를 코드로 만들고 평가하는 접근입니다. README는 도메인별 `search.py`와 평가 함수·프롬프트 변경 지점을 안내합니다.
- **저자 보고:** 여러 도메인 및 모델 간 전이에서도 개선 효과가 있다고 설명합니다. 여기서는 그 성능을 재현하지 않았고 공장 성능으로 전용하지 않습니다.
- **공장 적용:** 평가 기반 후보 비교와 변경 이력이라는 아이디어만 참고했습니다.
- **한계:** README가 모델 생성 코드를 실행하는 위험을 직접 경고합니다. 현재 공장은 자동 탐색·변이·실행·승격을 하지 않습니다.

<a id="s09"></a>
## S09 — Playwright 시각 비교

- **원문:** [Visual comparisons](https://playwright.dev/docs/test-snapshots).
- **확인 범위:** `toHaveScreenshot`, 기준 이미지 생성·갱신, 차이 허용 옵션과 렌더링 환경 경고.
- **문제와 결과물:** 기준 이미지와 실제 화면을 비교해 시각 회귀를 검사합니다. OS·브라우저·하드웨어·실행 설정 등에 따라 렌더링이 달라질 수 있다고 설명합니다.
- **공장 적용:** 같은 환경의 시각 기준, desktop/mobile 확인, 의도한 기준 이미지 변경의 검토를 지침에 포함했습니다.
- **한계:** 스크린샷이 동일해도 요구사항이나 미적 품질이 충족된 것은 아닙니다. 현재 공장이 브라우저·스크린샷·trace를 직접 관리하는 것은 아닙니다.

<a id="s10"></a>
## S10 — WCAG 2.2

- **원문:** [W3C Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/).
- **확인 범위:** 접근성 성공 기준과 관련 기술을 탐색하는 공식 참조.
- **문제와 결과물:** 텍스트 대안 등 접근성 요구사항을 기준별로 확인할 수 있습니다.
- **공장 적용:** 키보드·접근 가능한 이름·대비 등을 프로젝트별 요구사항으로 검토하도록 안내합니다.
- **한계:** 검사 도구가 통과했다는 이유만으로 WCAG 전체 준수를 선언하지 않습니다. 대상 화면·상태·범위에 맞는 자동 검사와 사람의 검토가 필요합니다.

<a id="s11"></a>
## S11 — github/awesome-copilot

- **원문:** [공개 저장소](https://github.com/github/awesome-copilot).
- **확인 범위:** README의 agents·instructions·skills·hooks·workflows·plugins 목록, 학습 자료와 설치 전 검토 안내.
- **문제와 결과물:** 커뮤니티가 만든 사용자 지정 요소를 발견하고 재사용할 수 있는 모음입니다. 플러그인 묶음과 설치 안내도 제공합니다.
- **공장 적용:** 기존 조각의 탐색 창구로 활용하되 프로젝트의 지침과 권한·의존성에 맞게 검토합니다.
- **한계:** “복사하는 정적 조각만 있다”는 설명은 현재 README보다 좁습니다. 전체 구성 요소의 품질·호환성·검증 수준을 확인한 것은 아닙니다.

<a id="s12"></a>
## S12 — claude-code-templates

- **원문:** [공개 저장소](https://github.com/davila7/claude-code-templates).
- **확인 범위:** README의 구성 요소 카탈로그, CLI 설치, 파일 미리보기, 설정 병합과 PR 검사 설명.
- **문제와 결과물:** Claude Code의 agents·commands·skills·hooks·MCP·settings 등을 검색·조합·설치하는 도구입니다.
- **저자 설명:** README는 기존 설정을 덮어쓰는 대신 병합하며 plugin validator와 SkillSpector로 PR을 검사한다고 설명합니다. 병합 코드나 검사의 효과를 재현하지 않았습니다.
- **공장 적용:** 향후 설치 전에 생성 파일과 변경 diff를 보여주고 사용자 수정을 보존하는 흐름을 검토할 근거입니다.
- **한계:** Claude Code용 설치 구조를 Copilot에 그대로 적용하지 않습니다. 설치 편의와 앱별 비즈니스 검증은 별개입니다.

<a id="s13"></a>
## S13 — Aider의 lint·test 반복

- **원문:** [Linting and testing](https://aider.chat/docs/usage/lint-test.html).
- **확인 범위:** 자동 lint, `/test`, `--test-cmd`·`--auto-test`, 종료 코드와 출력 계약.
- **문제와 결과물:** 수정 후 lint/test를 실행하고 비정상 종료 결과를 바탕으로 문제를 고치도록 합니다. formatter가 변경 때문에 비정상 종료하면 실제 오류로 혼동할 수 있다는 사례도 설명합니다.
- **공장 적용:** 명령의 의미와 실패 계약을 분명히 해야 합니다. 오류 출력은 후속 수정에 필요한 증거입니다.
- **한계:** 현재 공장은 자동 수정하지 않고 표준 출력·오류를 보고서에 저장하지 않습니다. Aider의 셸 명령 예제를 Windows의 `argv` 계약에 그대로 넣을 수 없습니다.

<a id="s14"></a>
## S14 — Anthropic 장기 작업용 하네스

- **원문:** [Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents), [연계 quickstart](https://github.com/anthropics/claude-quickstarts/tree/main/autonomous-coding).
- **확인 범위:** 공식 글의 장기 작업 실패 사례, initializer/coding 역할 분리, 기능 목록·진행 기록·브라우저 검증. 연계 quickstart의 코드는 실행하지 않았습니다.
- **문제와 결과물:** 문맥이 바뀌면 이전 작업을 잊고, 한 번에 너무 많이 만들거나 일부 구현만 보고 완료를 선언할 수 있다고 보고합니다. 초기 환경 구성과 기능별 점진 작업, 다음 세션을 위한 기록으로 대응합니다.
- **저자 관찰:** 단위 검사나 HTTP 호출만으로 실제 웹 기능의 end-to-end 실패를 놓쳤고, 브라우저로 사용자처럼 검증하도록 명시한 접근이 도움이 됐다고 설명합니다.
- **공장 적용:** 프로젝트의 기능 목록, 검증된 진행 상태, 시작 시 smoke test, 세션 간 인계 기록을 개선 후보로 둡니다.
- **한계:** 기록·브라우저 도구가 모든 실패를 없애지는 않습니다. 현재 공장은 장기 세션 실행기나 자동 Git 기록을 갖추지 않았습니다.

<a id="s15"></a>
## S15 — Agentic Harness Engineering / AHE

- **원문:** [공개 저장소](https://github.com/china-qijizhifeng/agentic-harness-engineering), [연결된 논문](https://arxiv.org/abs/2604.25850).
- **확인 범위:** README의 observability 계층, 평가·분석·개선 반복, 버전 고정과 E2B 환경 안내. 논문 본문 및 실험 코드를 재현 검토하지 않았습니다.
- **문제와 결과물:** 구성 요소 변경, 실행 경험, 변경 의사결정을 구분해 관찰합니다. 모델은 고정하고 프롬프트·도구·middleware·스킬 등의 하네스를 바꾸는 접근입니다.
- **저자 보고:** README에 벤치마크 향상과 전이 결과가 있습니다. 평가 조건과 재현을 확인하지 않았으므로 수치나 순위를 공장 설계의 우월성 근거로 사용하지 않습니다.
- **공장 적용:** 후보 변경과 실패 증거를 연결하고, 요약에서 원본 trace로 돌아갈 수 있게 만드는 방향을 참고합니다.
- **한계:** 별도의 모델·sandbox·검색 서비스와 실험 환경이 필요합니다. 운영 복잡도·비용·실행 격리를 무시한 자동 탐색 도입은 피합니다.

<a id="s16"></a>
## S16 — mini-SWE-agent

- **원문:** [공식 FAQ](https://mini-swe-agent.com/latest/faq/), [공개 구현](https://github.com/SWE-agent/mini-swe-agent).
- **확인 범위:** SWE-agent와의 선택 기준, 선형 history, 독립 subprocess 실행과 stateful shell의 문제 설명.
- **문제와 결과물:** 작은 제어 흐름으로 실행 상태를 단순화합니다. FAQ는 지속 셸에서 종료 감지·셸 손상·중단 후 출력 처리가 복잡했던 경험을 설명합니다.
- **공장 적용:** 각 검증 명령을 독립적으로 실행하고 대상 디렉터리와 인자를 명시하는 선택과 비교할 수 있습니다.
- **한계:** mini의 기본 환경은 bash 또는 이를 제공하는 container runtime을 전제로 합니다. Windows의 현재 공장과 같은 실행 모델이라고 주장하지 않습니다.

<a id="s17"></a>
## S17 — Cursor pstack (정본)

- **원문:** [`cursor/plugins`의 `pstack/`(고정 커밋)](https://github.com/cursor/plugins/tree/37a77f767cd0a409a746e00bff005f6a9166d218/pstack), 정본 파일을 따라가는 미러 [`backnotprop/pstack`](https://github.com/backnotprop/pstack).
- **확인 범위:** 고정 커밋 `37a77f7`에서 `poteto-mode/SKILL.md`와 `worker.md`, `create-verification-skill`·`show-me-your-work`·`correct`·`interrogate` 스킬, 플레이북 7개 전문과 15개의 첫 문단, 가이드와 참조 문서의 일부를 읽었습니다. 읽은 범위의 표는 [pstack-analysis.md](pstack-analysis.md#sec2)에 있습니다. 임시 폴더에 얕게 clone해 읽기만 했고 설치·실행하지 않았습니다. 미러는 동기화 절차 문서(`MIRROR.md`)만 읽었습니다.
- **문제와 결과물:** 에이전트가 완료를 말로만 선언하지 않고 실제 앱을 구동한 증거로 보이게 하는 플러그인입니다. 앱마다 구동 검증 스킬을 만들게 하는 `create-verification-skill`, 정리 뒤에도 증거를 남기는 `show-me-your-work`, 반복된 실수를 구조로 막는 `correct`, 실행으로 증명된 발견만 남기는 `interrogate`를 상황별 플레이북으로 이어 주는 라우터 `poteto-mode`로 구성됩니다.
- **저자 보고:** 월 PR 건수 같은 규모 수치는 저자의 자기 보고이고 외부 감사가 없습니다([S20](#s20)). 재현하지 않았습니다.
- **공장 적용:** `checks[].evidence`, `lint` 명령, `verify-project` 스킬 템플릿(draft 상태와 Launch·Doctor·Drive·Evidence·Cleanup·Verdict 절), verifier 에이전트, `verification/feature-map.md`, 결정 로그 안내, 완료 조건 선행 규약에 반영했습니다. 반영하지 않은 것과 이유는 [pstack-analysis.md 9장](pstack-analysis.md#sec9)에 있습니다.
- **한계:** 프로젝트별 하네스를 만드는 생성기가 아니라 범용 플러그인입니다. Cursor 전용 기능(cloud agents, Automations, `/loop`)과 다중 벤더 패널에 기대는 부분은 가져오지 않았습니다. 읽은 범위 밖의 내용은 평가하지 않았습니다.

<a id="s18"></a>
## S18 — TsuyoshiUshio/pstack-ghcp와 평가 보고서

- **원문:** [`pstack-ghcp`(고정 커밋)](https://github.com/TsuyoshiUshio/pstack-ghcp/tree/c6083aed5021b184ef84bd0b1b09635b2fb37a37), [`upstream.json`](https://github.com/TsuyoshiUshio/pstack-ghcp/blob/c6083aed5021b184ef84bd0b1b09635b2fb37a37/upstream.json), [`CHANGES.md`](https://github.com/TsuyoshiUshio/pstack-ghcp/blob/c6083aed5021b184ef84bd0b1b09635b2fb37a37/CHANGES.md), [평가 보고서](https://github.com/TsuyoshiUshio/pstack-ghcp/blob/c6083aed5021b184ef84bd0b1b09635b2fb37a37/eval/results/final-report.md).
- **확인 범위:** `upstream.json`, `LICENSE`, `CHANGES.md` 앞부분, 평가 보고서를 읽었습니다. 스킬 본문과 코드는 읽지 않았습니다.
- **문제와 결과물:** Copilot CLI·앱 전용 포크로 `pstack-claude` 0.9.159에서 갈라졌습니다. 0.10.0은 호환을 깨며 모델 시트를 없애고 역할별 에이전트 frontmatter에 모델과 reasoning effort를 적게 했고, 라우터를 9,216바이트 이하로 줄이고 watch-pr를 다시 써서 취소된 검사에도 fail closed로 처리합니다. 0.10.2는 판정자가 같은 모델 계열이면 `BLOCKED: independent judge`로 멈추는 규칙을 더합니다.
- **저자 보고:** 평가 보고서(2026-11-28, Windows 11, Copilot CLI 1.0.118-2, `gpt-6.2-sol` medium, 케이스당 3회)는 라우터를 줄인 판이 `pstack-claude` 기준선보다 입력 토큰 0.73x, 도구 호출 0.77x, AI 크레딧 0.98x, 시간 1.12x라고 보고합니다. 상시 비용(첫 턴 입력 토큰)은 줄지 않았다고 스스로 적고, 단일 호스트·작은 fixture·블라인드 판정 없음 같은 한계도 적습니다. 재현하지 않았습니다.
- **공장 적용:** 판정 모델 계열을 기록하는 후보([P12](improvement-candidates.md#p12-verifier-독립성-기록))와 비용 주장의 규율에 참고했습니다. 상시 로드 지침을 짧게 두고 상세를 스킬로 보내는 방향은 따르되 호스트별 절감 효과는 주장하지 않습니다.
- **한계:** Cursor 원본과의 비교가 아니고 0.10.1·0.10.2의 변경은 평가 대상이 아닙니다. 이 공장이 Copilot에서의 동작을 직접 확인한 것은 아닙니다.

<a id="s19"></a>
## S19 — reshif/pstack의 평가 하네스

- **원문:** [`reshif/pstack`(고정 커밋)](https://github.com/reshif/pstack/tree/4a07b056091a9ec3957d1dc8a3feef37a60e3134), [`evals/README.md`](https://github.com/reshif/pstack/blob/4a07b056091a9ec3957d1dc8a3feef37a60e3134/evals/README.md), [`NOTICE`](https://github.com/reshif/pstack/blob/4a07b056091a9ec3957d1dc8a3feef37a60e3134/NOTICE).
- **확인 범위:** `evals/README.md` 전문과 `NOTICE`. 빌드 코드와 평가 코드는 읽지 않았습니다.
- **문제와 결과물:** 호스트 중립 포트의 평가 하네스입니다. 테스트는 모델을 호출하지 않고 결함 fixture에서 0/10, 참조 수정에서 10/10이 나오는지로 채점기가 둘을 구분하는지 확인합니다. 실제 평가는 pstack을 켠 arm과 끈 arm에 같은 프롬프트를 주고 숨겨진 oracle 검사 10개, 플레이북 단계 순서 5개, 비용으로 채점합니다.
- **저자 보고:** 어댑터 상태는 claude만 verified이고 codex·copilot은 unverified이며 비용·시간은 추정치입니다. 문서는 "One run is an anecdote."라고 적습니다. 재현하지 않았습니다.
- **공장 적용:** 모델 호출 없는 하네스 검증([P17](improvement-candidates.md#p17-모델-호출-없는-하네스-검증))과 실패해야 하는 대조 명령([P11](improvement-candidates.md#p11-실패해야-하는-대조-명령-control))의 근거입니다.
- **한계:** 이 하네스가 통과해도 에이전트가 모든 플레이북을 지킨다는 증명은 아니라고 문서가 밝힙니다. 공장에는 가져오지 않았습니다.

<a id="s20"></a>
## S20 — pstack 제3자 해설과 비판

- **원문:** [agmazon 가이드](https://agmazon.com/blog/articles/technology/202610/pstack-poteto-mode-guide-en.html)(2026-10-19), [developer.tenten.co](https://developer.tenten.co/pstack-verification-agent-merge)(2026-12-08 갱신). 검색 요약만 본 글: [modernEngineer](https://modernengineer.dev/en/library/pstack-teardown), [DEV ARTISAN](https://blog.alextrinitywolf.com/blog/2026/12-pstack-agent-skills/), [Flavio Copes](https://flaviocopes.com/pstack.md), [wayintoai](https://wayintoai.com/ref/pstack-review-flavio-copes).
- **확인 범위:** agmazon과 tenten은 텍스트를 끝까지 읽었습니다(이미지와 대화형 요소 제외). 나머지 네 글은 검색 결과 요약만 보았고 원문은 읽지 않았습니다.
- **문제와 결과물:** 월 PR 수치가 자기 보고이고 상당수가 정리 작업이라는 점, 같은 프로젝트가 약 30분 대신 약 1시간 걸렸다는 단일 비교(한 사람의 한 프로젝트라 일반화 금지), 완전 자동 모드의 토큰 비용, 독립 verifier가 작성자와 같은 기반 모델이면 얼마나 독립적이냐는 의문, 작은 수정에는 절차가 과하다는 평가를 전합니다.
- **저자 보고:** 위 수치는 저자 보고를 옮긴 것이거나 The Neuron·영상 보도를 다시 인용한 것입니다. 원문을 확인하거나 재현하지 않았습니다.
- **공장 적용:** 독립성 기록 후보([P12](improvement-candidates.md#p12-verifier-독립성-기록))와 비용을 숨기지 않는 서술 규율의 근거입니다. 이 공장은 PR 처리량이나 시간·토큰 절감을 주장하지 않습니다.
- **한계:** 두 글 모두 2차 해설입니다. 모델·호스트·사용 규모가 달라 이 공장에서의 효과를 예측하지 못합니다.

## 미확인·추가 탐색 후보

- **U01 — `pstack` (해소):** 초기 요청의 이름만으로는 정본을 확정하지 못했습니다. 이번 조사에서 Cursor의 `cursor/plugins` 저장소 `pstack/`을 정본으로 식별했습니다([S17](#s17)). 읽은 범위와 공장 반영 내역은 [pstack-analysis.md](pstack-analysis.md)에 있습니다. 같은 이름의 다른 저장소는 관련을 확인하지 못해 제외했습니다. S05·S13·S14에 근거한 실행·증거·검증·수정 패턴의 논의는 그대로 두며 `pstack`의 성과로 소급해 귀속하지 않습니다.
- **검색 발견 후보:** [awesome-harness-engineering](https://github.com/yenanjing/awesome-harness-engineering), [agent-harness](https://github.com/bouob/agent-harness), [ai-harness-labs](https://github.com/lamhotsiagian/ai-harness-labs), [ai-infra-bench](https://github.com/ai-infra-bench/ai-infra-bench), [blackboard-swarm-automl](https://github.com/ispras/blackboard-swarm-automl). 초기 GitHub 검색 결과의 설명까지만 확인했습니다. 구성·효과·보안성을 판단하거나 추천하지 않습니다.
- **웹 검색 발견 후보:** [Akgithub2028/Agent-Harness](https://github.com/Akgithub2028/Agent-Harness). 검색 요약에 평가·통계 기능 설명이 있었지만 원문 구현과 결과를 검토하지 않았으므로 검증된 근거에서 제외했습니다.

후보를 승격하려면 프로젝트의 정본, 실제 문서·코드, 대상 실행 환경, 라이선스, 필요한 권한과 재현할 최소 사례부터 확인합니다.

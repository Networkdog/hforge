# 현재 공장의 설계 선택

**기준일: 2026-12-19.** 현재 소스를 읽고 정리한 구현 지도입니다. 외부 자료에서 받은 아이디어와 실제 구현 범위를 구분합니다. 개선 후보는 [별도 문서](improvement-candidates.md)에 있습니다. D10–D13은 [pstack 분석](pstack-analysis.md)을 반영해 추가했고, D04와 D06도 그에 맞춰 고쳤습니다.

## D01 — 공장과 앱을 분리한다

- **근거:** [S01](sources.md#s01)·[S02](sources.md#s02)의 사용자 지정 구성, [S03](sources.md#s03)의 요구사항 수집 흐름.
- **선택:** 앱을 직접 scaffold하지 않고 JSON 명세에서 프로젝트별 하네스를 생성합니다. 공장 자체의 진입 스킬은 [.github/skills/forge-harness/SKILL.md](../.github/skills/forge-harness/SKILL.md)입니다.
- **구현:** [generate.mjs](../src/generate.mjs)의 `generate(spec, outputRoot)`가 `outputRoot/<slug>`를 만듭니다. 기본 출력 루트는 [cli.mjs](../src/cli.mjs)의 `projects`입니다.
- **한계:** 생성기는 명세를 파일로 변환합니다. 스택 분석·최적 조합·도메인별 테스트 생성은 자체 알고리즘이 아니라 에이전트와 사용자의 후속 작업입니다. “자동으로 최적화된 하네스”를 보장하지 않습니다.

## D02 — 명세는 명시적이고 검증 가능한 입력으로 둔다

- **근거:** [S03](sources.md#s03)의 목적·출력 확인, [S07](sources.md#s07)의 명시적 판정.
- **선택:** 목표·비즈니스 규칙·제약·UI 여부와 방향·여정, 실행 검사 목록을 입력으로 받습니다.
- **구현:** [spec.mjs](../src/spec.mjs)의 `validateSpec`가 필수 값과 검사 ID·범주·인자·시간 제한을 검사합니다. `checks`의 빈 배열은 허용하지만 검증에서는 누락으로 처리합니다.
- **한계:** 문자열이 채워졌다는 사실이 요구사항의 품질을 증명하지 않습니다. 필드가 정확한 의미인지, 검사가 규칙을 실제로 확인하는지는 검토해야 합니다.

## D03 — 현재는 템플릿에 프로젝트 명세를 연결한다

- **근거:** [S02](sources.md#s02)의 문맥 분리, [S11](sources.md#s11)의 재사용 구성.
- **선택:** 짧은 공통 작업 규칙을 생성하고 프로젝트의 구체적 내용은 `PROJECT.md`·`harness.json`으로 연결합니다.
- **구현:** [generate.mjs](../src/generate.mjs)의 `filesFor`가 지침·에이전트·검증 스킬 등을 구성합니다. UI 여부에 따라 디자인 계약과 리뷰 에이전트를 추가합니다.
- **한계:** 생성된 역할별 지침은 현재 공통 텍스트가 중심입니다. 자동으로 업무별 전략·검증기·디자인 시스템을 설계하는 조합 엔진은 아닙니다. 모든 산출물의 Copilot 로딩을 실행 검증한 것도 아닙니다.

## D04 — 검사 누락을 통과로 취급하지 않는다

- **근거:** [S07](sources.md#s07)의 assertion, [S14](sources.md#s14)의 조기 완료 문제, [S17](sources.md#s17)의 "프록시가 아니라 실제 산출물로 검증한다"는 원칙([분석 3장](pstack-analysis.md#sec3)).
- **선택:** UI 앱은 `core`·`business`·`ui`, 비UI 앱은 `core`·`business`에 최소 한 개씩 검사가 있어야 합니다.
- **구현:** [spec.mjs](../src/spec.mjs)의 `requiredCategories`, [verify.mjs](../src/verify.mjs)의 `verify`.
- **정확한 보장:** 필수 범주가 빠지지 않고 등록된 모든 명령이 0으로 종료해야 보고서의 `status`가 `pass`입니다. 검사가 `evidence`를 선언했다면 선언한 파일이 모두 `fresh`여야 그 검사가 `pass`입니다([D10](#d10--선언한-증거는-이번-실행이-만든-파일이어야-한다)). 오류·비정상 종료·누락은 `incomplete-or-failed`입니다.
- **한계:** 범주별 명령 수를 확인할 뿐 요구사항별 커버리지나 검사의 강도를 평가하지 않습니다. 검증 범위를 줄인 명령도 0으로 종료할 수 있습니다. 증거 선언은 선택이라 선언하지 않은 검사는 종료 코드만으로 판정합니다.

## D05 — 명시적인 신뢰 확인 후 명령을 독립 실행한다

- **근거:** [S08](sources.md#s08)의 생성 코드 실행 위험, [S16](sources.md#s16)의 상태 단순화.
- **선택:** CLI는 `--target`·`--trusted`·`--report`를 요구하고 셸 없이 명령을 순차 실행합니다.
- **구현:** [cli.mjs](../src/cli.mjs)의 `verify` 분기, [verify.mjs](../src/verify.mjs)의 `spawnSync`. `argv[0]`의 `$node`는 현재 Node 실행 파일로 치환합니다.
- **한계:** 현재 사용자 권한과 환경 변수를 상속합니다. 파일·네트워크 접근을 제한하지 않으며, timeout은 하위 프로세스 전체의 종료를 보장하지 않습니다. 신뢰 확인은 격리가 아닙니다.

## D06 — 증거는 작은 보고서부터 시작한다

- **근거:** [S13](sources.md#s13)의 실행 결과 계약, [S15](sources.md#s15)의 관찰 가능성, [S17](sources.md#s17)의 증거는 포인터라는 원칙([분석 5.2](pstack-analysis.md#sec5-2)).
- **선택:** 명세 해시·실행 환경·시각·검사별 상태·종료 코드·signal·오류·시간·누락을 JSON으로 기록합니다. 검사가 선언한 증거 파일은 경로·상태·크기·해시를 같은 보고서에 넣습니다.
- **구현:** [verify.mjs](../src/verify.mjs)의 보고서, [cli.mjs](../src/cli.mjs)의 `wx` 보고서 파일 생성. 기존 보고서가 있으면 검사 전에 거부합니다.
- **한계:** stdout/stderr는 `stdio: 'ignore'`로 저장하지 않습니다. 선언한 증거 파일은 경로·상태·크기·해시만 기록하며 파일을 복사하거나 보관하지 않고, 스크린샷·trace를 공장이 직접 수집하지도 않습니다. 앱 revision도 수집하지 않습니다. 새 보고서의 기존 파일 덮어쓰기 거부는 서명·암호화·위변조 방지가 아닙니다.

## D07 — 현재 비교는 검사 상태의 퇴행만 판단한다

- **근거:** [S06](sources.md#s06)·[S08](sources.md#s08)의 평가와 실행 분리.
- **선택:** 서로 같은 명세 해시와 환경, 빠지지 않고 동일한 검사 ID 집합을 가진 보고서의 통과 상태를 비교합니다.
- **구현:** [verify.mjs](../src/verify.mjs)의 `compare(base, candidate)`.
- **정확한 의미:** 기존 `pass`가 아닌 결과로 바뀌면 `regressed`; 퇴행 없이 다른 결과가 `pass`가 되면 `improved`; 나머지는 `unchanged`입니다.
- **한계:** 지침·앱·테스트·데이터 변경 여부, 모델·브라우저 버전, 실행 비용, 반복 평가의 분산을 확인하지 않습니다. 개선 판정은 품질·통계·인과의 증명이 아닙니다.

## D08 — UI는 필수 책임이되 사람의 판단을 남긴다

- **근거:** [S04](sources.md#s04)·[S09](sources.md#s09)·[S10](sources.md#s10).
- **선택:** UI 앱에 디자인 계약과 디자인 리뷰 역할을 추가하고 여정·상태·반응형·키보드·시각 검토를 안내합니다.
- **구현:** [generate.mjs](../src/generate.mjs)의 `uiWorkflow`와 UI 조건부 파일. [예제 DESIGN.md](../projects/service-dashboard/DESIGN.md)를 참고하세요.
- **한계:** Playwright·접근성 검사기·스크린샷 판정기를 공장이 설치하거나 실행하는 것은 아닙니다. 현재 `ui` 범주는 등록된 명령을 실행하는 계약입니다.

## D09 — 기존 프로젝트 디렉터리를 덮어쓰지 않는다

- **근거:** [S12](sources.md#s12)의 설치·병합 문제를 고려한 보수적인 시작점.
- **선택:** 기존 대상 디렉터리가 있으면 생성이 실패합니다. 파일 쓰기는 `wx`를 사용합니다.
- **구현:** [generate.mjs](../src/generate.mjs)의 디렉터리 생성과 파일 쓰기.
- **한계:** 안전한 재생성·병합·마이그레이션은 없습니다. 생성 도중 실패했을 때 전체 생성의 원자성·자동 복구를 보장하지 않습니다.

## D10 — 선언한 증거는 이번 실행이 만든 파일이어야 한다

- **근거:** [S17](sources.md#s17)의 증거 규율. 증거는 정리 뒤에도 남아야 하고, 각 판정은 지정한 위치의 포인터로 뒷받침돼야 합니다([분석 5.2](pstack-analysis.md#sec5-2)).
- **선택:** 검사가 만들어야 하는 산출물(테스트 보고서, 스크린샷, trace 등)을 `checks[].evidence`에 상대 경로로 선언하게 하고, 실행 전후의 `lstat`(`mtimeMs`·`size`)을 비교해 이번 실행이 만들거나 바꾼 파일만 인정합니다.
- **구현:** [spec.mjs](../src/spec.mjs)의 `validateEvidence`(배열 1–20개, 항목 200자 이하의 상대 경로, 영문자·숫자·`.`·`_`·`-`·`/`만 허용, 절대 경로·백슬래시·공백·`..`·`.`로 끝나는 세그먼트 거부, 스펙 전체에서 대소문자를 무시한 중복 금지)와 [verify.mjs](../src/verify.mjs)의 `snapshot`·`assess`. 상태는 `missing`·`unreadable`·`not-file`·`outside-target`·`empty`·`stale`·`fresh`이고, 해시는 `fresh`이면서 64MiB 이하일 때만 기록합니다. 보고서 version 1과 검사 상태 집합(pass·fail·error)은 그대로입니다.
- **정확한 보장:** 선언한 증거가 하나라도 `fresh`가 아니면 종료 코드가 0이어도 그 검사는 `fail`이고 `exitCode`는 0으로 남습니다. 심볼릭 링크로 선언한 경로는 `not-file`, 실제 경로가 대상 디렉터리 밖이면 `outside-target`입니다.
- **한계:** 정본에 없는 공장 고유의 설계입니다. 비어 있지 않고 이번 실행이 바꾼 파일이면 내용과 상관없이 `fresh`이므로 내용이 올바른지는 판정하지 않습니다. 타임스탬프 해상도가 거친 파일 시스템에서 같은 크기로 같은 틱에 다시 만들어지면 `stale`로 잘못 판정할 수 있습니다(거짓 통과가 아니라 거짓 실패 쪽). 새 경로에 쓰거나 시작할 때 이전 파일을 지우면 피할 수 있습니다. 내용 검사는 [P11](improvement-candidates.md#p11-실패해야-하는-대조-명령-control)과 함께 열린 질문입니다([분석 10장](pstack-analysis.md#sec10)).

## D11 — 검증 스킬은 한 번 실행하기 전까지 초안이다

- **근거:** [S17](sources.md#s17)의 `create-verification-skill`. 한 번도 실행하지 않은 생성 스킬은 완성품이 아니라 초안이라고 봅니다([분석 5.1](pstack-analysis.md#sec5-1)).
- **선택:** 공장은 대상 앱을 구동해 볼 수 없습니다. 그래서 생성하는 `verify-project` 스킬의 첫 줄을 `Status: draft — never run against the real application.`으로 두고, 앱을 알아야 채울 수 있는 Launch·Doctor·Cleanup 절은 `TODO(forge)`로 남깁니다. 실제 앱에서 한 번 돌린 뒤 `Status: verified <date> against <revision> — <what was run>`로 바꾸고, 돌리지 못한 단계는 미검증으로 나열하게 합니다.
- **구현:** [generate.mjs](../src/generate.mjs)의 `verifySkill`, [lint.mjs](../src/lint.mjs)의 경고(`TODO(forge)` 마커, `Status: draft` 또는 `Status` 줄 없음).
- **한계:** `lint`는 draft 표시와 TODO 마커를 경고할 뿐 `verified` 표기가 사실인지는 확인하지 않습니다. 대상 앱을 조사해 스킬을 채우는 에이전트 단계는 공장에 없습니다([분석 10장](pstack-analysis.md#sec10)).

## D12 — 판정은 작성자가 아닌 verifier에게 맡긴다

- **근거:** [S17](sources.md#s17)의 `shipping`·`interrogate`. 코드를 쓰지 않은 에이전트의 판정만 인정하고 판정은 검사한 패치에만 유효합니다([분석 5.3](pstack-analysis.md#sec5-3)). 독립성의 한계는 [S18](sources.md#s18)·[S20](sources.md#s20)이 다룹니다.
- **선택:** 생성물의 `AGENTS.md`와 `.github/copilot-instructions.md`에 "작성자는 완료를 판정하지 않는다"를 두고, `verifier.agent.md`는 자신이 쓰지 않은 변경만 판정하며 코드·테스트·게이트·임계값·시각 기준선을 고치지 않게 합니다. `forge-builder.agent.md`는 FAIL을 말로 뒤집지 않고 새 변경으로 고친 뒤 다시 검증을 요청하게 합니다.
- **구현:** [generate.mjs](../src/generate.mjs)의 `workflow` 상수와 `filesFor`가 만드는 두 에이전트 파일. verifier에는 `tools:` frontmatter를 두지 않았습니다.
- **한계:** 지침일 뿐 강제하는 장치가 없습니다. 작성자와 같은 모델로 만든 verifier는 새 눈일 뿐 독립 보장이 아니라고 생성 README가 밝힙니다. 판정 모델의 기록은 [P12](improvement-candidates.md#p12-verifier-독립성-기록), 판정이 유효한 패치를 `git patch-id`로 묶는 일은 [P16](improvement-candidates.md#p16-패치-단위-판정-유효성)으로 남겼습니다.

## D13 — 생성된 하네스의 구조를 lint로 검사한다

- **근거:** [S02](sources.md#s02)의 스킬 형식 제약, GitHub의 [사용자 지정 에이전트 구성 문서](https://docs.github.com/en/copilot/reference/custom-agents-configuration)(`description` 필수, 프롬프트 최대 30,000자), [S17](sources.md#s17)의 같은 지시를 두 번 쓰게 되면 텍스트 대신 검사로 집행한다는 원칙([분석 5.7](pstack-analysis.md#sec5-7)).
- **선택:** 생성하거나 사람이 고친 하네스 디렉터리가 구조적으로 깨지지 않았는지 읽기 전용으로 검사합니다. `node src/cli.mjs lint <project-directory> [--strict]`는 오류가 있으면 종료 코드 1이고, `--strict`에서는 경고만 있어도 1입니다.
- **구현:** [lint.mjs](../src/lint.mjs)의 `lintHarness`와 [cli.mjs](../src/cli.mjs)의 `lint` 분기. 오류는 `harness.json` 누락·무효, 필수 생성 파일 누락, `SKILL.md` 없는 스킬 디렉터리, frontmatter 누락, `name` 형식·디렉터리 불일치, `description` 누락·1,024자 초과, 에이전트 `description` 누락·프롬프트 30,000자 초과, 깨진 로컬 Markdown 링크입니다. 경고는 프로젝트 밖으로 나가는 링크, `TODO(forge)` 마커, `verify-project`의 `Status: draft`, `PROJECT.md`가 검사 ID를 언급하지 않음, 따옴표 없는 YAML 값의 위험한 모양, 2MiB·1,000개 스캔 제한입니다.
- **한계:** 구조만 검사합니다. 지침이 좋은지, 하네스가 실제로 동작하는지는 판단하지 않습니다. frontmatter는 최상위 스칼라만 읽고, 이전 버전 공장이 만든 하네스는 필수 파일 누락 오류가 납니다. [S02](sources.md#s02)가 안내하는 `skills-ref` 검증기를 대신하지 않습니다.

## 현재 구현하지 않은 것

외부 도구 내장 통합, 자동 모델 실행·하네스 탐색·승격, 실행 sandbox, UI 자동 평가, 공장 생성물의 자동 설치·병합은 아직 없습니다. 요구사항별 추적성은 `feature-map.md`의 규칙↔검사 표(템플릿)까지이고, 표가 사실인지는 자동으로 확인하지 않습니다. 증거는 선언한 파일의 경로·상태·크기·해시를 기록할 뿐 증거 패키지(수집·보관·민감정보 제거)는 만들지 않습니다.

pstack 분석에서 후보로만 남긴 것: 실패해야 하는 대조 명령([P11](improvement-candidates.md#p11-실패해야-하는-대조-명령-control)), 판정 모델 기록([P12](improvement-candidates.md#p12-verifier-독립성-기록)), 결정 로그 헬퍼([P13](improvement-candidates.md#p13-결정-로그-헬퍼와-셀-정리)), 변이 검증 자동화([P14](improvement-candidates.md#p14-변이-검증-자동화와-규칙집행-표)), 업스트림 추적 파일([P15](improvement-candidates.md#p15-업스트림-추적-파일)), 패치 단위 판정([P16](improvement-candidates.md#p16-패치-단위-판정-유효성)), 모델 호출 없는 하네스 검증([P17](improvement-candidates.md#p17-모델-호출-없는-하네스-검증)). 대상 앱을 조사해 `verify-project` 스킬을 채우는 에이전트 단계도 없습니다. 자세한 사용 계약은 [공장 README](../README.md)에 있습니다.

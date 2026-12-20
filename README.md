# hforge

앱을 직접 생성하는 도구가 아니라, 앱별 요구사항을 **프로젝트별 하네스**로 만드는 로컬 공장입니다. Copilot 호환 지침과 스킬, 프로젝트 명세, 실행 가능한 검증 계약을 함께 관리합니다. Node.js 20 이상이 필요하며 외부 패키지는 없습니다.

## 빠른 시작

1. Copilot에 만들 앱을 설명하고 `forge-harness` 스킬 또는 `harness-architect` 에이전트를 사용해 프로젝트별 하네스를 요청합니다. 또는 [예제 명세](examples/product-brief.json)를 복사해 앱의 목표, 비즈니스 규칙, 제약, UI 방향과 사용자 여정으로 직접 수정합니다. `slug`는 소문자·숫자·단일 하이픈만 사용합니다.
2. 검증 전에 `checks`를 실제 앱의 테스트 명령으로 채우고 각 명령과 영향을 직접 검토합니다. UI가 있으면 `core`, `business`, `ui`가 각각 적어도 하나 필요합니다. UI가 없으면 `ui.enabled`를 `false`로 설정하고 `core`, `business`를 구성합니다.
3. 하네스를 생성합니다.

   ```powershell
   node src/cli.mjs generate <your-brief.json>
   ```

   `projects\<slug>`가 생성됩니다. [생성된 예제](projects/service-dashboard/PROJECT.md)의 검증 명령은 비어 있어 검증에 통과하지 않습니다. 기존 디렉터리는 덮어쓰지 않습니다. 생성 시 출력 경로를 바꾸려면 `--out <directory>`를 사용합니다.

   생성물에는 지침(`AGENTS.md`, `.github\copilot-instructions.md`), 프로젝트 명세(`PROJECT.md`, `harness.json`), `verify-project` 스킬, `forge-builder`·`verifier` 에이전트, 규칙과 검사의 대응을 적는 `verification\feature-map.md`가 들어 있습니다. UI가 있으면 `DESIGN.md`와 `design-review` 에이전트도 만듭니다. `verify-project` 스킬은 `Status: draft`로 생성됩니다. Launch·Doctor·Cleanup의 `TODO(forge)`를 실제 앱에 맞게 채우고 한 번 실행해 보기 전에는 초안입니다.

   생성한 디렉터리의 구조는 `lint`로 점검합니다.

   ```powershell
   node src/cli.mjs lint projects/<slug>
   ```

   `lint`는 파일만 읽고 아무것도 실행하지 않습니다. 필수 파일 누락, 스킬·에이전트 frontmatter 오류(이름 형식, 디렉터리 이름과의 불일치, description 누락·길이 초과), 깨진 로컬 링크는 오류입니다. `TODO(forge)` 표식, `Status: draft` 스킬, 프로젝트 밖으로 나가는 링크 같은 것은 경고입니다. 오류가 있으면 종료 코드가 1이고, `--strict`를 주면 경고도 실패로 처리합니다. 통과해도 하네스가 실제로 동작하거나 에이전트가 지침을 따른다는 뜻은 아닙니다.

4. 생성된 디렉터리를 VS Code에서 열면 그 아래의 Copilot 지침과 스킬을 발견할 수 있습니다. 앱 소스가 별도 디렉터리에 있으면 workspace에 함께 추가하고, 에이전트에게 대상 앱 경로를 알려 주세요. 실제 적용 범위는 사용하는 Copilot 표면과 workspace 설정에 따라 다릅니다. 생성 파일을 앱 루트에 설치하거나 기존 설정을 자동 병합하지 않습니다.
5. 앱을 구현한 뒤 공장 루트에서 검증합니다. 보고서 디렉터리는 미리 만들어야 합니다.

   ```powershell
   New-Item -ItemType Directory -Force reports
   node src/cli.mjs verify projects/<slug>/harness.json --target <app-directory> --trusted --report reports/baseline.json
   ```

   오류·시간 초과·비정상 종료, 필수 범주의 누락, 선언한 증거 파일의 결함은 실패합니다. 각 명령의 표준 출력은 저장하지 않습니다. 실패 원인을 확인하려면 신뢰할 수 있는 해당 명령을 직접 실행해야 합니다. 보고서에는 종료 상태, 소요 시간, 명세 해시와 실행 환경이 기록됩니다. 앱이나 테스트 자체가 파일을 만들거나 출력할 수 있으므로 민감정보에 유의하세요.
6. 한 번에 한 가지 하네스 변경을 제안하고 같은 앱·고정 테스트·환경에서 새 보고서를 만듭니다. 명령이나 명세를 변경하면 비교가 거부됩니다.

   ```powershell
   node src/cli.mjs compare reports/baseline.json reports/candidate.json
   ```

   `improved`는 실패/오류에서 통과로 바뀐 검사만 있고 기존 통과의 퇴행이 없다는 뜻입니다. 이는 품질 향상이나 통계적 유의성의 증명이 아닙니다. 자동 변이, 모델 실행, 자동 승격은 구현하지 않았습니다. 사람의 검토와 별도의 홀드아웃 평가가 필요합니다.

## 명세와 검증 계약

`checks`는 다음과 같은 객체의 배열입니다. 실행 파일과 각 인자를 **별도 문자열**로 지정합니다. `$node`는 공장을 실행하는 Node 실행 파일입니다.

```json
{
  "id": "business-tests",
  "category": "business",
  "description": "Authorization and incident state transitions",
  "argv": ["$node", "--test", "tests/business.test.mjs"],
  "timeoutMs": 60000
}
```

명세는 요구사항을 임의로 추론하지 않습니다. 항목은 비어 있지 않아야 하며 `checks`만 빈 배열을 허용합니다. 검증 명령은 앱 디렉터리에서 순차 실행하고 셸을 사용하지 않습니다. 파이프, 리디렉션, 셸 내장 명령 및 Windows `.cmd` 래퍼를 직접 실행하는 방식은 지원하지 않습니다. 필요한 경우 신뢰할 수 있는 실행 파일/스크립트를 명시하세요.

검사는 선택적으로 `evidence`를 선언할 수 있습니다. 그 검사가 이번 실행에서 만들거나 갱신해야 하는 파일(테스트 보고서, 스크린샷, trace 등)의 대상 앱 기준 상대 경로 1–20개입니다.

```json
"evidence": ["test-results/results.json", "test-results/home.png"]
```

- 경로는 `/`로 구분하고 영문자·숫자·`.`·`_`·`-`만 쓰며 200자 이하입니다. 절대 경로, `..`, 백슬래시, 공백은 거부하고 대소문자를 무시한 중복도 거부합니다.
- 명령이 0으로 종료해도 선언한 파일이 하나라도 `fresh`가 아니면 그 검사는 `fail`입니다(`exitCode`는 0 그대로). `fresh`는 일반 파일이고 대상 디렉터리 안에 있으며 비어 있지 않고, 실행 전에는 없었거나 수정 시각 또는 크기가 달라졌다는 뜻입니다. 그 밖의 상태는 `missing`, `unreadable`, `not-file`(심볼릭 링크 포함), `outside-target`, `empty`, `stale`입니다.
- 보고서에는 증거마다 경로·상태·바이트 수·SHA-256만 남고 파일 내용은 복사하거나 보관하지 않습니다. 64 MiB를 넘는 파일은 해시를 계산하지 않습니다. 증거를 선언하지 않은 검사의 보고서 항목은 달라지지 않습니다.
- 신선도 판정은 수정 시각과 크기를 비교하는 휴리스틱입니다. 이전 실행과 같은 시각·크기로 다시 만들어진 파일은 `stale`로 판정되어 거짓으로 실패할 수 있습니다. 내용이 올바른지는 확인하지 않으므로 파일이 있다는 사실이 요구사항의 충족을 뜻하지 않습니다.

검증기의 `pass`는 **등록된 각 명령이 0으로 종료했고 범주가 빠지지 않았으며, 증거를 선언한 검사는 그 파일이 이번 실행에서 만들어졌다**는 뜻일 뿐입니다. 검사가 실제 요구사항을 검증하는지, UI가 아름다운지, 접근성에 완전히 부합하는지는 별도 검토가 필요합니다. 브라우저 테스트는 앱의 Playwright 등으로 실제 여정·뷰포트·키보드·접근성·스크린샷을 검사하도록 구성하세요. 시각 기준 이미지는 동일한 렌더링 환경에서 만들고 변경을 검토하세요.

## 보안 경계

- `--trusted`는 사용자의 명시적 실행 확인일 뿐 권한 제한이나 샌드박스가 아닙니다. 명세와 대상 앱의 모든 명령 및 의존 코드를 검토하고 신뢰할 때만 실행하세요. 외부에서 받은 명세나 생성된 코드를 격리 없이 실행하지 마세요.
- 검증 명령은 현재 사용자 권한과 환경 변수를 그대로 상속하고 파일·네트워크에 접근할 수 있습니다. 시간 초과는 보안 경계가 아니며 하위 프로세스까지 종료한다는 보장은 없습니다.
- 명세·명령 인자·보고서에 자격 증명이나 개인정보를 넣지 마세요. 보고서는 자동으로 암호화하거나 민감정보를 제거하지 않습니다.
- 보고서는 기존 파일을 덮어쓰지 않지만 서명되거나 위변조 방지되지 않습니다. 비교 결과는 신뢰할 수 있는 원본 보고서에 한합니다. 테스트 자체를 바꾸면 동일한 명령이라도 비교의 공정성이 깨질 수 있으므로 테스트와 데이터의 변경 여부도 별도로 검토해야 합니다.

## 구성과 개발

- `src\spec.mjs`: 명세 유효성 검사(`evidence` 경로 검증 포함)
- `src\generate.mjs`: 프로젝트별 지침, 스킬, 에이전트와 검증 지도 생성
- `src\lint.mjs`: 생성된 하네스의 구조 점검(파일만 읽음)
- `src\verify.mjs`: 명시적 검증, 증거 파일 신선도 판정과 보고서 비교
- `src\cli.mjs`: 명령줄 진입점
- `projects\`: 생성된 프로젝트별 하네스

```powershell
npm test
```

## 조사 근거와 설계 선택

조사 자료를 다시 활용하려면 [리서치 레퍼런스](reference/README.md)에서 시작하세요. 출처별 결과물, 개발자들의 고민, 현재 구현의 설계 선택, 미구현 개선 후보를 구분해 정리했습니다.

- [pstack 분석](reference/pstack-analysis.md): Cursor의 `pstack`을 고정 커밋 기준으로 읽고, 검증을 앱마다 만드는 방식·증거 보존·작성자와 판정자의 분리·반복 루프 규율을 이 공장에 어떻게 반영했는지 정리했습니다. 반영한 것은 `checks[].evidence`, `lint`, `verify-project` 스킬의 draft 상태와 단계 구조, `verifier` 에이전트, `verification\feature-map.md`, 결정 로그 안내입니다. Cursor 전용 기능, 다중 벤더 패널, 모델 시트는 가져오지 않았고 정본의 코드와 문장은 복사하지 않았습니다. 정본과 포트는 실행하지 않았고 저자 보고 수치는 재현하지 않았습니다. 증거 신선도 판정은 정본에 없는 이 공장의 설계입니다.

- [GitHub Copilot 사용자 지정 기능](https://docs.github.com/en/copilot/reference/customization-cheat-sheet): 지침·스킬의 경로와 표면별 지원이 다릅니다. Hooks/MCP는 환경 의존성과 권한 때문에 자동 설치하지 않습니다.
- [Agent Skills 명세](https://agentskills.io/specification): 이름과 설명이 있는 `SKILL.md` 및 점진적 문맥 로딩을 채택했습니다. [Anthropic skill-creator](https://github.com/anthropics/skills/tree/main/skills/skill-creator)의 요구사항 수집·평가 흐름과 [frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design)의 제품별 시각 방향도 참고했으며 외부 코드를 복사하지 않았습니다.
- [SWE-agent](https://swe-agent.com/latest/): 도구 사용을 포함하는 실행 기반 흐름을 참고했습니다. 이 공장이 에이전트를 자체 실행하는 것은 아닙니다.
- [Inspect](https://inspect.aisi.org.uk/)와 [Promptfoo assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/): 고정 평가와 명시적 판정이라는 원칙을 참고했습니다. 두 도구와의 내장 통합은 아직 없습니다.
- [ADAS 논문](https://arxiv.org/abs/2408.08435): 후보를 평가해 개선한다는 아이디어를 참고하되, 자동 탐색 대신 수동 후보와 퇴행 비교만 구현했습니다.
- [Playwright 시각 비교](https://playwright.dev/docs/test-snapshots)와 [WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/): 일관된 시각 기준과 접근성 검토를 UI 프로토콜에 반영했습니다.

# A11Y Annotator - 피그마 웹 접근성 자동 Annotation 플러그인

웹 접근성 가이드를 자동으로 작성하는 Figma 플러그인 MVP입니다.

## 🎯 주요 기능

- ✅ Frame 내 Text 레이어 자동 스캔
- ✅ LLM 기반 Heading 레벨 자동 판단 (H1-H6)
- ✅ 이미지에 Alt text 필요 여부 자동 표시
- ✅ 커스텀 레이어로 시각적 Annotation 생성
- ✅ Ollama (로컬 LLM) 연동

## 🛠️ 사전 준비

### 1. Ollama 설치 및 실행

```bash
# Ollama 설치 (https://ollama.ai)
# Windows: 설치 파일 다운로드 후 실행

# 중요: CORS 설정 (Figma 플러그인에서 접근 가능하도록)
# PowerShell에서 환경변수 설정
[System.Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', 'data://*', 'User')

# 컴퓨터 재시작 (또는 Ollama 프로세스 종료 후 재시작)
# Ollama는 Windows 시작 시 자동으로 실행됩니다

# 모델 다운로드 (Microsoft Phi-3, MIT 라이센스, 약 2GB)
ollama pull phi3
```

### 2. Ollama가 정상 작동하는지 확인

```bash
# 다른 터미널에서 테스트
ollama run phi3 "Hello"
```

응답이 오면 준비 완료!



## 📦 플러그인 설치 방법

### Figma Desktop에서 개발 모드로 실행

1. Figma Desktop 실행
2. 메뉴: `Plugins` → `Development` → `Import plugin from manifest...`
3. 이 폴더의 `manifest.json` 파일 선택
4. 플러그인이 개발 모드로 등록됨

## 🚀 사용 방법

### Step 1: Frame 준비
1. Figma에서 웹페이지 디자인 Frame 생성
2. Text 레이어 추가 (다양한 폰트 크기로)
3. 이미지도 몇 개 배치

예시:
```
Frame: Homepage
├─ "웹 접근성 가이드" (48px, Bold)
├─ "소개" (32px, Bold)
├─ "내용입니다..." (16px, Regular)
└─ [이미지]
```

### Step 2: 플러그인 실행
1. Frame 선택
2. 메뉴: `Plugins` → `Development` → `A11Y Annotator`
3. 플러그인 UI 창이 열림

### Step 3: Ollama 연결 확인
- 플러그인 UI에서 **"2. Ollama 연결"** 섹션 확인
- 🟢 **연결됨** 표시되어야 함
- 만약 🔴 **연결 안됨**이면:
  - 터미널에서 `ollama serve` 실행
  - 플러그인에서 **"테스트"** 버튼 클릭

### Step 4: 스캔 및 분석
1. **"Scan Frame"** 버튼 클릭
2. LLM이 각 텍스트를 분석 (5~10초 소요)
3. 결과 표시:
   - 🟢 **Heading** (H1, H2, H3 등)
   - 🟠 **Alt text 필요** (이미지)

### Step 5: Annotation 생성
1. **"Annotation 생성"** 버튼 클릭
2. Frame에 `[A11Y Annotations]` 그룹이 생성됨
3. 각 요소 옆에 색깔별 annotation 표시:
   - 🟢 초록색: Heading
   - 🔴 빨간색: Alt text 필요

## 📁 파일 구조

```
a11y_annotator/
├── manifest.json      # 플러그인 메타데이터
├── code.js            # Main thread (Figma API)
├── ui.html            # UI thread (사용자 인터페이스)
├── README.md          # 이 파일
└── ----a11y------mvp.plan.md  # 개발 계획서
```

## 🎨 Annotation 색상 코드

| 타입 | 색상 | 의미 |
|------|------|------|
| Heading | 🟢 초록색 | H1~H6 제목 요소 |
| Alt text | 🔴 빨간색 | 대체 텍스트 필요 |
| Landmark | 🔵 파란색 | (추후 구현) |

## 🔧 문제 해결

### "Ollama 연결 안됨" 에러

**원인**: CORS 정책으로 인한 차단

```powershell
# 해결 방법 1: CORS 환경변수 설정
[System.Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', 'data://*', 'User')

# Ollama 재시작
Get-Process ollama -ErrorAction SilentlyContinue | Stop-Process -Force
# 컴퓨터 재시작 또는 시작 메뉴에서 Ollama 실행

# 해결 방법 2: 설정 확인
ollama list  # 모델 다운로드 확인
curl http://localhost:11434/api/tags  # API 응답 확인
```

### "Frame을 선택해주세요" 메시지
- Figma에서 Frame 또는 Section을 선택해야 합니다
- Component나 Text만 선택하면 작동하지 않습니다

### Annotation이 생성되지 않음
- Ollama가 실행 중인지 확인
- 텍스트 레이어가 Frame 내부에 있는지 확인
- 콘솔 로그 확인 (Figma: Cmd+Option+I)

## 🚧 현재 제약사항 (MVP)

- ✅ Heading 감지만 지원 (H1~H6)
- ✅ Alt text 필요 여부만 표시 (실제 제안 X)
- ❌ Landmark 자동 감지 (추후 구현)
- ❌ Focus Order (추후 구현)
- ❌ Reading Order (추후 구현)
- ❌ Annotation 수정/삭제 기능

## 📈 다음 단계

1. **UI 개선**
   - React 기반으로 리팩토링
   - 더 세련된 디자인

2. **기능 추가**
   - Landmark 자동 감지 (header, nav, main, footer)
   - Focus Order 자동 정렬
   - Alt text 한/영 제안 (LLM 활용)

3. **성능 최적화**
   - 배치 분석 (여러 텍스트 한 번에)
   - 캐싱

4. **사용성 개선**
   - Annotation 편집 기능
   - JSON 내보내기 (개발자 전달용)
   - WCAG 2.2 체크리스트

## 💡 참고 자료

- [Figma Plugin API 문서](https://www.figma.com/plugin-docs/)
- [Ollama 공식 문서](https://ollama.ai)
- [WCAG 2.2 가이드라인](https://www.w3.org/TR/WCAG22/)
- [eBay Include 플러그인](https://github.com/eBay/figma-include-accessibility-annotations)

## 📝 라이센스

MIT License

---

## 🐛 버그 리포트 및 기여

이슈나 개선 아이디어가 있다면 언제든 공유해주세요!



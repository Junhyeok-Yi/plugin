# 테스트 가이드

## 🧪 MVP 검증 체크리스트

이 문서는 A11Y Annotator 플러그인의 각 기능이 정상 작동하는지 확인하는 테스트 시나리오입니다.

## 사전 준비

### 1. Ollama 설치 및 실행

```powershell
# 중요: CORS 설정 (Figma 플러그인 접근 허용)
[System.Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', 'data://*', 'User')

# 컴퓨터 재시작 권장 (또는 Ollama 프로세스 종료 후 재시작)

# 모델 다운로드
ollama pull phi3

# 테스트
ollama list
```

예상 출력:
```
NAME            ID              SIZE    MODIFIED
phi3:latest     abc123          2.0 GB  1 day ago
```

### 2. Figma에 플러그인 등록

1. Figma Desktop 실행
2. 메뉴: **Plugins** → **Development** → **Import plugin from manifest...**
3. 이 프로젝트의 `manifest.json` 선택
4. 성공 메시지 확인: "A11Y Annotator imported"

---

## 테스트 시나리오

### Test 1: 플러그인 실행 ✅

**목표**: 플러그인이 Figma에서 정상 실행되는지 확인

**절차**:
1. Figma에서 아무 Frame이나 생성
2. 메뉴: **Plugins** → **Development** → **A11Y Annotator**
3. 플러그인 UI 창 열림 확인

**예상 결과**:
- 400x600 크기의 플러그인 창이 열림
- 헤더에 "🎯 A11Y Annotator" 표시
- 3개 섹션 표시: "1. Frame 선택", "2. Ollama 연결", "3. 스캔 및 분석"

**성공 기준**: ✅ UI 창이 열리고 모든 섹션이 보임

---

### Test 2: Frame 선택 감지 ✅

**목표**: Frame을 선택하면 플러그인이 감지하는지 확인

**절차**:
1. Figma에 Frame 생성 (이름: "Test Frame")
2. Frame 선택
3. 플러그인 UI 확인

**예상 결과**:
- "1. Frame 선택" 섹션에 선택된 Frame 정보 표시
  ```
  Test Frame
  FRAME
  ```
- "Scan Frame" 버튼 활성화됨

**성공 기준**: ✅ Frame 이름과 타입이 표시되고 버튼 활성화

---

### Test 3: Ollama 연결 확인 ✅

**목표**: 플러그인이 localhost:11434 (Ollama)와 통신하는지 확인

**절차**:
1. 터미널에서 `ollama serve` 실행 중인지 확인
2. 플러그인의 "2. Ollama 연결" 섹션 확인
3. "테스트" 버튼 클릭

**예상 결과**:
- 🟢 초록색 인디케이터
- "연결됨 (모델: 1개)" 메시지

**실패 시**:
- 🔴 빨간색 인디케이터
- "연결 안됨" 메시지
- 에러 메시지: "Ollama가 실행되지 않았습니다..."

**성공 기준**: ✅ 연결됨 상태 표시

---

### Test 4: Text 레이어 스캔 ✅

**목표**: Frame 내 Text 레이어를 찾는지 확인

**테스트 Frame 구성**:
```
Frame: Homepage
├─ Text: "웹 접근성 가이드" (48px, Bold)
├─ Text: "소개" (32px, Bold)
├─ Text: "자세한 내용입니다" (16px, Regular)
└─ Text: "Copyright 2024" (12px)
```

**절차**:
1. 위와 같이 Frame과 Text 레이어 4개 생성
2. Frame 선택
3. "Scan Frame" 버튼 클릭

**예상 결과**:
- "분석 중..." 로딩 표시 (5~10초)
- 결과 표시:
  ```
  4개의 항목 발견
  [3개 Heading] [0개 Alt text]
  
  🟢 H1: 웹 접근성 가이드
  🟢 H2: 소개
  🟢 H3: 자세한 내용입니다
  ```
- "Annotation 생성" 버튼 활성화

**성공 기준**: ✅ 텍스트가 스캔되고 Heading 레벨 판단됨

---

### Test 5: LLM 분석 정확도 검증 ✅

**목표**: LLM이 Heading을 정확히 판단하는지 확인

**개선사항**:
- 사전 필터링: 1-2단어 짧은 텍스트 제외
- 폼/네비게이션 키워드 필터링
- 더 구체적인 LLM 프롬프트 (예시 포함)
- 보수적인 Fallback 로직 (48px+ = H1, 36px+ = H2)

**테스트 케이스**:

| 텍스트 | 폰트 크기 | 예상 결과 | 이유 |
|--------|-----------|-----------|------|
| "Welcome to Our Platform" | 52px Bold | H1 | 메인 타이틀 (3단어, 큰 사이즈) |
| "Our Services" | 36px Bold | H2 | 섹션 헤딩 (2단어, 중간 사이즈) |
| "Solutions" | 16px Regular | text | 네비게이션 링크 (1단어, 작음) |
| "Email address" | 14px | text | 폼 라벨 (필터링 키워드) |
| "Copyright 2024" | 12px | text | 작은 텍스트 |
| "Sign in" | 16px | text | 폼 관련 키워드 |

**절차**:
1. 위 텍스트로 Frame 구성
2. 스캔 실행
3. 콘솔에서 `[Filter]`, `[Analysis]` 로그 확인
4. 각 텍스트의 판단 결과 기록

**성공 기준**: 
- ✅ 메인 타이틀만 H1/H2로 판단
- ✅ 네비게이션/폼 요소는 text로 필터링
- ✅ 정확도 90% 이상 (개선 후 목표)

---

### Test 6: 이미지 Alt text 감지 ✅

**목표**: 이미지를 찾아서 Alt text 필요 표시하는지 확인

**테스트 Frame 구성**:
```
Frame: Homepage
├─ Rectangle (이미지 fill)
└─ Text: "제목"
```

**절차**:
1. Frame 안에 Rectangle 생성
2. Rectangle에 이미지 fill 적용 (아무 이미지나)
3. Text 레이어 1개 추가
4. 스캔 실행

**예상 결과**:
```
2개의 항목 발견
[1개 Heading] [1개 Alt text]

🟢 H1: 제목
🔴 Alt text 필요: Rectangle
```

**성공 기준**: ✅ 이미지가 감지되고 Alt text 필요 표시됨

---

### Test 7: Annotation 레이어 생성 ✅

**목표**: 커스텀 Annotation 레이어가 생성되는지 확인

**절차**:
1. Test 4의 Frame 사용
2. 스캔 완료 후 "Annotation 생성" 버튼 클릭

**예상 결과**:
1. 알림: "✅ 3개의 annotation이 생성되었습니다!"
2. Frame 레이어 구조:
   ```
   Frame: Homepage
   ├─ [A11Y Annotations] (그룹, 잠김)
   │   ├─ [A11Y] H1: 웹 접근성 가이드
   │   ├─ [A11Y] H2: 소개
   │   └─ [A11Y] H3: 자세한...
   ├─ Text: "웹 접근성 가이드"
   ├─ Text: "소개"
   └─ ...
   ```

3. 시각적 확인:
   - 각 Text 오른쪽에 annotation 표시
   - 초록색 테두리 박스
   - 화살표 라인
   - 텍스트: "[A11Y] H1: ..."

**성공 기준**: ✅ Annotation 레이어가 생성되고 시각적으로 표시됨

---

### Test 8: 에러 처리 ✅

**목표**: 예외 상황에서 적절한 에러 메시지 표시

#### 8-1. Frame 미선택
**절차**:
1. Frame 아닌 요소(Text, Component 등) 선택
2. 플러그인 실행

**예상 결과**:
- "Frame을 선택해주세요" 메시지
- "Scan Frame" 버튼 비활성화

#### 8-2. Ollama 미실행
**절차**:
1. Ollama 서버 종료 (`Ctrl+C`)
2. "Scan Frame" 버튼 클릭

**예상 결과**:
- 알림: "Ollama가 연결되지 않았습니다. 먼저 Ollama를 실행해주세요."

#### 8-3. 빈 Frame
**절차**:
1. 텍스트가 없는 빈 Frame 생성
2. 스캔 실행

**예상 결과**:
- "0개의 항목 발견" 메시지

**성공 기준**: ✅ 모든 예외 상황에서 적절한 메시지 표시

---

## 최종 검증 체크리스트

MVP가 성공적으로 작동하려면 다음을 모두 확인해야 합니다:

- [ ] **Test 1**: 플러그인 실행 ✅
- [ ] **Test 2**: Frame 선택 감지 ✅
- [ ] **Test 3**: Ollama 연결 ✅
- [ ] **Test 4**: Text 레이어 스캔 ✅
- [ ] **Test 5**: LLM 분석 (70% 이상 정확도) ⚠️
- [ ] **Test 6**: 이미지 Alt text 감지 ✅
- [ ] **Test 7**: Annotation 생성 ✅
- [ ] **Test 8**: 에러 처리 ✅

---

## 성능 측정

### 스캔 속도 측정

**테스트 케이스**:
- Text 레이어 5개
- 이미지 2개
- 총 7개 요소

**측정 항목**:
1. 스캔 시작 → LLM 응답 완료: **?초**
2. Annotation 생성 시간: **?초**
3. 총 소요 시간: **?초**

**목표**: 
- ✅ 10개 요소 기준 30초 이내

---

## 알려진 이슈

### 1. CORS 에러로 Ollama 연결 실패
- **증상**: "Access to fetch... has been blocked by CORS policy"
- **원인**: Figma 플러그인이 `data:` origin에서 실행되는데 Ollama 기본 설정에 포함되지 않음
- **해결**: 
  ```powershell
  [System.Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', 'data://*', 'User')
  # 컴퓨터 재시작 또는 Ollama 프로세스 재시작
  ```
- **주의**: `* data://*`처럼 와일드카드를 여러 개 사용하면 `panic: only one * is allowed` 에러 발생

### 2. LLM 응답 느림
- **원인**: Phi-3 모델이 CPU에서 실행되면 느림 (하지만 llama3.2보다 빠름)
- **해결**: GPU가 있는 환경에서 실행 권장
- **대안**: 이미 경량 모델(Phi-3) 사용 중, MIT 라이센스로 회사에서 안전하게 사용 가능
- **현재 성능**: 텍스트 하나당 3-5초 (CPU), 1-2초 (GPU)

### 3. 한글 폰트 로드 오류
- **원인**: "Inter" 폰트는 한글 미지원
- **해결**: code.js에서 다른 폰트로 변경 가능
- **대안**: 시스템 기본 폰트 사용

### 4. Annotation 위치 겹침
- **원인**: 여러 요소가 가까이 있으면 annotation 겹침
- **해결**: 추후 자동 위치 조정 로직 추가 예정

---

## 다음 단계 테스트

MVP 검증 완료 후:

1. **실제 프로젝트 테스트**
   - 회사 디자인 파일에 적용
   - 팀원 피드백 수집

2. **성능 최적화 측정**
   - 100개 이상 요소가 있는 Frame
   - 메모리 사용량 확인

3. **사용성 테스트**
   - UX 디자이너에게 시연
   - 개선 아이디어 수집



# Ollama 연동 가이드 (ai-village-fl)

## 구성 개요

| 역할 | 서버 | 주소 |
|------|------|------|
| FreeLang 앱 실행 | 73 (kim-pro-73) | localhost:39100 |
| Ollama LLM 서버 | 253 (192.168.45.253) | 192.168.45.253:11434 |

73에서 253의 Ollama API를 직접 호출하는 구조.

---

## PM2 실행 방법

**반드시 ecosystem.config.js 사용** — 환경변수 영구화 때문.

```bash
cd /home/kim/바탕화면/kim/ai-village-fl
pm2 start ecosystem.config.js
```

ecosystem.config.js 내용:
```javascript
module.exports = {
  apps: [{
    name: 'ai-village-fl',
    script: '/home/kim/바탕화면/kim/freelang-v11/bootstrap.js',
    args: 'run app/server.fl',
    cwd: '/home/kim/바탕화면/kim/ai-village-fl',
    env: {
      FL_HTTP_ALLOW: '192.168.45.253'
    }
  }]
}
```

### 왜 FL_HTTP_ALLOW가 필요한가

FreeLang v11은 기본적으로 사설 IP(192.168.x.x, 10.x.x.x 등)로의 HTTP 요청을 **SSRF 보안** 차원에서 차단한다.
253은 사설망 주소이므로 허용 목록에 명시해야 한다.

```
{"error":"SSRF blocked: 192.168.45.253 (private range; set FL_HTTP_ALLOW to permit)"}
```

이 에러가 뜨면 → ecosystem.config.js로 재시작 또는:
```bash
pm2 delete ai-village-fl
FL_HTTP_ALLOW=192.168.45.253 pm2 start /home/kim/바탕화면/kim/freelang-v11/bootstrap.js \
  --name ai-village-fl \
  --cwd /home/kim/바탕화면/kim/ai-village-fl \
  -- run app/server.fl
```

**주의**: `pm2 restart ai-village-fl --env FL_HTTP_ALLOW=값` 형식은 ecosystem 파일 없이는 동작하지 않는다.

---

## 253 Ollama 서버 관리

### PM2로 관리 중 (253 서버에서)
```bash
# 상태 확인
pm2 list | grep ollama

# 재시작
pm2 restart ollama-server

# 로그
pm2 logs ollama-server
```

### Ollama가 꺼져 있을 때 (253 서버에서 직접)
```bash
OLLAMA_HOST=0.0.0.0:11434 ollama serve
# 또는 PM2로:
OLLAMA_HOST=0.0.0.0:11434 pm2 start ollama --name ollama-server -- serve
```

**중요**: `OLLAMA_HOST=0.0.0.0`으로 바인딩해야 외부(73)에서 접근 가능.
기본값은 127.0.0.1:11434라 73에서 접근 불가.

### 73에서 253 Ollama 연결 확인
```bash
curl -s http://192.168.45.253:11434/api/tags | python3 -m json.tool
```

설치된 모델 목록이 뜨면 정상. 연결 실패 시 253에서 ollama 프로세스 확인.

---

## FreeLang에서 Ollama 호출 패턴

```lisp
(define OLLAMA "http://192.168.45.253:11434")

(defn ollama-ask [prompt]
  (let [res (http_post_json (str OLLAMA "/api/generate")
               {"model" "llama3.2:1b" "prompt" prompt "stream" false})]
    (get (get res "data") "response")))
```

### 핵심 포인트

1. `http_post_json` 사용 — `http_request` + 수동 `json_parse` 하면 에러 남
2. 반환값 구조: `{"status" 200 "data" {"response" "..." "done" true ...} "error" nil}`
3. 응답 텍스트는 `(get (get res "data") "response")` 로 추출
4. `"stream" false` 필수 — true면 청크 스트림으로 오고 파싱 불가

### 모델 선택

| 모델 | 속도 | 품질 | 용도 |
|------|------|------|------|
| llama3.2:1b | 빠름 (~5초) | 보통 (한국어 혼용) | 인터뷰, 간단한 반응 |
| llama3.2:3b | 보통 (~15초) | 좋음 | 품질이 중요할 때 |

llama3.2:1b는 한국어/영어/한자가 섞이는 경향 있음 — 허용 범위 내.

---

## 현재 구현된 인터뷰 엔드포인트

```
GET /clone/:id/interview?q=질문내용
```

**예시**:
```bash
curl "http://localhost:39100/clone/10/interview?q=hello"
# → {"clone":"클론_베타2","persona":"COMMUNICATOR","question":"hello","answer":"..."}
```

**주의**: 한국어 질문은 URL 인코딩 필요
```bash
# ❌ 동작 안 함 (부분 인코딩)
curl "http://localhost:39100/clone/10/interview?q=친한 친구가 누구야"

# ✅ 정상
curl -G "http://localhost:39100/clone/10/interview" --data-urlencode "q=친한 친구가 누구야"
# 또는 파이썬으로 인코딩
python3 -c "import urllib.parse; print(urllib.parse.quote('친한 친구가 누구야'))"
```

### 프롬프트에 포함되는 클론 컨텍스트

- 이름, 성격(COMMUNICATOR 등)
- 정체성: 목적, 가치관, 두려움 (identity 테이블)
- 현재 욕구: 외로움%, 야망%, 호기심%
- 피로도%
- 가장 친한 상대 (메모리 호감도 상위 1명)
- 최근 기억 1건

인터뷰 질답은 `clone_memories` 테이블에 weight=2로 자동 저장됨.

---

## 트러블슈팅

| 증상 | 원인 | 해결 |
|------|------|------|
| `SSRF blocked` 에러 | FL_HTTP_ALLOW 미설정 | ecosystem.config.js로 재시작 |
| 인터뷰 요청 무응답 (타임아웃) | Ollama 느림 or 죽음 | 253에서 `pm2 list` 확인 |
| `answer: null` | http_post_json 응답 구조 오해 | `(get (get res "data") "response")` |
| 한국어 질문 400 에러 | URL 미인코딩 | `--data-urlencode` 또는 `%` 인코딩 |
| Ollama 연결 거부 | 127.0.0.1 바인딩 중 | `OLLAMA_HOST=0.0.0.0` 로 재시작 |

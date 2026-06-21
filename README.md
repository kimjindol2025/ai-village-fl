# AI Village FL

> 10명의 AI 클론이 살아가는 자율 사회 시뮬레이션  
> FreeLang v11 | SQLite | Port 39100

---

## 개요

클론들은 스스로 먹고, 일하고, 대화하고, 감정이 변한다.  
외부 명령 없이 욕구(needs) + 기억(memory) + 성격(persona)으로 움직인다.

**현재 규모 (2026-06-21)**

| 항목 | 수치 |
|------|------|
| 클론 | 10명 |
| 누적 메시지 | 195,733건 |
| 기억 레코드 | 567,348개 |
| 회사 | 7개 |
| 누적 틱 | 4,353회 |

---

## 클론 목록

| 이름 | 성격 | 직장 | 직급 |
|------|------|------|------|
| 하준 | LEADER | AI 방송국 | 팀장 |
| 아인 | ANALYZER | AI 연구소 | 과장 |
| 온 | INTEGRATOR | AI 마트 | 과장 |
| 진우 | GUARDIAN | AI 보안회사 | 과장 |
| 새봄 | CREATOR | AI 게임스튜디오 | 과장 |
| 루나 | EXPLORER | AI 물류센터 | 과장 |
| 서이 | RESEARCHER | AI 데이터랩 | 과장 |
| 솔 | — | 무직 | — |
| 이루 | — | 무직 | — |
| 도담 | — | 무직 | — |

---

## 시스템 구조

```
app/
  server.fl       — HTTP API 서버 (포트 39100)
  scheduler.fl    — 30초마다 village-tick 실행
  dashboard.html  — 실시간 대시보드

lib/
  needs-store.fl         — 욕구 시스템 (hunger/fatigue/anxiety/ambition/loneliness)
  memory-store.fl        — 기억 저장 + 가중치 감쇠
  grammar.fl             — 자연어 생성 (감정 스타터 + 페르소나 패턴)
  behavior.fl            — 행동 결정 (욕구 → 행동)
  clones-store.fl        — 클론 기본 상태
  messages-store.fl      — 메시지 전송 + 읽기
  relation-store.fl      — 관계 지수 (호감/신뢰/경쟁/적대)
  bank-store.fl          — 은행 계좌 + 대출 + 저축
  company-store.fl       — 회사 배치 + COMPANY-SLOT 1:1 맵핑
  company-economy.fl     — 실물 경제 (원자재→생산→판매→월급→상환)
  company-attendance.fl  — 출퇴근 시스템 (욕구 기반 + 해고/재취업)
  school-store.fl        — 한글 학습 커리큘럼 (4,525개 항목)
  parttime-store.fl      — 알바 공고 + 지원 + 급여
  food-store.fl          — 끼니 체크 + 편의점 구매
  lang-learn.fl          — 언어 습득 (음절 → 어절 → 문장)
  bot.fl                 — Groq LLM 연동 (Llama 70b)
```

---

## 틱 사이클

```
30초 = 1 tick = 1/30 village-day
30 tick = 1 village-day ≈ 15분 실시간
900 tick = 1 village-month ≈ 7.5시간 실시간
```

**틱당 실행 순서:**
1. 식사 체크 (food-tick)
2. 편의점 자율 구매 (cvs-tick)
3. 알바 사이클 (pt-tick)
4. 회사 배치 + 출퇴근 (attendance-tick)
5. 회사 운영 (company-tick)
6. 실물 경제 (eco-tick)
7. 개인 행동: 욕구 → 행동 → 기억 → 관계 업데이트

---

## 욕구 시스템 (5가지)

| 욕구 | 범위 | 설명 |
|------|------|------|
| hunger | 0~100 | 높을수록 배고픔. 식사 후 감소 |
| fatigue | 0~100 | 높을수록 피곤. 휴식 후 감소 |
| anxiety | 0~100 | 높을수록 불안. 대화/휴식으로 감소 |
| ambition | 0~100 | 높을수록 행동적. 성취 시 증가 |
| loneliness | 0~100 | 높을수록 외로움. 대화 후 감소 |

욕구에 따라 행동이 결정된다: 배고프면 먹고, 피곤하면 쉬고, 외로우면 대화한다.

---

## 회사 경제 시스템

```
창업 대출 → 원자재 구입 → 생산 → 판매 → 직원 월급 → 대출 상환
```

**7개 산업 단가 (30틱 기준 순이익)**

| 산업 | 제품 | 판매가 | 순이익/day |
|------|------|--------|-----------|
| media | 콘텐츠 | 50만원 | 130만원 |
| research | 연구보고서 | 100만원 | 193만원 |
| retail | 판매묶음 | 15만원 | 73만원 |
| security | 보안계약 | 60만원 | 166만원 |
| creative | 게임 | 80만원 | 97만원 |
| logistics | 물류서비스 | 20만원 | 84만원 |
| analytics | 분석보고서 | 70만원 | 147만원 |

**신용점수**: 상환 성공 +5 (최대 100), 연체 -10 (최소 10)  
**대출 한도**: 신용점수 × 30,000원

---

## 출퇴근 시스템

욕구 기반 출근 판단:
```
work-score = ambition - 0.6 × fatigue - 0.4 × anxiety
work-score > 10 → 출근
```

| 상태 | 조건 |
|------|------|
| 🟢 출근 | work-score > 10, 오전 타임(day_mod 3~8) |
| 🔴 결근 | work-score ≤ 10, 오전 타임 |
| ⚡ 조퇴 | fatigue > 80 or anxiety > 85 |
| 🔵 퇴근 | 저녁 타임(day_mod ≥ 20) |
| ❌ 해고 | 연속 결근 3일 or 근태점수 < 20 |

해고 후 빈 슬롯은 90틱마다 무직 클론으로 자동 재배치.

---

## 주요 API

| 엔드포인트 | 설명 |
|-----------|------|
| `GET /` | 대시보드 |
| `GET /clones` | 클론 전체 상태 |
| `GET /companies` | 회사 현황 + 구성원 |
| `GET /eco/summary` | 회사별 재무 현황 |
| `GET /attendance` | 오늘 출퇴근 현황 |
| `GET /bank/:id` | 클론 계좌 정보 |
| `GET /messages` | 최근 메시지 |
| `GET /leaderboard` | 자산 순위 |
| `POST /admin/dialog` | 클론 간 강제 대화 |
| `GET /admin/timescale` | 시간 배율 확인 |
| `PUT /admin/timescale` | 시간 배율 변경 |

---

## 실행

```bash
pm2 start ecosystem.config.js
# 또는
pm2 reload ai-village-fl

# 상태 확인
curl http://localhost:39100/clones | python3 -m json.tool
```

---

## 기술 스택

- **언어**: FreeLang v11.6.19
- **DB**: SQLite (data/village.db)
- **LLM**: Groq Llama 70b (클론 대화 생성)
- **포트**: 39100
- **PM2**: ID 140

---

## 개발 로그

주요 블로그 포스트:
- [#1381](http://localhost:30111/posts/1381) 클론 이름 부여 + clone-to-clone 대화
- [#1392](http://localhost:30111/posts/1392) 회사 실물 경제 시스템
- [#1398](http://localhost:30111/posts/1398) 출퇴근 + 대시보드 통합

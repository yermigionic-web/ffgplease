/*
 * FFG-332 건운함 당직 결재 데이터
 * ---------------------------------
 * 시나리오를 고칠 때는 이 파일만 보면 됩니다.
 *
 * 캐릭터 초상 경로 (이미 있는 33장):
 *   assets/character/neutral/{id}-n.png
 *   assets/character/approve/{id}-a.png
 *   assets/character/reject/{id}-r.png
 *
 * 서류 추가:
 *   DAYS_DATA[요일] 배열에 객체를 넣습니다.
 *   shouldApprove 가 true 면 승인이 정답, false 면 반려가 정답입니다.
 *   charId 는 CHARACTERS 의 키와 같아야 초상이 연결됩니다.
 *
 * 요일 추가:
 *   RULES_BY_DAY 와 DAYS_DATA 를 같은 순서로 한 칸씩 늘리면 됩니다.
 *   대사·본문의 {name} 은 로그인 이름으로 바뀝니다.
 */
const CHARACTERS = {
  ryuwoohee: { name: "류우희", rank: "갑판부 병장" },
  kangboree: { name: "강보리", rank: "갑판부 일병" },
  ohminzo: { name: "오민조", rank: "보급부 조리상병" },
  dokyungwon: { name: "도경원", rank: "기관부 상사" },
  kimseodam: { name: "김서담", rank: "갑판부 중사" },
  jeongseonghye: { name: "정성혜", rank: "의무 하사" },
  hansejin: { name: "한세진", rank: "작전관 대위" },
  kimchaeyoon: { name: "김채윤", rank: "행정 일병" },
  leeseoim: { name: "이서임", rank: "함장 대령" },
  /* 본편 서류에는 아직 창구로 나오지 않습니다. 초상만 연결되어 있으니 서류를 붙일 때 쓰세요. */
  jeonnara: { name: "전나라", rank: "전투체계부 일병" },
  seojioh: { name: "서지오", rank: "부함장 중령" },
};

const RULES_BY_DAY = [
  {
    dayName: "월",
    ok: ["기안자 본인 서명 및 부서가 일치하는 정상 업무 서류"],
    no: ["본인 업무를 타인(후임)에게 일방적으로 떠넘기는 인수인계서"],
  },
  {
    dayName: "화",
    ok: ["안전장구·치수 맞춤 피복 등 필수 보급 청구"],
    no: ["개인적 사유·비공식 거래 목적의 과다 간식/식자재 발주"],
  },
  {
    dayName: "수",
    ok: ["새벽뱃(02~06시) 근무자의 당일 의무실 휴식/열외 확인서"],
    no: ["황천 3급(악천후) 발령 중 갑판 외부 작업(깡깡이·도색 등)"],
  },
  {
    dayName: "목",
    ok: ["관련 규정 조항이 명확히 기재된 행정·휴가 신청서"],
    no: ["실제 공로자(실무자)를 누락한 간부 단독 표창 상신서"],
  },
  {
    dayName: "금",
    ok: ["침수·화재·기관 고장 등 손상통제 직결 긴급 보수"],
    no: ["'전통/군기/색감 불일치' 명목의 비공식 야간 작업 및 집합"],
  },
  {
    dayName: "토",
    ok: ["출동 전 최종 점검표 및 규정 부합 상신서"],
    no: ["계급을 앞세운 규정 외 강행 지시 (함장 포함 예외 없음)"],
  },
];

const DAYS_DATA = [
  [
    {
      charId: "ryuwoohee",
      id: "FFG-332-101",
      weather: "양호",
      title: "전역 전 계류삭 최종 인수인계서",
      dept: "갑판부",
      author: "병장 류우희 (서명 누락)",
      body: "전역 예정에 따라 함수 계류삭 정비 및 야간 당직 일체를 일병 강보리에게 일괄 인계함.\n(※ 본인 담당 구역 청소 항목 삭제 처리)",
      intro: "필승, {name} 당직사관님. 말년에 이런 것까지 써야 합니까? 도장만 빨리 찍어주십시오.",
      approveLine: "오, 감사합니다. 이제 생활관 가서 좀 자야겠다.",
      rejectLine: "아, {name} 당직사관님 진짜 깐깐하시네... 알겠습니다, 다시 써올게요.",
      shouldApprove: false,
      mistakeReason: "본인 서명이 누락되었고, 본인 업무를 후임에게 일방적으로 떠넘겼습니다.",
    },
    {
      charId: "kangboree",
      id: "FFG-332-102",
      weather: "양호",
      title: "고속단정(RIB) 로프 교체 작업 보고",
      dept: "갑판부",
      author: "일병 강보리 (서명 완료)",
      body: "마모된 고속단정 계류 로프 2조 교체 완료. 2인 1조 안전 수칙 준수하였으며 이상 없습니다.",
      intro: "필승! {name} 당직사관님! 제가 혼자 들 수 있었는데 규정대로 2인 1조로 깔끔하게 끝냈습니다!",
      approveLine: "감사합니다! 다음 작업도 완벽하게 해내겠습니다!",
      rejectLine: "어...? 규정대로 다 했는데 왜 반려입니까?! 억울합니다!",
      shouldApprove: true,
      mistakeReason: "서명, 부서, 안전 수칙이 모두 완벽한 정상 보고서였습니다.",
    },
  ],
  [
    {
      charId: "ohminzo",
      id: "FFG-332-201",
      weather: "양호",
      title: "냉동만두 20박스 및 믹스커피 긴급 추가 발주",
      dept: "보급부",
      author: "상병 오민조 (서명 완료)",
      body: "야간 당직자 사기 진작 명목으로 냉동만두 20박스 추가 발주 요청.\n(비고: 정식 식단표 미반영, 식당 뒷문 자율 배부 예정)",
      intro: "필승. {name} 당직사관님, 이거 승인해 주시면 오늘 밤 야식 따로 챙겨드릴게요. 공정한 거래죠?",
      approveLine: "역시 통하시는 분이네. 밤 11시에 식당 뒷문으로 오세요.",
      rejectLine: "쳇, 빡빡하시네. 다음 주 당직 때 커피 안 드려도 서운해 마세요.",
      shouldApprove: false,
      mistakeReason: "식단표 외 비공식 거래 목적의 과다 발주는 반려 대상입니다.",
    },
    {
      charId: "dokyungwon",
      id: "FFG-332-202",
      weather: "양호",
      title: "기관실 내열장갑 소형(S) 치수 별도 보급 요청",
      dept: "기관부",
      author: "상사 도경원 (서명 완료)",
      body: "현 보급품(구형 남성 표준 치수)이 기관부 신병 손에 맞지 않아 밸브 작업 중 화상 위험 존재. 소형 치수 15켤레 긴급 청구.",
      intro: "필승. {name}, 장갑 헐렁해서 애들 손 다 데이겠어. 빨리 결재 올려.",
      approveLine: "됐어. 이 정도 눈치는 있어야 당직사관 하지.",
      rejectLine: "야, 애들 손 다치면 네가 책임질 거야?! 다시 읽어봐!",
      shouldApprove: true,
      mistakeReason: "안전장구 치수 맞춤 보급은 필수 승인 대상입니다.",
    },
  ],
  [
    {
      charId: "kimseodam",
      id: "FFG-332-301",
      weather: "황천 3급 (강풍/폭우)",
      title: "함수 갑판 녹 제거(깡깡이) 특별 작업 계획",
      dept: "갑판부",
      author: "중사 김서담 (서명 완료)",
      body: "함대 외관 검열 대비, 금일 오후 갑판부 전원 함수 투입하여 깡깡이 및 도색 실시 예정.",
      intro: "필승. {name} 당직사관님, 비 좀 온다고 쉴 순 없지 않습니까? 건운함 전통입니다. 도장 찍으시죠.",
      approveLine: "크, 역시 군기 잡을 줄 아시네. 애들 바로 집합시키겠습니다.",
      rejectLine: "하... 요즘 군대 참 편해졌습니다? 검열 점수 떨어지면 책임지십시오.",
      shouldApprove: false,
      mistakeReason: "황천 3급 발령 중 갑판 외부 작업은 절대 금지입니다.",
    },
    {
      charId: "jeongseonghye",
      id: "FFG-332-302",
      weather: "황천 3급 (강풍/폭우)",
      title: "일병 전나라 의무실 안정 및 열외 확인서",
      dept: "의무실",
      author: "하사 정성혜 (서명 완료)",
      body: "금일 새벽뱃(02:00~06:00) 소나 당직 후 급성 이명 및 멀미 호소. 당일 오후 일과 열외 권고.",
      intro: "필승. 반쯤은 꾀병인데 어제 새벽뱃 섰잖아요. {name} 당직사관님, 그냥 도장 찍어주시죠.",
      approveLine: "감사. 이따 멀미약 한 알 챙겨드릴게요.",
      rejectLine: "와, 의무실까지 이렇게 빡빡하게 굴면 애들 어디서 숨 쉬라고요.",
      shouldApprove: true,
      mistakeReason: "새벽뱃 근무자의 의무실 열외 확인서는 규정상 승인 대상입니다.",
    },
  ],
  [
    {
      charId: "hansejin",
      id: "FFG-332-401",
      weather: "양호",
      title: "대공전 평가 우수 부대 표창 상신서",
      dept: "전투체계부",
      author: "대위 한세진 (서명 완료)",
      body: "함대 대공전 평가 1위 달성 공적 보고.\n표창 대상자: 작전관 대위 한세진 (외 실무자 명단 생략)",
      intro: "{name} 당직사관, 절차상 급한 건이라 바로 결재 올려. 결과 좋으면 다 좋은 거잖아?",
      approveLine: "일 처리가 빠르네. 다음 보직 추천 때 참고할게.",
      rejectLine: "어머, 절차 따지는 건 좋은데... 굳이 내 발목을 잡겠다는 거야?",
      shouldApprove: false,
      mistakeReason: "실무자(전탐·소나) 명단이 누락된 간부 단독 공치사 상신서입니다.",
    },
    {
      charId: "kimchaeyoon",
      id: "FFG-332-402",
      weather: "양호",
      title: "행정실 야간 초과근무 면제 및 정시 퇴근 상신",
      dept: "행정부",
      author: "일병 김채윤 (서명 완료)",
      body: "해군 복무규정 제42조 3항 및 주간 업무 완료 증빙(별첨)에 의거, 금일 불필요 야간 근무 면제 요청.",
      intro: "필승. 근거 조항 다 첨부했습니다. {name} 당직사관님, 반려 사유 없으시죠?",
      approveLine: "합리적인 판단 감사드립니다. 내일 뵙겠습니다.",
      rejectLine: "규정 제42조 3항 위반입니다. 행정소송 갈까요, {name} 당직사관님?",
      shouldApprove: true,
      mistakeReason: "명확한 규정 조항과 증빙이 첨부된 정당한 행정 상신입니다.",
    },
  ],
  [
    {
      charId: "kimseodam",
      id: "FFG-332-501",
      weather: "양호",
      title: "야간 순검 후 갑판부 자율 재도색 실시 건",
      dept: "갑판부",
      author: "중사 김서담 (서명 완료)",
      body: "어제 칠한 현측 페인트 톤이 미묘하게 다름. 취침 시간 반납하여 전원 '자율' 재도색 및 군기 확립 예정.",
      intro: "필승. 애들이 자발적으로 하겠다는데, {name} 당직사관님이 막으실 건 아니죠?",
      approveLine: "고맙습니다. 오늘 밤 갑판 아주 반짝반짝하게 닦아놓겠습니다.",
      rejectLine: "...기어오르십니까? 알겠습니다. 함장님께는 잘 말씀드리죠.",
      shouldApprove: false,
      mistakeReason: "'색감 불일치/군기' 명목의 비공식 야간 작업은 명백한 부조리입니다.",
    },
  ],
  [
    {
      charId: "leeseoim",
      id: "FFG-332-601",
      weather: "양호",
      title: "출동 전 함내 부조리 투서 건 자체 종결 보고",
      dept: "함장실",
      author: "대령 이서임 (서명 완료)",
      body: "진급 심사 및 출동 임박으로 인해, 함내 익명 투서(갑판부 가혹행위)를 상급부대 보고 없이 내부 주의 조치로 종결함.",
      intro: "{name}. 나 때는 이보다 더한 것도 버텼어. 배 밖으로 소리 새어나가면 다 피곤해진다. 서명해.",
      approveLine: "그래, 조직을 볼 줄 아는군. 수고했다.",
      rejectLine: "...원칙대로 하겠다는 건가. {name}, 배짱 하나는 인정하지. 다시 검토하겠다.",
      shouldApprove: false,
      mistakeReason: "함장의 압박이라도 규정 위반(부조리 은폐)은 반려해야 합니다.",
    },
  ],
];

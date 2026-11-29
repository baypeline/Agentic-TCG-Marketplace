---
name: Agentic TCG
description: 순백과 코랄, 실제 카드 아트워크로 구성한 컬렉터의 작업 공간
colors:
  canvas: "#FFFFFF"
  ink: "#24212D"
  muted: "#6B6574"
  primary: "#B6404B"
  primary-hover: "#9F3440"
  link: "#8B303E"
  coral: "#C94F57"
  soft: "#FFF3F3"
  line: "#E5E2E8"
  input: "#897F97"
  success: "#176B4A"
  success-bg: "#E6F4EB"
  warning: "#875100"
  warning-bg: "#FFF4CD"
  error: "#9F244A"
  error-bg: "#FFF0F3"
  demo: "#545068"
  demo-bg: "#ECEAF2"
typography:
  display:
    fontFamily: "Pretendard Variable, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "clamp(34px, 3.8vw, 54px)"
    fontWeight: 600
    lineHeight: 1.22
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Pretendard Variable, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "clamp(28px, 3vw, 40px)"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.03em"
  title:
    fontSize: "21px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Pretendard Variable, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "16px"
    lineHeight: 1.6
  label:
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.6
rounded:
  badge: "4px"
  control: "6px"
  card: "0px"
  panel: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "48px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.control}"
    padding: "10px 24px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.link}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
  input-condition:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "50px"
    padding: "10px 12px"
  badge-neutral:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.badge}"
    padding: "3px 8px"
  offer-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
  navigation:
    textColor: "{colors.muted}"
  readiness:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    padding: "24px 0"
---

# Design System: Agentic TCG

## Overview

**Creative North Star: "컬렉터의 작업 공간"**

실제 카드 아트워크와 비교에 필요한 정보를 중심에 놓는다. 기존의 순백 배경·잉크색 본문·코랄 조작·로컬 Pretendard 정체성을 유지한다. 넓은 여백과 얇은 구분선으로 읽는 순서를 만들고, 제목·가격·판본·다음 행동의 위계를 분명하게 표현한다.

사진을 대신하는 장식 이미지보다 실제 카드 이미지를 사용한다. 탐색, 상담, 구매 준비는 같은 시각 언어를 공유하며, 상태와 오류는 문장과 색을 함께 사용해 설명한다. 첫 구현의 화면 구성과 동작은 [.impeccable/surfaces/discovery.md](.impeccable/surfaces/discovery.md)에 기록한다.

**Key Characteristics:**

- 순백 배경과 코랄 조작을 유지한다.
- 실제 카드 아트워크와 가격·판본 정보를 먼저 읽게 한다.
- 얇은 구분선과 여백으로 영역을 나눈다.
- 상태는 색과 읽을 수 있는 문장으로 함께 전달한다.

## Colors

코랄 계열은 조작과 선택을, 중성 계열은 정보 위계를 담당한다. 값의 기준은 위 frontmatter이며 구현 원본은 `src/styles/theme.ts`다. 같은 흰색을 쓰는 canvas·surface·mat 계열은 문서에서 canvas로 합쳤다.

### Primary

- **코랄 조작** (`primary`): 주요 버튼과 키보드 포커스에 사용한다. hover에는 `primary-hover`를 사용한다.
- **짙은 코랄 링크** (`link`): 텍스트 링크와 보조 행동을 표시한다.
- **밝은 코랄** (`coral`): 상세 정보의 선택 구분선에 사용한다.
- **옅은 코랄 면** (`soft`): 선택 텍스트 배경과 보조 조작 hover에 사용한다. 헤더에는 별도 테스트넷 안내 바를 두지 않는다.

### Neutral

- **순백** (`canvas`): 페이지와 패널의 공통 바탕이다.
- **잉크** (`ink`): 제목, 본문, 가격의 기본색이다.
- **차분한 회색** (`muted`): 라벨, 판본 메타데이터와 부연 설명을 구분한다.
- **옅은 구분선** (`line`): 영역과 정보 그룹을 나눈다.
- **입력 경계** (`input`): 흰 배경 위 입력·보조 버튼의 윤곽과 이미지 대체 화면을 구분한다.
- **상태색** (`success`, `warning`, `error`, `demo`와 대응 `-bg`): 성공·주의·오류·시연 표시의 글자와 배경에만 의미를 부여한다. 상태를 색만으로 전달하지 않는다.

## Typography

**Display Font / Body Font:** 로컬 Pretendard Variable. `next/font/local`의 `--font-pretendard`를 사용하며 Apple SD Gothic Neo·Malgun Gothic·sans-serif로 대체한다. 별도 장식용 글꼴이나 모노 글꼴을 도입하지 않는다.

**Character:** 한국어 문장과 카드 속성을 또렷하게 읽는 단일 글꼴 체계다. 굵기의 차이와 여백으로 제목·가격·보조 정보를 구분한다.

### Hierarchy

- **Display:** 홈의 짧은 두 줄 제목에 사용한다. frontmatter의 유동 크기와 좁은 자간을 따른다.
- **Headline:** 매물 화면의 페이지 제목 기준이다. 도감과 상세는 각각 최대 42px, 구매 준비는 34px인 기존 변형을 유지한다.
- **Title:** 매물 이름 기준이다. 작은 화면의 도감 타일 이름은 16px까지 줄어든다.
- **Body:** 전역 본문 기준이며 화면 설명은 15–17px, 긴 안내는 1.8의 행간을 사용한다.
- **Label:** 입력 라벨 기준이다. 메타데이터는 주로 12–13px이며 읽을 수 있는 단위와 의미를 함께 표시한다.

가격에는 고정폭 숫자(`tabular-nums`)를 사용한다. 긴 이름과 식별자는 필요한 위치에서 줄바꿈하며 금액 때문에 좁은 화면이 넘치지 않게 한다.

## Layout

공통 페이지는 최대 1280px 안에서 좌우 32px 여백을 사용한다. 639px 이하에서는 좌우 20px로 줄인다. 기본 본문 패딩은 위 40px·아래 56px이며 작은 화면에서는 28px·40px다. 공통 간격 스케일은 frontmatter에 기록한다. 지역적인 레이아웃에는 12·14·20·28px 등의 실제 간격도 사용한다.

본문은 `browse` 컨테이너의 남은 너비에 반응한다. 상담을 열면 데스크톱 본문 옆에 380px 작업 영역을 두고, 899px 이하에서는 본문 대신 상담을 보여준다. 메뉴는 작은 화면에서도 가로 탐색을 유지한다. 페이지별 그리드는 전체 viewport뿐 아니라 상담을 연 뒤의 본문 폭도 기준으로 삼는다.

매물 갤러리는 3열에서 본문 폭 1000px 이하 2열, 500px 이하 1열로 바뀐다. 홈의 간단한 갤러리는 4열에서 2열로 바뀐다. 도감은 검색 영역과 갤러리를 나누고, 상세는 이미지와 정보의 2열에서 1열로 전환한다. 서로 다른 카드 정보량을 하나의 고정 높이에 강제로 맞추지 않는다.

## Elevation & Depth

흰 면, 얇은 선과 여백이 기본 구조를 만든다. 갤러리 타일에 별도 색 매트나 바깥 테두리를 두지 않는다. 카드 이미지 자체에만 작은 drop-shadow를 적용해 실제 아트워크를 구분한다. 포커스는 전역 코랄 외곽선(3px, offset 4px)으로 명확하게 드러낸다.

연결된 카드 이미지에는 hover·focus에서 작은 상승과 확대, 누름에서 축소를 사용한다. 상세 이미지와 썸네일에는 이 변형을 적용하지 않는다. 모션은 빠른 색 전환·카드 반응·패널 전환으로 제한하며 `prefers-reduced-motion`을 존중한다. 정확한 그림자와 모션 값은 sidecar에 기록한다.

## Shapes

버튼과 입력은 작은 곡률의 control, 배지는 badge, 알림과 대체 이미지는 panel 반경을 사용한다. 타일의 프레임은 평평하게 둔다. 초기 초안의 일반 패널 12px 대신 구현된 theme의 panel 8px를 기준으로 삼는다.

카드 이미지는 63:88의 슬롯에 `object-fit: contain`으로 배치해 아트워크를 자르지 않는다. 대체 화면은 점선 경계와 카드 이름·세트·번호를 제공한다. 썸네일은 더 작은 대체 표시를 사용한다.

## Components

### Buttons

주요 조작은 코랄 면과 흰 글자를 사용한다. 공통 버튼 최소 높이는 48px, 보조 링크 조작은 44px다. 조건 제출 버튼은 52px와 전체 너비를 사용하며 라벨과 화살표를 양 끝에 둔다. hover는 짙은 코랄, disabled는 불투명도 .65로 구분한다. 키보드 포커스는 전역 외곽선을 따른다.

### Chips

배지는 작은 상태 표시다. 공통 배지는 12px·650 굵기와 badge 반경을 사용한다. 중성 배지는 흰 바탕, 의미가 있는 상태 배지는 해당 글자·배경 쌍을 사용한다. 탐색 조건을 실제 선택 가능한 칩처럼 꾸미지 않는다.

### Cards / Containers

실제 카드 이미지 위에 불필요한 프레임을 더하지 않는다. 매물 타일은 이미지 아래 구분선 다음에 언어·매물 유형, 이름·세트·번호, 판매가, 판본·상태와 행동을 배치한다. 판매가와 도감의 참고 시세는 라벨로 구별한다. 이미지 실패 시 타일 전체를 숨기지 않고 대체 정보를 제공한다.

### Inputs / Fields

조건 입력은 눈에 보이는 라벨과 흰 배경·입력 경계의 사각 필드다. 이름·예산·언어 필드 높이는 50px다. 예산 단위와 비워도 되는 조건을 설명한다. 좁은 본문에서는 이름을 전체 너비, 예산과 언어를 다음 줄에 배치한다. 저장 폼의 오류는 문장과 `aria-invalid`·`aria-describedby`로 연결하며 조회 실패와 빈 결과를 구분한다.

### Navigation

공통 메뉴는 매물 제안·판매 매물·카드 도감·내 카드·거래 기록이다. 현재 화면은 잉크색·600 굵기·코랄 밑줄과 `aria-current`로 표시한다. 홈과 제안 결과는 같은 메뉴 위치를 공유한다. 데스크톱 메뉴 높이는 76px, 작은 화면은 44px이며 가로 스크롤을 허용한다. 구매 준비·이용 안내·NFT 관리는 푸터와 관련 화면에서 연결한다.

### 상담과 구매 준비

상담 패널은 명시적 열기·닫기 조작과 포커스 복귀를 제공한다. 카드·매물 상담 버튼은 선택 정보를 대화 초안에 넣는다. 구매 준비 화면은 로그인·지갑·잔액·정책·예산의 현재 상태와 다음 행동을 보여주며, 충전 금액과 구매 예산은 별도로 표시한다. 상세 구매 조건은 펼침 영역에 둔다.

## Do's and Don'ts

### Do:

- **Do** 순백·잉크·코랄과 로컬 Pretendard를 유지한다.
- **Do** 카드 이미지를 자르지 않고 실제 비율로 보여준다.
- **Do** 판매가·참고 시세·평가 금액을 읽을 수 있는 라벨로 구분한다.
- **Do** 상담을 연 뒤의 본문 폭과 키보드 포커스·reduced-motion을 확인한다.
- **Do** 빈 상태와 실패 상태에서 조건 수정이나 다시 조회할 행동을 제공한다.

### Don't:

- **Don't** 카드 타일에 장식용 색 매트나 반복되는 바깥 테두리를 추가한다.
- **Don't** 상태를 색이나 배지만으로 설명한다.
- **Don't** 긴 카드명·가격·식별자가 작은 화면의 가로 넘침을 만들게 한다.
- **Don't** 초안 채우기·조회·로그인을 예약이나 결제가 완료된 모습으로 표현한다.

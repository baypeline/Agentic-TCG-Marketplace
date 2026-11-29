# Synology 마루 테스트넷 데모 배포

접속 주소는 `https://atm.noonmaru.com`이며 터널 원본은 `http://192.168.219.107:57475`이다.
Node.js 26과 pnpm 12.9.1을 Docker 이미지 안에 설치하므로 호스트의 Node 설치는 배포에 필요하지 않다.

웹은 Next.js 운영 빌드로 실행한다. API는 기존 로컬 데모 인증·서버 서명·RWA 시나리오를 사용하기 위해
`NODE_ENV=development`로 실행하며 watch 모드 없이 빌드된 서버를 시작한다. 마루 테스트넷 체인과 키는
기존 `.env`와 `infra/.env.facilitator` 값을 유지한다. API의 production 데모 차단 규칙도 유지한다.
웹에는 `HOSTED_DEMO_ENABLED=true`를 명시해 등록된 HTTPS Origin에서 채팅·예산·구매 프록시를 허용한다.
이 옵션은 `PAYMENT_CHAIN=maroo`와 함께 설정해야 하며 Core API는 계속 loopback 주소만 사용한다.

## 실행

저장소 루트에서 다음 명령을 실행한다. sudo 비밀번호는 터미널에 직접 입력한다.

```sh
sudo docker compose --env-file .env -f infra/demo.compose.yaml up -d --build --wait --wait-timeout 300
```

최초 실행은 이미지·의존성을 다운로드하고 웹/API를 빌드한다. 기존 Compose를 실행한 적이 있다면
먼저 기존 서비스를 중지해 포트와 단일 인스턴스의 정산 원장이 충돌하지 않게 한다.

```sh
sudo docker compose --env-file infra/.env.facilitator -f infra/facilitator.compose.yaml stop
sudo docker compose --env-file .env -f infra/compose.yaml stop
```

DB 준비 서비스가 없는 `_maroo` DB만 생성하고 Migration, 수집 카드, 데모 시나리오와 DB 연결 검사를 순서대로 실행한다.
기존 거래 기록을 초기화하지 않으며 `agentic-tcg_postgres_data`, `agentic-tcg-facilitator_settlement_data` 볼륨을 재사용한다.
다른 PC에서 사용한 DB·정산 원장을 복원하려면 원본 볼륨 백업도 필요하다. 소스와 환경 파일만으로 이전 거래·지갑 기록은 복원되지 않는다.
환경 파일은 이미지에 복사하지 않으며 Git에도 포함하지 않는다.

## 네트워크와 로그인

Linux 호스트 네트워크 전용 구성이다. DB·API·퍼실리테이터는 `127.0.0.1`에서만 수신한다.
웹은 `0.0.0.0:$PORT`에서 수신하므로 기존 LAN 주소를 사용하는 터널에서 접근할 수 있다.
현재 `.env`의 `PORT=57475`를 유지한다. 터널에서 HTTP Host `atm.noonmaru.com`을 보존해야 로그인과 변경 요청이 동작한다.
API는 `AUTH_WEB_ORIGIN=https://atm.noonmaru.com`만 로그인 Origin으로 허용한다. 로그인 검증은 HTTPS 도메인에서 한다.
DB·API·결제 포트를 공유기에서 열 필요는 없다.

## 확인과 관리

```sh
sudo docker compose --env-file .env -f infra/demo.compose.yaml ps
sudo docker compose --env-file .env -f infra/demo.compose.yaml logs --tail=80 db-init api facilitator web
curl --fail http://127.0.0.1:57476/health
curl --fail http://192.168.219.107:57475/api/auth/session
curl --fail https://atm.noonmaru.com/api/auth/session
```

각 서비스에는 헬스 체크와 `restart: unless-stopped`를 적용한다. DB 초기화 서비스의 `Exited (0)`은 정상이다.
Docker가 부팅 시 실행되면 장기 실행 서비스도 다시 시작한다. 헬스 체크는 실제 온체인 구매·잔액을 검증하지 않는다.

RWA 과거 이벤트 동기화는 API 수신 후 백그라운드에서 실행하고 복구 주기마다 재시도한다.
마루 RPC의 과거 영수증 조회 오류나 긴 초기 동기화가 웹/API 시작을 중단하지 않는다.
`curl http://127.0.0.1:57476/health/rwa`의 `state`가 `ready`여야 새 NFT 작업과 구매 견적을 허용한다.
`pending`, `syncing`, `error`에서는 RWA 요청에 503을 반환하며 일반 카드·데모 기능은 계속 제공한다.
RPC가 누락된 과거 블록을 계속 반환하면 체인 운영 측 복구 또는 완전한 이력을 제공하는 RPC가 필요하다.
오류 블록을 건너뛰거나 동기화 커서를 임의로 앞으로 옮기지 않는다.

Synology 빌드 컨텍스트의 파일 권한은 이미지 내부에서 `node` 사용자 소유권과 읽기·디렉터리 탐색 권한으로 정규화한다.
이미지 빌드 마지막에 실제 `node` 사용자로 pnpm/실행 파일 접근도 검사한다. `pnpm-workspace.yaml: Permission denied`가
발생한 이전 이미지는 아래 재배포 명령으로 다시 빌드한다. 호스트 파일 권한이나 DB 볼륨을 바꿀 필요는 없다.

```sh
# 중지 (DB와 정산 원장 보존)
sudo docker compose --env-file .env -f infra/demo.compose.yaml down
# 코드 또는 설정 변경 후 재배포
sudo docker compose --env-file .env -f infra/demo.compose.yaml up -d --build --wait --wait-timeout 300
```

`down -v`는 사용하지 않는다. 같은 지갑·정산 볼륨을 사용하는 기존 퍼실리테이터를 동시에 실행하지 않는다.

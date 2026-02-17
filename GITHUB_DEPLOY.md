# Subway 프로젝트를 GitHub에 올리는 단계

아래 순서대로 진행하면 됩니다.

---

## 1단계: GitHub에서 저장소 만들기

1. 브라우저에서 **https://github.com** 접속 후 로그인
2. 오른쪽 위 **+** 클릭 → **New repository** 선택
3. 다음처럼 입력:
   - **Repository name**: `subway` (또는 원하는 이름, 예: `subway-game`)
   - **Description**: (선택) 예: 공항철도 지하철 게임
   - **Public** 선택
   - **"Add a README file"** 체크하지 않기 (이미 로컬에 코드가 있으므로)
   - **Create repository** 클릭
4. 생성된 페이지에 나오는 **저장소 주소** 복사  
   예: `https://github.com/내아이디/subway.git`

---

## 2단계: 로컬에서 Git 초기화 (처음 한 번만)

1. **명령 프롬프트** 또는 **PowerShell**을 연다.
2. subway 폴더로 이동:
   ```bash
   cd C:\_proj\subway
   ```
3. Git이 아직 없다면 초기화:
   ```bash
   git init
   ```
4. 사용자 정보가 한 번도 설정되지 않았다면 (다른 프로젝트에서 써본 적 있으면 생략 가능):
   ```bash
   git config user.email "본인@이메일.com"
   git config user.name "본인이름"
   ```

---

## 3단계: 파일 추가하고 첫 커밋

1. 현재 폴더에서 모든 파일 스테이징:
   ```bash
   git add .
   ```
2. 첫 커밋 만들기:
   ```bash
   git commit -m "Initial commit: 공항철도 지하철 게임"
   ```

---

## 4단계: GitHub 저장소와 연결 후 올리기

1. GitHub에서 만든 저장소를 **remote**로 추가  
   (아래 `내아이디/subway` 부분을 본인 저장소 주소로 바꾸기):
   ```bash
   git remote add origin https://github.com/내아이디/subway.git
   ```
2. 기본 브랜치 이름을 `main`으로 맞추기 (이미 main이면 생략 가능):
   ```bash
   git branch -M main
   ```
3. GitHub로 올리기:
   ```bash
   git push -u origin main
   ```
4. 로그인/토큰 요청이 나오면:
   - **GitHub 로그인** 또는
   - **Personal Access Token** 비밀번호 자리에 입력

---

## 5단계: 확인

- 브라우저에서 **https://github.com/내아이디/subway** 로 들어가서  
  `index.html`, `main.js` 등이 보이면 성공입니다.

---

## 이후: 수정 후 다시 올리기

코드를 바꾼 뒤에는 아래만 반복하면 됩니다.

```bash
cd C:\_proj\subway
git add .
git commit -m "변경 내용 요약"
git push
```

---

## Vercel로 배포까지 하려면

1. **https://vercel.com** 로그인
2. **Add New** → **Project** → **Import** 할 때 방금 올린 **subway** 저장소 선택
3. **Root Directory**는 비워 두고 **Deploy** 클릭
4. 배포가 끝나면 나오는 URL(예: `https://subway-xxx.vercel.app`)을  
   lovehate의 **NEXT_PUBLIC_SUBWAY_GAME_URL** 에 넣으면 됩니다.

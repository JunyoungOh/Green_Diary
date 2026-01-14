# GreenDay Diary - React Native Mobile App

GreenDay Diary의 React Native 모바일 앱 버전입니다.

## 기능

- 📝 **일기 (Diary)**: 매일의 기분과 일기를 작성
- 📅 **캘린더 (Calendar)**: 월별 일기 조회 및 관리
- ✅ **스케줄 (Schedule)**: 일정 관리 및 투두 리스트
- 📒 **메모 (Notes)**: 간단한 메모 작성 및 검색
- ✨ **운세 (Fortune)**: 오늘/내일의 운세 확인

## 기술 스택

- **React Native** with Expo
- **React Navigation** - Bottom Tab Navigator
- **AsyncStorage** - 로컬 데이터 저장
- **Expo Image Picker** - 이미지 선택
- **@expo/vector-icons** - MaterialCommunityIcons

## 시작하기

### 사전 요구사항

- Node.js (v18 이상)
- npm 또는 yarn
- Expo Go 앱 (모바일 테스트용)

### 설치

```bash
cd mobile
npm install
```

### 개발 서버 실행

```bash
npm start
```

Expo Go 앱으로 QR 코드를 스캔하여 테스트할 수 있습니다.

### Android 에뮬레이터에서 실행

```bash
npm run android
```

### iOS 시뮬레이터에서 실행 (macOS만 가능)

```bash
npm run ios
```

## APK 빌드

### 로컬 빌드

```bash
# Native 프로젝트 생성
npx expo prebuild --platform android

# APK 빌드
cd android
./gradlew assembleRelease
```

APK 파일 위치: `android/app/build/outputs/apk/release/`

### GitHub Actions 자동 빌드

`main` 또는 `master` 브랜치에 `mobile/` 폴더의 변경사항이 push되면 자동으로 APK가 빌드됩니다.

빌드된 APK는 GitHub Actions의 Artifacts에서 다운로드할 수 있습니다.

## 프로젝트 구조

```
mobile/
├── App.tsx                 # 앱 진입점 (Tab Navigator)
├── src/
│   ├── screens/           # 화면 컴포넌트
│   │   ├── DiaryScreen.tsx
│   │   ├── CalendarScreen.tsx
│   │   ├── ScheduleScreen.tsx
│   │   ├── NotesScreen.tsx
│   │   └── FortuneScreen.tsx
│   ├── context/
│   │   └── AppContext.tsx  # 전역 상태 관리
│   ├── utils/
│   │   └── dateUtils.ts    # 날짜 유틸리티
│   └── types.ts            # TypeScript 타입 정의
├── assets/                 # 이미지 및 아이콘
├── app.json               # Expo 설정
├── eas.json               # EAS Build 설정
└── package.json
```

## 라이선스

MIT License

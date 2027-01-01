# show.huny.dev

후니데브 브랜딩 쇼릴. 로고 H를 이루는 막대 세 개가 코드 에디터, 음성 파형, 좌표축, 저장 카드, 게임 체력 막대로 바뀌다가 앱 69개로 된 H가 됩니다. 소리 없이 봐도 화면의 글만으로 내용이 전해집니다.

영상 파일 없이 브라우저가 캔버스에 직접 그립니다. 빌드 과정이 없고, `main` 브랜치를 GitHub Pages가 그대로 서빙합니다.

```
python -m http.server 4178
```

`?t=40`처럼 초를 붙이면 그 장면에서 멈춘 채 열립니다.

| 파일 | 하는 일 |
| --- | --- |
| `js/reel.js` | 장면과 막대의 움직임. 시각 하나를 받아 한 프레임을 그립니다. |
| `js/main.js` | 재생, 소리, 조작 |
| `tools/score.py` | 마림바 음악과 효과음 합성 (numpy, ffmpeg) |
| `tools/fonts.py` | 쓰는 글자만 남겨 글꼴 줄이기. 문구를 바꾸면 다시 실행합니다. |
| `tools/images.py` | apps.huny.dev 화면 이미지 줄이기 |
| `tools/still.html` | 공유 이미지(`img/og.png`)와 앱 카드 이미지(`img/card.webp`) 원본 |

음성은 huny-speech-1(vm10)이 읽었습니다. 글꼴은 Gothic A1, IBM Plex Mono, Instrument Serif, Galmuri11이며 모두 SIL OFL 1.1입니다(`fonts/*.OFL.txt`).

# 삼성FENG 홈페이지

[samsungfeng.com](https://samsungfeng.com) — 고춧가루 가공 기계·플랜트 제조사 삼성FENG의 회사 홈페이지입니다.
빌드 과정이 없는 정적 사이트(HTML·CSS·JS)이고, GitHub Pages로 배포합니다.

## 미리보기

```bash
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## 파일 구성

| 경로 | 내용 |
|---|---|
| `index.html` | 페이지 전체. 문구, 제품, 납품처, 특허, 연혁이 모두 여기에 있습니다 |
| `css/style.css` | 디자인. 색과 글꼴은 맨 위 `:root`에 모여 있습니다 |
| `js/main.js` | 메뉴, 스크롤 연출, 생산 라인 가로 스크롤, 제품 필터·상세 창, 납품처 지역 필터, 사진 확대 |
| `data/` | 영상과 로고. `hero.mp4`는 첫 화면 배경, `machine.mp4`는 선별기 가동 영상 |
| `assets/img/products/` | 제품 카드 사진 `{key}-card.webp`(4:3). 생산 라인 섹션은 흰 배경 컷 `{key}-900.webp`를 씁니다 |
| `assets/img/field/` | 제품 상세 창의 사진 `{key}-1.webp`, `{key}-2.webp` … |
| `assets/img/lines/` | 설치 현장 사진 `line-NN-800.webp`·`line-NN-1600.webp` |
| `assets/img/cert/` | 2020 기술역량 우수기업 인증서와 인증패 |
| `assets/img/og-image.jpg`, `assets/icons/` | 링크 공유 미리보기 이미지, 파비콘 |
| `CNAME`, `.nojekyll` | GitHub Pages 도메인 설정 |
| `tools/build_map.py` | 납품 지도 SVG를 다시 만드는 스크립트 (사이트에는 쓰이지 않음) |

## 섹션 순서

`#top` 첫 화면 → `#about` 회사 소개 → `#process` 생산 라인 11단계 → `#products` 제품 23종 → `#references` 납품 실적·설치 현장 → `#technology` 인증·특허 → `#history` 연혁 → `#contact` 오시는 길

## 제품 추가·수정

`index.html`의 `#productGrid` 안에서 `li.product` 하나를 복사해 고칩니다.

- `data-cat`: 필터 분류. `supply` 공급·선별, `crush` 분쇄, `move` 이송·저장·혼합, `finish` 선별·건조·살균, `pack` 포장·검사, `control` 제어
- `data-product="key"`: 사진 파일 이름의 기준
  - 흰 배경 컷 사진이 있으면 `products/key-900.webp`와 `key-1600.webp`를 넣고, `.product-media`에 `is-cut`을 씁니다
  - 컷 사진이 없으면 `products/key-card.webp` 한 장을 넣고, `.product-media`에 `is-photo`, 버튼에 `data-photo`를 씁니다
- `data-field="N"`: 상세 창에 보여 줄 현장 사진 수. `field/key-1.webp` … `field/key-N.webp`
- `data-step`: 상세 창에 표시할 공정 (예: `01 정량 공급`)
- `data-extra="key2"`: 한 카드에 컷 사진을 더 보여 줄 때

제품 카드의 순서·이름·사진은 「삼성FENG 기계별사진」 PPT(기계 슬라이드 23장)를 그대로 따릅니다. 카드 사진은 슬라이드의 첫 사진, 상세 창 사진은 그 슬라이드의 사진 전부입니다.

제품 수가 바뀌면 제목 "기계 23종"과 필터 버튼의 숫자도 함께 고칩니다.

## 납품처 추가·수정

납품 실적은 지도와 목록이 짝을 이룹니다.

- 목록: `#clientList` 안의 `li.client` 한 줄이 납품처 하나입니다
  - `data-region`: 지역 필터 이름 (`경북`, `충북` … `중국`, `일본`)
  - `data-place`: 지도 위치 id. 같은 곳에 여러 납품처가 있으면 같은 id를 씁니다
  - `data-haccp`: HACCP 인증업체이면 붙이고, 줄 끝에 `HACCP` 표시를 넣습니다
- 지도: 이미 있는 위치(`p01`~`p22`, `cn`, `jp`)라면 목록만 고치면 됩니다. 핀에 뜨는 이름과 지도 옆 숫자(납품처, HACCP, 시·도, 수출)는 목록에서 자동으로 셉니다
- 새 위치가 생기면 `tools/build_map.py`의 `PLACES`에 경도·위도를 넣고 다시 만든 SVG로 `index.html`의 `<svg class="map-svg">`를 바꿉니다. 사용법은 스크립트 맨 위에 있습니다
- 지역 필터 버튼의 숫자와 `js/main.js`의 "국내 27곳, 해외 수출 3건" 문구는 직접 고칩니다

## 숫자 고치기

- 업력(년)은 `data-since="1996"`(첫 화면)과 `data-years-since="1996"`(회사 소개 제목)에서 올해 연도로 자동 계산됩니다
- 첫 화면 통계와 특허 집계는 `data-count` 값과 태그 안의 숫자를 같이 고칩니다
- 납품 실적 제목의 "27곳", 메타 설명(`<meta name="description">`)의 숫자도 함께 확인하세요

## 영상 바꾸기

- 영상 파일을 바꾸면 `index.html`에서 주소 끝의 `?v=2`를 `?v=3`처럼 올립니다. 예전 영상을 저장해 둔 브라우저도 바로 새 영상을 받습니다. 첫 화면 영상은 `hero.mp4?v=2` 한 곳, 대기 이미지는 `hero-poster.webp?v=2` 두 곳입니다
- 첫 화면 영상을 바꾸면 영상이 뜨기 전에 보이는 대기 이미지 `assets/img/video/hero-poster.webp`도 새 영상의 첫 장면으로 다시 만듭니다

```bash
ffmpeg -i data/hero.mp4 -frames:v 1 poster.png
magick poster.png -quality 72 assets/img/video/hero-poster.webp
```

## 사진 규격

- WebP로 저장합니다. 컷 사진은 순백(`#fff`) 배경이어야 카드 배경과 경계 없이 이어집니다
- 큰 사진은 800(또는 900)px과 1600px 두 크기를 만들어 `srcset`에 씁니다
- `img`에는 실제 비율대로 `width`·`height`를 적어 화면이 로딩 중에 밀리지 않게 합니다

## 외부 자원

- 글꼴: Pretendard Variable (jsDelivr CDN)
- 오시는 길 지도: 구글 지도 iframe, 네이버 지도·카카오맵·구글 지도 링크
- 납품 지도의 시·도 경계: Natural Earth 1:10m (퍼블릭 도메인)

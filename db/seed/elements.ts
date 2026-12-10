/**
 * 118개 원소의 기본 정보: 원자번호, 기호, 영문명(IUPAC), 한글명.
 *
 * 외부 데이터셋을 가져오지 않고 직접 적었다. 이 값들은 사실 정보라 라이선스 문제가 없다(#4).
 * 한글명은 대한화학회 현행 표기가 아니라 업계·뉴스에서 쓰는 이름을 따른다
 * (나트륨, 칼륨, 망간, 크롬, 게르마늄, 불소, 요오드, 란탄, 탄탈 등).
 */
export type ElementInfo = {
  atomicNumber: number
  symbol: string
  nameEn: string
  nameKo: string
}

// "원자번호 기호 영문명 한글명" 한 줄에 원소 하나.
const TABLE = `
1 H Hydrogen 수소
2 He Helium 헬륨
3 Li Lithium 리튬
4 Be Beryllium 베릴륨
5 B Boron 붕소
6 C Carbon 탄소
7 N Nitrogen 질소
8 O Oxygen 산소
9 F Fluorine 불소
10 Ne Neon 네온
11 Na Sodium 나트륨
12 Mg Magnesium 마그네슘
13 Al Aluminium 알루미늄
14 Si Silicon 규소
15 P Phosphorus 인
16 S Sulfur 황
17 Cl Chlorine 염소
18 Ar Argon 아르곤
19 K Potassium 칼륨
20 Ca Calcium 칼슘
21 Sc Scandium 스칸듐
22 Ti Titanium 티타늄
23 V Vanadium 바나듐
24 Cr Chromium 크롬
25 Mn Manganese 망간
26 Fe Iron 철
27 Co Cobalt 코발트
28 Ni Nickel 니켈
29 Cu Copper 구리
30 Zn Zinc 아연
31 Ga Gallium 갈륨
32 Ge Germanium 게르마늄
33 As Arsenic 비소
34 Se Selenium 셀레늄
35 Br Bromine 브롬
36 Kr Krypton 크립톤
37 Rb Rubidium 루비듐
38 Sr Strontium 스트론튬
39 Y Yttrium 이트륨
40 Zr Zirconium 지르코늄
41 Nb Niobium 니오븀
42 Mo Molybdenum 몰리브덴
43 Tc Technetium 테크네튬
44 Ru Ruthenium 루테늄
45 Rh Rhodium 로듐
46 Pd Palladium 팔라듐
47 Ag Silver 은
48 Cd Cadmium 카드뮴
49 In Indium 인듐
50 Sn Tin 주석
51 Sb Antimony 안티몬
52 Te Tellurium 텔루륨
53 I Iodine 요오드
54 Xe Xenon 제논
55 Cs Caesium 세슘
56 Ba Barium 바륨
57 La Lanthanum 란탄
58 Ce Cerium 세륨
59 Pr Praseodymium 프라세오디뮴
60 Nd Neodymium 네오디뮴
61 Pm Promethium 프로메튬
62 Sm Samarium 사마륨
63 Eu Europium 유로퓸
64 Gd Gadolinium 가돌리늄
65 Tb Terbium 테르븀
66 Dy Dysprosium 디스프로슘
67 Ho Holmium 홀뮴
68 Er Erbium 에르븀
69 Tm Thulium 툴륨
70 Yb Ytterbium 이터븀
71 Lu Lutetium 루테튬
72 Hf Hafnium 하프늄
73 Ta Tantalum 탄탈
74 W Tungsten 텅스텐
75 Re Rhenium 레늄
76 Os Osmium 오스뮴
77 Ir Iridium 이리듐
78 Pt Platinum 백금
79 Au Gold 금
80 Hg Mercury 수은
81 Tl Thallium 탈륨
82 Pb Lead 납
83 Bi Bismuth 비스무트
84 Po Polonium 폴로늄
85 At Astatine 아스타틴
86 Rn Radon 라돈
87 Fr Francium 프랑슘
88 Ra Radium 라듐
89 Ac Actinium 악티늄
90 Th Thorium 토륨
91 Pa Protactinium 프로트악티늄
92 U Uranium 우라늄
93 Np Neptunium 넵투늄
94 Pu Plutonium 플루토늄
95 Am Americium 아메리슘
96 Cm Curium 퀴륨
97 Bk Berkelium 버클륨
98 Cf Californium 캘리포늄
99 Es Einsteinium 아인슈타이늄
100 Fm Fermium 페르뮴
101 Md Mendelevium 멘델레븀
102 No Nobelium 노벨륨
103 Lr Lawrencium 로렌슘
104 Rf Rutherfordium 러더포듐
105 Db Dubnium 더브늄
106 Sg Seaborgium 시보귬
107 Bh Bohrium 보륨
108 Hs Hassium 하슘
109 Mt Meitnerium 마이트너륨
110 Ds Darmstadtium 다름슈타튬
111 Rg Roentgenium 뢴트게늄
112 Cn Copernicium 코페르니슘
113 Nh Nihonium 니호늄
114 Fl Flerovium 플레로븀
115 Mc Moscovium 모스코븀
116 Lv Livermorium 리버모륨
117 Ts Tennessine 테네신
118 Og Oganesson 오가네손
`

export const ELEMENTS: readonly ElementInfo[] = TABLE.trim()
  .split("\n")
  .map((line) => {
    const [z, symbol, nameEn, nameKo] = line.trim().split(/\s+/)
    if (!z || !symbol || !nameEn || !nameKo) {
      throw new Error(`malformed element line: ${line}`)
    }
    return { atomicNumber: Number(z), symbol, nameEn, nameKo }
  })

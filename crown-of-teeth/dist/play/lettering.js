// Display capitals drawn for the Jawbone lockup. Coordinates share a
// 100-unit cap height so the small central pair can be set independently.
const cut={
 C:[60,'M59 39L39 43V17L31 12 23 19 21 78 30 88 40 82 41 61 59 56 58 89 32 102 2 89 0 15 27 -2 57 7Z'],
 R:[64,'M0 0H43L60 11 58 48 43 57 64 108 41 99 23 60H20L19 99 0 102 2 14ZM21 13V46L38 42 39 18 34 13Z'],
 O:[64,'M31 -3L61 8 63 84 36 102 2 92 0 13ZM29 11L21 18 22 82 33 90 42 83 41 21Z'],
 W:[88,'M0 -3L23 2 29 69 44 14 53 12 63 69 72 0 88 -2 71 99 54 103 43 58 30 98 15 102Z'],
 N:[64,'M0 -2L17 1 48 64 46 2 63 -2 61 104 47 99 15 36 17 96 1 102Z'],
 F:[51,'M0 0L53 -2 46 16 21 14 21 45 45 41 42 58 20 57 20 95 1 104Z'],
 T:[60,'M0 1L62 -2 58 19 40 14 40 91 23 106 20 15 1 20Z'],
 E:[52,'M0 1L52 -1 46 16 21 13 21 44 46 40 44 57 20 56 20 86 52 81 49 100 1 101Z'],
 H:[64,'M0 3L22 -2 21 45 43 41 43 2 64 -3 62 100 42 106 43 56 21 59 20 97 0 102Z']
}
const incised={
 C:'M58 25V12L31 3 6 16V84L33 97 58 84V71',
 R:'M6 100V5H38L57 16V39L6 62M28 52L61 104',
 O:'M32 2L58 17V83L32 98 6 83V17Z',
 W:'M5 0L20 97 44 36 68 97 83 0',
 N:'M6 100V1L58 99V0',
 F:'M6 100V5H52M6 52L44 45',
 T:'M0 5H60M30 5V103',
 E:'M52 5H6V95H52M6 52L42 46',
 H:'M6 0V100M58 0V100M6 55L58 45'
}
export function jawTitle(style){
 const thin=style===18,space=thin?20:9
 let x=0,paths=''
 for(const [index,ch] of Array.from('CROWN OF TEETH').entries()){
  if(ch===' '){x+=thin?12:17;continue}
  const [width,d]=cut[ch],small=index===6||index===7
  const k=small?.54:1
  paths+='<path transform="translate('+x+' '+(small?25:0)+') scale('+k+')" d="'+(thin?incised[ch]:d)+'"/>'
  x+=(width+space)*k
 }
 const ink=thin?'stroke="#e9ddc9" stroke-width="10" stroke-linejoin="bevel" fill="none"':'fill="url(#boneInk)" fill-rule="evenodd"'
 return '<svg aria-hidden="true" viewBox="-8 -10 '+(x-space+16)+' 128" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="boneInk" x2="0" y2="1"><stop stop-color="#fdf7e9"/><stop offset=".64" stop-color="#e5dcc7"/><stop offset="1" stop-color="#c8b99c"/></linearGradient></defs><g '+ink+'>'+paths+'</g></svg>'
}

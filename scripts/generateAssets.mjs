import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_ASSETS = path.join(ROOT, 'public', 'assets');

function writeSvg(relPath, content) {
  const full = path.join(PUBLIC_ASSETS, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content.trim() + '\n', 'utf8');
}

function cardWrap(bg1, bg2, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <radialGradient id="g" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </radialGradient>
  </defs>
  <rect width="256" height="256" rx="34" fill="url(#g)"/>
  <circle cx="44" cy="48" r="10" fill="#FFFFFF" opacity="0.45"/>
  <circle cx="212" cy="56" r="7" fill="#FFFFFF" opacity="0.4"/>
  <circle cx="204" cy="212" r="12" fill="#FFFFFF" opacity="0.35"/>
  <ellipse cx="128" cy="214" rx="58" ry="12" fill="#000000" opacity="0.08"/>
  ${body}
</svg>`;
}

const kawaiiEyes = (lx = 104, rx = 152, y = 134, r = 9) => `
  <circle cx="${lx}" cy="${y}" r="${r}" fill="#2B2422"/>
  <circle cx="${lx - 3}" cy="${y - 3}" r="${r * 0.35}" fill="#FFFFFF"/>
  <circle cx="${rx}" cy="${y}" r="${r}" fill="#2B2422"/>
  <circle cx="${rx - 3}" cy="${y - 3}" r="${r * 0.35}" fill="#FFFFFF"/>`;

const cheeks = (lx = 86, rx = 170, y = 152, r = 12, color = '#FF9EB5') => `
  <ellipse cx="${lx}" cy="${y}" rx="${r}" ry="${r * 0.65}" fill="${color}" opacity="0.58"/>
  <ellipse cx="${rx}" cy="${y}" rx="${r}" ry="${r * 0.65}" fill="${color}" opacity="0.58"/>`;

const smile = (cx = 128, y = 156, w = 14) => `
  <path d="M ${cx - w} ${y} Q ${cx} ${y + 13} ${cx + w} ${y}" fill="none" stroke="#2B2422" stroke-width="4.5" stroke-linecap="round"/>`;

const sparkle = (x, y, s = 10, c = '#FFFFFF') => `
  <path d="M ${x} ${y - s} L ${x + s * 0.28} ${y - s * 0.28} L ${x + s} ${y} L ${x + s * 0.28} ${y + s * 0.28} L ${x} ${y + s} L ${x - s * 0.28} ${y + s * 0.28} L ${x - s} ${y} L ${x - s * 0.28} ${y - s * 0.28} Z" fill="${c}"/>`;

// ==================== 16 ANIMALS ====================
const animals = [
  // 01 熊猫
  cardWrap('#F3F9F1', '#DDF0D8', `
    <circle cx="80" cy="78" r="24" fill="#2B2B30"/>
    <circle cx="176" cy="78" r="24" fill="#2B2B30"/>
    <circle cx="80" cy="78" r="11" fill="#4B4B52"/>
    <circle cx="176" cy="78" r="11" fill="#4B4B52"/>
    <ellipse cx="128" cy="142" rx="70" ry="64" fill="#FFFFFF" stroke="#2B2B30" stroke-width="4"/>
    <ellipse cx="97" cy="136" rx="20" ry="16" transform="rotate(-18 97 136)" fill="#2B2B30"/>
    <ellipse cx="159" cy="136" rx="20" ry="16" transform="rotate(18 159 136)" fill="#2B2B30"/>
    <circle cx="99" cy="136" r="7" fill="#FFFFFF"/><circle cx="101" cy="137" r="4" fill="#2B2B30"/>
    <circle cx="157" cy="136" r="7" fill="#FFFFFF"/><circle cx="155" cy="137" r="4" fill="#2B2B30"/>
    ${cheeks(80, 176, 158, 12)}
    <ellipse cx="128" cy="154" rx="10" ry="7" fill="#2B2B30"/>
    <path d="M128 161 V167 M117 168 Q128 176 139 168" fill="none" stroke="#2B2B30" stroke-width="4" stroke-linecap="round"/>
    <path d="M188 188 L206 150" stroke="#5BAE56" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="204" cy="160" rx="14" ry="6" transform="rotate(-25 204 160)" fill="#7BC86E"/>
  `),
  // 02 柴犬
  cardWrap('#FFF6E3', '#FFE2AD', `
    <polygon points="74,104 64,46 112,78" fill="#E69A4C" stroke="#5E3518" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="182,104 192,46 144,78" fill="#E69A4C" stroke="#5E3518" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="76,94 72,62 100,82" fill="#FFF1DC"/>
    <polygon points="180,94 184,62 156,82" fill="#FFF1DC"/>
    <ellipse cx="128" cy="142" rx="72" ry="62" fill="#EB9E4C" stroke="#5E3518" stroke-width="4"/>
    <path d="M74 148 Q98 112 128 134 Q158 112 182 148 Q186 196 128 202 Q70 196 74 148 Z" fill="#FFF4E1"/>
    <ellipse cx="102" cy="112" rx="10" ry="6" fill="#FFF4E1"/>
    <ellipse cx="154" cy="112" rx="10" ry="6" fill="#FFF4E1"/>
    ${kawaiiEyes(100, 156, 134, 8)}
    ${cheeks(80, 176, 156, 12, '#FF8DA1')}
    <ellipse cx="128" cy="150" rx="10" ry="7" fill="#3A2820"/>
    <path d="M128 157 V164 M114 166 Q128 178 142 166" fill="none" stroke="#3A2820" stroke-width="4" stroke-linecap="round"/>
    <path d="M122 169 Q128 184 134 169 Z" fill="#FF738B"/>
  `),
  // 03 猫咪
  cardWrap('#FFF2F6', '#FFD6E5', `
    <polygon points="72,114 66,46 114,82" fill="#FFA45B" stroke="#5C3B28" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="184,114 190,46 142,82" fill="#FFA45B" stroke="#5C3B28" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="77,102 74,64 103,86" fill="#FFD1DC"/>
    <polygon points="179,102 182,64 153,86" fill="#FFD1DC"/>
    <ellipse cx="128" cy="144" rx="70" ry="60" fill="#FFB26B" stroke="#5C3B28" stroke-width="4"/>
    <ellipse cx="128" cy="166" rx="44" ry="34" fill="#FFF7EB"/>
    <path d="M116 86 V106 M128 84 V108 M140 86 V106" stroke="#D97832" stroke-width="6" stroke-linecap="round"/>
    ${kawaiiEyes(100, 156, 134, 9)}
    ${cheeks(78, 178, 154, 12)}
    <polygon points="122,148 134,148 128,156" fill="#FF7B9C"/>
    <path d="M114 162 Q122 170 128 160 Q134 170 142 162" fill="none" stroke="#5C3B28" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M52 146 H80 M54 160 H80 M176 146 H204 M176 160 H202" stroke="#5C3B28" stroke-width="3.5" stroke-linecap="round"/>
  `),
  // 04 狐狸
  cardWrap('#FFF1E6', '#FFD4B3', `
    <polygon points="62,126 56,42 116,84" fill="#F26B2E" stroke="#5C2812" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="194,126 200,42 140,84" fill="#F26B2E" stroke="#5C2812" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="70,108 66,62 104,88" fill="#FFF4E8"/>
    <polygon points="186,108 190,62 152,88" fill="#FFF4E8"/>
    <path d="M56 138 Q62 84 128 84 Q194 84 200 138 Q186 184 128 206 Q70 184 56 138 Z" fill="#F26B2E" stroke="#5C2812" stroke-width="4"/>
    <path d="M56 138 Q92 128 128 168 Q164 128 200 138 Q186 184 128 206 Q70 184 56 138 Z" fill="#FFF9F2"/>
    ${kawaiiEyes(98, 158, 134, 8)}
    ${cheeks(82, 174, 156, 10)}
    <circle cx="128" cy="176" r="10" fill="#2B2220"/>
    <circle cx="125" cy="173" r="3" fill="#FFFFFF" opacity="0.6"/>
  `),
  // 05 企鹅
  cardWrap('#E6F5FF', '#BFE4FF', `
    <ellipse cx="128" cy="144" rx="66" ry="74" fill="#324155" stroke="#1E293B" stroke-width="4"/>
    <ellipse cx="64" cy="154" rx="18" ry="38" transform="rotate(22 64 154)" fill="#324155"/>
    <ellipse cx="192" cy="154" rx="18" ry="38" transform="rotate(-22 192 154)" fill="#324155"/>
    <path d="M84 154 Q80 100 112 104 Q128 118 144 104 Q176 100 172 154 Q172 206 128 208 Q84 206 84 154 Z" fill="#FFFFFF"/>
    ${kawaiiEyes(106, 130 - -20, 128, 8)}
    ${cheeks(88, 168, 142, 11)}
    <polygon points="116,138 140,138 128,158" fill="#FF9F1C" stroke="#B45309" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="102" cy="212" rx="18" ry="9" fill="#FF9F1C"/>
    <ellipse cx="154" cy="212" rx="18" ry="9" fill="#FF9F1C"/>
  `),
  // 06 考拉
  cardWrap('#EEF4F7', '#D2E2EA', `
    <circle cx="64" cy="108" r="34" fill="#9DA8B4" stroke="#475569" stroke-width="4"/>
    <circle cx="192" cy="108" r="34" fill="#9DA8B4" stroke="#475569" stroke-width="4"/>
    <circle cx="64" cy="108" r="20" fill="#E8ECEF"/>
    <circle cx="192" cy="108" r="20" fill="#E8ECEF"/>
    <ellipse cx="128" cy="144" rx="68" ry="60" fill="#AEB8C3" stroke="#475569" stroke-width="4"/>
    ${kawaiiEyes(98, 158, 132, 8)}
    ${cheeks(82, 174, 154, 12)}
    <ellipse cx="128" cy="148" rx="16" ry="22" fill="#334155"/>
    <ellipse cx="123" cy="140" rx="5" ry="7" fill="#FFFFFF" opacity="0.28"/>
    ${smile(128, 176, 12)}
  `),
  // 07 长颈鹿
  cardWrap('#FFF9E2', '#FFE8A1', `
    <line x1="106" y1="68" x2="98" y2="42" stroke="#854D0E" stroke-width="7" stroke-linecap="round"/>
    <line x1="150" y1="68" x2="158" y2="42" stroke="#854D0E" stroke-width="7" stroke-linecap="round"/>
    <circle cx="98" cy="40" r="10" fill="#A16207"/>
    <circle cx="158" cy="40" r="10" fill="#A16207"/>
    <ellipse cx="70" cy="106" rx="22" ry="12" transform="rotate(-22 70 106)" fill="#FACC15" stroke="#854D0E" stroke-width="4"/>
    <ellipse cx="186" cy="106" rx="22" ry="12" transform="rotate(22 186 106)" fill="#FACC15" stroke="#854D0E" stroke-width="4"/>
    <rect x="96" y="160" width="64" height="58" rx="18" fill="#FACC15" stroke="#854D0E" stroke-width="4"/>
    <ellipse cx="128" cy="126" rx="56" ry="56" fill="#FDE047" stroke="#854D0E" stroke-width="4"/>
    <circle cx="110" cy="96" r="10" fill="#B45309" opacity="0.7"/>
    <circle cx="150" cy="100" r="8" fill="#B45309" opacity="0.7"/>
    <circle cx="120" cy="192" r="9" fill="#B45309" opacity="0.7"/>
    <ellipse cx="128" cy="156" rx="44" ry="28" fill="#FFFBEB"/>
    ${kawaiiEyes(106, 150, 126, 7)}
    <circle cx="114" cy="152" r="4" fill="#854D0E"/><circle cx="142" cy="152" r="4" fill="#854D0E"/>
    ${smile(128, 162, 12)}
  `),
  // 08 河马
  cardWrap('#F2ECFF', '#DDD0FA', `
    <circle cx="88" cy="78" r="16" fill="#A78BFA" stroke="#4C1D95" stroke-width="4"/>
    <circle cx="168" cy="78" r="16" fill="#A78BFA" stroke="#4C1D95" stroke-width="4"/>
    <ellipse cx="128" cy="116" rx="58" ry="48" fill="#A78BFA" stroke="#4C1D95" stroke-width="4"/>
    ${kawaiiEyes(102, 154, 110, 8)}
    <ellipse cx="128" cy="162" rx="68" ry="44" fill="#C4B5FD" stroke="#4C1D95" stroke-width="4"/>
    <ellipse cx="106" cy="152" rx="8" ry="6" fill="#4C1D95"/>
    <ellipse cx="150" cy="152" rx="8" ry="6" fill="#4C1D95"/>
    ${smile(128, 174, 22)}
    <rect x="108" y="180" width="12" height="14" rx="4" fill="#FFFFFF" stroke="#4C1D95" stroke-width="2.5"/>
    <rect x="136" y="180" width="12" height="14" rx="4" fill="#FFFFFF" stroke="#4C1D95" stroke-width="2.5"/>
  `),
  // 09 刺猬
  cardWrap('#FDF1E4', '#F3D5B5', `
    <path d="M52 150 L54 118 L72 96 L84 68 L112 72 L128 50 L146 72 L174 68 L186 96 L204 118 L206 150 Z" fill="#8B5A3C" stroke="#4A2D1B" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="80" cy="126" r="16" fill="#FFE7CC" stroke="#4A2D1B" stroke-width="3.5"/>
    <circle cx="176" cy="126" r="16" fill="#FFE7CC" stroke="#4A2D1B" stroke-width="3.5"/>
    <path d="M68 156 Q68 100 128 100 Q188 100 188 156 Q188 202 128 202 Q68 202 68 156 Z" fill="#FFE7CC" stroke="#4A2D1B" stroke-width="4"/>
    ${kawaiiEyes(102, 154, 142, 8)}
    ${cheeks(82, 174, 160, 11)}
    <circle cx="128" cy="158" r="9" fill="#4A2D1B"/>
    ${smile(128, 170, 12)}
  `),
  // 10 小白兔
  cardWrap('#FFF4F7', '#FFDCE6', `
    <ellipse cx="96" cy="68" rx="20" ry="48" transform="rotate(-10 96 68)" fill="#FFFFFF" stroke="#6B4C58" stroke-width="4"/>
    <ellipse cx="160" cy="68" rx="20" ry="48" transform="rotate(10 160 68)" fill="#FFFFFF" stroke="#6B4C58" stroke-width="4"/>
    <ellipse cx="96" cy="70" rx="10" ry="34" transform="rotate(-10 96 70)" fill="#FFC1D4"/>
    <ellipse cx="160" cy="70" rx="10" ry="34" transform="rotate(10 160 70)" fill="#FFC1D4"/>
    <ellipse cx="128" cy="152" rx="68" ry="56" fill="#FFFFFF" stroke="#6B4C58" stroke-width="4"/>
    ${kawaiiEyes(100, 156, 144, 8)}
    ${cheeks(80, 176, 162, 13, '#FFA6C1')}
    <ellipse cx="128" cy="158" rx="8" ry="6" fill="#FF7EA5"/>
    <path d="M128 164 V170 M116 172 Q122 178 128 170 Q134 178 140 172" fill="none" stroke="#6B4C58" stroke-width="3.5" stroke-linecap="round"/>
  `),
  // 11 小老虎
  cardWrap('#FFF3DC', '#FFD48F', `
    <circle cx="78" cy="82" r="22" fill="#FB923C" stroke="#5C2D0C" stroke-width="4"/>
    <circle cx="178" cy="82" r="22" fill="#FB923C" stroke="#5C2D0C" stroke-width="4"/>
    <circle cx="78" cy="82" r="10" fill="#FFE6CC"/>
    <circle cx="178" cy="82" r="10" fill="#FFE6CC"/>
    <ellipse cx="128" cy="144" rx="72" ry="62" fill="#FB923C" stroke="#5C2D0C" stroke-width="4"/>
    <path d="M128 84 L118 106 H138 Z" fill="#431407"/>
    <path d="M110 92 H146 M114 106 H142" stroke="#431407" stroke-width="5" stroke-linecap="round"/>
    <path d="M58 134 L82 140 M58 152 L82 150 M198 134 L174 140 M198 152 L174 150" stroke="#431407" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="128" cy="168" rx="34" ry="24" fill="#FFF7ED"/>
    ${kawaiiEyes(100, 156, 134, 8)}
    <polygon points="120,152 136,152 128,162" fill="#431407"/>
    <path d="M114 170 Q128 180 142 170" fill="none" stroke="#431407" stroke-width="4" stroke-linecap="round"/>
  `),
  // 12 猫头鹰
  cardWrap('#F2ECE4', '#DCCBB8', `
    <polygon points="66,94 64,54 104,78" fill="#8B634B" stroke="#3E2723" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="190,94 192,54 152,78" fill="#8B634B" stroke="#3E2723" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="128" cy="142" rx="68" ry="68" fill="#9A7055" stroke="#3E2723" stroke-width="4"/>
    <ellipse cx="128" cy="176" rx="46" ry="30" fill="#F5E6D3"/>
    <circle cx="98" cy="126" r="28" fill="#FFFFFF" stroke="#3E2723" stroke-width="4"/>
    <circle cx="158" cy="126" r="28" fill="#FFFFFF" stroke="#3E2723" stroke-width="4"/>
    <circle cx="98" cy="126" r="13" fill="#2B2422"/><circle cx="93" cy="121" r="5" fill="#FFFFFF"/>
    <circle cx="158" cy="126" r="13" fill="#2B2422"/><circle cx="153" cy="121" r="5" fill="#FFFFFF"/>
    <polygon points="118,144 138,144 128,166" fill="#F59E0B" stroke="#92400E" stroke-width="3" stroke-linejoin="round"/>
    <path d="M112 184 Q120 190 128 184 Q136 190 144 184" fill="none" stroke="#9A7055" stroke-width="3.5" stroke-linecap="round"/>
  `),
  // 13 海豚
  cardWrap('#E0F7FF', '#B2EAFF', `
    <path d="M140 76 Q172 48 168 92 Z" fill="#38BDF8" stroke="#0C4A6E" stroke-width="4" stroke-linejoin="round"/>
    <path d="M48 170 Q34 156 54 148 Q58 128 74 148 Q62 174 48 170 Z" fill="#38BDF8" stroke="#0C4A6E" stroke-width="3"/>
    <path d="M58 160 Q72 80 142 84 Q194 88 208 144 Q218 156 206 164 Q182 170 162 164 Q124 198 76 178 Z" fill="#38BDF8" stroke="#0C4A6E" stroke-width="4" stroke-linejoin="round"/>
    <path d="M88 166 Q128 142 172 158 Q138 192 88 166 Z" fill="#E0F7FF"/>
    <circle cx="164" cy="126" r="8" fill="#0C4A6E"/><circle cx="162" cy="123" r="3" fill="#FFFFFF"/>
    ${cheeks(152, 184, 142, 8)}
    ${sparkle(96, 62, 10, '#FFFFFF')}
  `),
  // 14 章鱼
  cardWrap('#FFF0F3', '#FFD1DC', `
    <circle cx="76" cy="184" r="18" fill="#FF758F" stroke="#7F1D3A" stroke-width="4"/>
    <circle cx="104" cy="196" r="18" fill="#FF758F" stroke="#7F1D3A" stroke-width="4"/>
    <circle cx="152" cy="196" r="18" fill="#FF758F" stroke="#7F1D3A" stroke-width="4"/>
    <circle cx="180" cy="184" r="18" fill="#FF758F" stroke="#7F1D3A" stroke-width="4"/>
    <ellipse cx="128" cy="128" rx="68" ry="62" fill="#FF758F" stroke="#7F1D3A" stroke-width="4"/>
    <ellipse cx="104" cy="88" rx="18" ry="9" transform="rotate(-24 104 88)" fill="#FFB3C1" opacity="0.7"/>
    ${kawaiiEyes(100, 156, 134, 9)}
    ${cheeks(80, 176, 154, 12, '#FF4D6D')}
    <circle cx="128" cy="158" r="8" fill="#7F1D3A"/>
    <circle cx="128" cy="158" r="4" fill="#FF8FA3"/>
  `),
  // 15 小青蛙
  cardWrap('#E8FBEA', '#C1F2C7', `
    <circle cx="88" cy="86" r="28" fill="#4ADE80" stroke="#14532D" stroke-width="4"/>
    <circle cx="168" cy="86" r="28" fill="#4ADE80" stroke="#14532D" stroke-width="4"/>
    <circle cx="88" cy="86" r="16" fill="#FFFFFF"/>
    <circle cx="168" cy="86" r="16" fill="#FFFFFF"/>
    <circle cx="88" cy="86" r="8" fill="#14532D"/><circle cx="85" cy="83" r="3" fill="#FFFFFF"/>
    <circle cx="168" cy="86" r="8" fill="#14532D"/><circle cx="165" cy="83" r="3" fill="#FFFFFF"/>
    <ellipse cx="128" cy="148" rx="74" ry="54" fill="#4ADE80" stroke="#14532D" stroke-width="4"/>
    <ellipse cx="128" cy="170" rx="52" ry="26" fill="#DCFCE7"/>
    ${cheeks(80, 176, 148, 12)}
    ${smile(128, 150, 26)}
  `),
  // 16 独角兽
  cardWrap('#F7ECFF', '#E2C9FF', `
    <polygon points="128,28 112,86 144,86" fill="#FDE047" stroke="#A16207" stroke-width="4" stroke-linejoin="round"/>
    <path d="M84 96 Q102 68 136 82 Q168 68 182 104 Q158 98 138 106 Q116 94 84 96 Z" fill="#F472B6"/>
    <path d="M74 106 Q92 84 114 96 Z" fill="#38BDF8"/>
    <path d="M168 104 Q194 116 190 156 Q172 134 168 104 Z" fill="#A855F7"/>
    <polygon points="88,108 76,66 112,92" fill="#FFFFFF" stroke="#6B21A8" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="168,108 180,66 144,92" fill="#FFFFFF" stroke="#6B21A8" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="128" cy="148" rx="64" ry="54" fill="#FFFFFF" stroke="#6B21A8" stroke-width="4"/>
    ${kawaiiEyes(102, 154, 140, 8)}
    ${cheeks(84, 172, 158, 12)}
    ${smile(128, 162, 12)}
    ${sparkle(60, 68, 10, '#FDE047')}
    ${sparkle(200, 74, 9, '#F472B6')}
  `),
];

// ==================== 16 FOODS ====================
const foods = [
  // 01 汉堡
  cardWrap('#FFF5E0', '#FFDFA3', `
    <path d="M52 126 Q52 58 128 58 Q204 58 204 126 Z" fill="#F59E0B" stroke="#78350F" stroke-width="4"/>
    <circle cx="96" cy="84" r="4" fill="#FEF3C7"/><circle cx="128" cy="76" r="4" fill="#FEF3C7"/>
    <circle cx="160" cy="88" r="4" fill="#FEF3C7"/><circle cx="114" cy="100" r="4" fill="#FEF3C7"/>
    <circle cx="146" cy="104" r="4" fill="#FEF3C7"/>
    <path d="M46 132 Q62 120 78 132 Q94 144 110 132 Q128 120 146 132 Q162 144 178 132 Q194 120 210 132" fill="none" stroke="#22C55E" stroke-width="14" stroke-linecap="round"/>
    <polygon points="58,140 198,140 176,162 140,144 102,164 78,144" fill="#FACC15"/>
    <rect x="48" y="152" width="160" height="24" rx="12" fill="#78350F"/>
    <rect x="54" y="176" width="148" height="26" rx="12" fill="#F59E0B" stroke="#78350F" stroke-width="4"/>
  `),
  // 02 拉面
  cardWrap('#FFF1E6', '#FFD6BF', `
    <path d="M100 66 Q92 52 100 40" fill="none" stroke="#F97316" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
    <path d="M132 62 Q124 48 132 36" fill="none" stroke="#F97316" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
    <ellipse cx="128" cy="120" rx="82" ry="30" fill="#FDE68A" stroke="#7C2D12" stroke-width="4"/>
    <path d="M84 112 Q108 92 132 114 Q156 96 178 112" fill="none" stroke="#F59E0B" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="96" cy="108" rx="18" ry="12" fill="#FFFFFF" stroke="#9A3412" stroke-width="2.5"/>
    <circle cx="96" cy="108" r="7" fill="#F97316"/>
    <circle cx="158" cy="108" r="14" fill="#FFFFFF" stroke="#FB7185" stroke-width="3"/>
    <path d="M158 108 m-6 0 a6 6 0 1 0 12 0 a4 4 0 1 0 -8 0" fill="none" stroke="#FB7185" stroke-width="2.5"/>
    <path d="M46 122 Q50 202 128 202 Q206 202 210 122 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="4"/>
    <path d="M62 146 H194" stroke="#FEF08A" stroke-width="5" stroke-dasharray="10 8"/>
    <line x1="168" y1="88" x2="218" y2="52" stroke="#78350F" stroke-width="7" stroke-linecap="round"/>
    <line x1="176" y1="98" x2="226" y2="62" stroke="#92400E" stroke-width="7" stroke-linecap="round"/>
  `),
  // 03 寿司
  cardWrap('#FFF2EE', '#FFD8CC', `
    <rect x="44" y="132" width="168" height="62" rx="28" fill="#FFFFFF" stroke="#64748B" stroke-width="4"/>
    <path d="M40 132 Q42 74 128 74 Q214 74 216 132 Q188 148 128 142 Q68 148 40 132 Z" fill="#FB7185" stroke="#9F1239" stroke-width="4"/>
    <path d="M84 78 Q94 110 86 140 M122 75 Q134 108 126 140 M162 78 Q172 110 164 140" fill="none" stroke="#FFE4E6" stroke-width="6" stroke-linecap="round"/>
    <rect x="108" y="72" width="40" height="122" rx="4" fill="#1E293B" opacity="0.92"/>
  `),
  // 04 披萨
  cardWrap('#FFF6E0', '#FFE19E', `
    <path d="M128 52 L206 186 Q128 214 50 186 Z" fill="#FDE047" stroke="#A16207" stroke-width="4" stroke-linejoin="round"/>
    <path d="M44 180 Q128 216 212 180 L206 198 Q128 232 50 198 Z" fill="#D97706" stroke="#78350F" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="128" cy="116" r="14" fill="#EF4444" stroke="#991B1B" stroke-width="2.5"/>
    <circle cx="102" cy="158" r="15" fill="#EF4444" stroke="#991B1B" stroke-width="2.5"/>
    <circle cx="156" cy="156" r="14" fill="#EF4444" stroke="#991B1B" stroke-width="2.5"/>
    <circle cx="132" cy="176" r="8" fill="#22C55E"/>
    <circle cx="114" cy="136" r="6" fill="#22C55E"/>
  `),
  // 05 火锅
  cardWrap('#FFECE8', '#FFC8BD', `
    <path d="M98 76 Q90 60 100 44" fill="none" stroke="#EF4444" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
    <path d="M158 76 Q166 60 156 44" fill="none" stroke="#EF4444" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
    <rect x="30" y="128" width="28" height="14" rx="7" fill="#374151"/>
    <rect x="198" y="128" width="28" height="14" rx="7" fill="#374151"/>
    <path d="M52 118 Q52 204 128 204 Q204 204 204 118 Z" fill="#374151" stroke="#111827" stroke-width="4"/>
    <ellipse cx="128" cy="118" rx="76" ry="30" fill="#DC2626" stroke="#111827" stroke-width="4"/>
    <path d="M128 88 Q106 106 128 118 Q150 130 128 148 A 76 30 0 0 0 128 88 Z" fill="#FBBF24"/>
    <circle cx="92" cy="116" r="10" fill="#FDE68A"/>
    <circle cx="164" cy="118" r="11" fill="#FDE68A"/>
    <circle cx="102" cy="132" r="7" fill="#22C55E"/>
    <circle cx="154" cy="106" r="7" fill="#EF4444"/>
  `),
  // 06 珍珠奶茶
  cardWrap('#FAF0E6', '#EDD2B8', `
    <line x1="128" y1="36" x2="148" y2="112" stroke="#F43F5E" stroke-width="14" stroke-linecap="round"/>
    <path d="M72 96 L88 202 Q128 214 168 202 L184 96 Z" fill="#E6B88A" stroke="#6B4226" stroke-width="4" stroke-linejoin="round"/>
    <path d="M72 96 Q128 74 184 96 Z" fill="#FFFFFF" stroke="#6B4226" stroke-width="4"/>
    <circle cx="102" cy="186" r="10" fill="#2B1B17"/><circle cx="128" cy="190" r="10" fill="#2B1B17"/>
    <circle cx="154" cy="186" r="10" fill="#2B1B17"/><circle cx="114" cy="166" r="9" fill="#2B1B17"/>
    <circle cx="142" cy="166" r="9" fill="#2B1B17"/>
    ${kawaiiEyes(112, 144, 134, 5.5)}
    ${smile(128, 142, 8)}
  `),
  // 07 草莓蛋糕
  cardWrap('#FFF0F5', '#FFD1E1', `
    <path d="M56 196 V134 L168 88 L204 128 V196 Z" fill="#FFE6EB" stroke="#9F1239" stroke-width="4" stroke-linejoin="round"/>
    <path d="M56 134 L168 88 L204 128 L56 134 Z" fill="#FFFFFF" stroke="#9F1239" stroke-width="4" stroke-linejoin="round"/>
    <rect x="56" y="156" width="148" height="14" fill="#FB7185"/>
    <path d="M56 134 Q72 152 88 134 Q104 152 120 134 Q136 152 152 134 Q168 152 184 134 Q196 146 204 134" fill="#FFFFFF"/>
    <circle cx="132" cy="84" r="20" fill="#EF4444" stroke="#991B1B" stroke-width="3.5"/>
    <path d="M120 66 Q132 54 144 66" fill="#22C55E"/>
    <circle cx="126" cy="78" r="4" fill="#FFFFFF" opacity="0.6"/>
  `),
  // 08 甜甜圈
  cardWrap('#FFF2FA', '#FFD4EE', `
    <circle cx="128" cy="134" r="76" fill="#E69A52" stroke="#78350F" stroke-width="4"/>
    <path d="M54 134 A74 74 0 1 1 202 134 Q190 154 176 138 Q162 162 146 146 Q128 164 112 146 Q96 162 80 138 Q66 154 54 134 Z" fill="#F472B6"/>
    <circle cx="128" cy="134" r="26" fill="#FFF2FA" stroke="#78350F" stroke-width="4"/>
    <rect x="92" y="84" width="14" height="6" rx="3" transform="rotate(28 92 84)" fill="#FDE047"/>
    <rect x="148" y="80" width="14" height="6" rx="3" transform="rotate(-20 148 80)" fill="#38BDF8"/>
    <rect x="174" y="114" width="14" height="6" rx="3" transform="rotate(42 174 114)" fill="#4ADE80"/>
    <rect x="74" y="118" width="14" height="6" rx="3" transform="rotate(-35 74 118)" fill="#FFFFFF"/>
    <rect x="122" y="72" width="14" height="6" rx="3" fill="#A855F7"/>
  `),
  // 09 冰淇淋
  cardWrap('#EBF9FF', '#C4EEFF', `
    <polygon points="90,136 166,136 128,220" fill="#EAB308" stroke="#854D0E" stroke-width="4" stroke-linejoin="round"/>
    <line x1="104" y1="158" x2="152" y2="158" stroke="#A16207" stroke-width="3"/>
    <line x1="114" y1="182" x2="142" y2="182" stroke="#A16207" stroke-width="3"/>
    <path d="M84 136 Q78 106 106 104 Q94 78 128 74 Q120 52 142 46 Q140 70 156 84 Q178 96 172 136 Z" fill="#FFF7FB" stroke="#BE185D" stroke-width="4" stroke-linejoin="round"/>
    <path d="M88 118 Q128 134 168 118" fill="none" stroke="#F472B6" stroke-width="8" stroke-linecap="round"/>
    <circle cx="152" cy="60" r="10" fill="#EF4444"/>
  `),
  // 10 小笼包
  cardWrap('#FAF3E6', '#EBDEC4', `
    <rect x="44" y="156" width="168" height="44" rx="10" fill="#D4A373" stroke="#6B4226" stroke-width="4"/>
    <ellipse cx="128" cy="156" rx="84" ry="24" fill="#E6CCB2" stroke="#6B4226" stroke-width="4"/>
    <ellipse cx="96" cy="136" rx="30" ry="24" fill="#FFFFFF" stroke="#6B4226" stroke-width="3.5"/>
    <ellipse cx="160" cy="136" rx="30" ry="24" fill="#FFFFFF" stroke="#6B4226" stroke-width="3.5"/>
    <ellipse cx="128" cy="112" rx="32" ry="26" fill="#FFFFFF" stroke="#6B4226" stroke-width="3.5"/>
    <path d="M120 88 L128 96 L136 88" fill="none" stroke="#9C6644" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M88 114 L96 122 L104 114 M152 114 L160 122 L168 114" fill="none" stroke="#9C6644" stroke-width="3" stroke-linecap="round"/>
  `),
  // 11 炸鸡腿
  cardWrap('#FFF2E0', '#FFD19C', `
    <rect x="148" y="140" width="54" height="22" rx="10" transform="rotate(35 168 156)" fill="#FFFFFF" stroke="#78350F" stroke-width="4"/>
    <circle cx="196" cy="176" r="12" fill="#FFFFFF" stroke="#78350F" stroke-width="4"/>
    <circle cx="184" cy="192" r="12" fill="#FFFFFF" stroke="#78350F" stroke-width="4"/>
    <ellipse cx="112" cy="116" rx="64" ry="50" transform="rotate(32 112 116)" fill="#D97706" stroke="#78350F" stroke-width="4"/>
    <ellipse cx="96" cy="94" rx="22" ry="12" transform="rotate(32 96 94)" fill="#FBBF24" opacity="0.65"/>
  `),
  // 12 牛角包
  cardWrap('#FFF6E6', '#FFE2B3', `
    <path d="M52 162 Q68 82 128 82 Q188 82 204 162 Q178 182 158 152 Q128 168 98 152 Q78 182 52 162 Z" fill="#F59E0B" stroke="#78350F" stroke-width="4" stroke-linejoin="round"/>
    <path d="M98 90 Q96 124 98 152 M158 90 Q160 124 158 152 M128 82 V158" fill="none" stroke="#B45309" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="116" cy="110" rx="12" ry="6" fill="#FEF3C7" opacity="0.65"/>
  `),
  // 13 西瓜
  cardWrap('#EBFCEB', '#C2F2C2', `
    <path d="M44 128 A86 86 0 0 0 212 128 Z" fill="#16A34A" stroke="#14532D" stroke-width="4"/>
    <path d="M58 128 A72 72 0 0 0 198 128 Z" fill="#DCFCE7"/>
    <path d="M68 128 A62 62 0 0 0 188 128 Z" fill="#FF4D6D"/>
    <ellipse cx="102" cy="150" rx="5" ry="8" fill="#1E293B"/>
    <ellipse cx="128" cy="164" rx="5" ry="8" fill="#1E293B"/>
    <ellipse cx="154" cy="150" rx="5" ry="8" fill="#1E293B"/>
    <ellipse cx="116" cy="140" rx="4" ry="6" fill="#1E293B"/>
    <ellipse cx="142" cy="140" rx="4" ry="6" fill="#1E293B"/>
  `),
  // 14 牛油果
  cardWrap('#EFFBE0', '#D0F0A8', `
    <path d="M128 44 Q182 88 184 152 Q184 212 128 212 Q72 212 72 152 Q74 88 128 44 Z" fill="#3F6212" stroke="#1A2E05" stroke-width="4"/>
    <path d="M128 60 Q170 96 172 150 Q172 198 128 198 Q84 198 84 150 Q86 96 128 60 Z" fill="#BEF264"/>
    <circle cx="128" cy="154" r="34" fill="#92400E" stroke="#451A03" stroke-width="4"/>
    <ellipse cx="116" cy="140" rx="9" ry="6" transform="rotate(-30 116 140)" fill="#D97706" opacity="0.7"/>
  `),
  // 15 马卡龙
  cardWrap('#F7ECFF', '#E5CCFF', `
    <ellipse cx="128" cy="162" rx="74" ry="30" fill="#A78BFA" stroke="#5B21B6" stroke-width="4"/>
    <rect x="58" y="132" width="140" height="24" rx="12" fill="#FFFBEB" stroke="#D97706" stroke-width="3"/>
    <ellipse cx="128" cy="116" rx="74" ry="34" fill="#F472B6" stroke="#9D174D" stroke-width="4"/>
    <path d="M74 108 Q106 86 154 96" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity="0.6"/>
  `),
  // 16 薯条
  cardWrap('#FFF2EC', '#FFD0BD', `
    <rect x="82" y="54" width="18" height="84" rx="6" transform="rotate(-10 91 96)" fill="#FACC15" stroke="#A16207" stroke-width="3.5"/>
    <rect x="108" y="44" width="18" height="94" rx="6" fill="#FDE047" stroke="#A16207" stroke-width="3.5"/>
    <rect x="132" y="48" width="18" height="90" rx="6" transform="rotate(6 141 93)" fill="#FACC15" stroke="#A16207" stroke-width="3.5"/>
    <rect x="156" y="60" width="18" height="78" rx="6" transform="rotate(14 165 99)" fill="#FDE047" stroke="#A16207" stroke-width="3.5"/>
    <path d="M64 114 Q128 134 192 114 L178 206 Q128 214 78 206 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="128" cy="166" r="18" fill="#FACC15"/>
  `),
];

// ==================== 16 ROLES ====================
function chibiHead(skin = '#FFE0C4', shirt = '#3B82F6') {
  return `
    <path d="M72 214 Q76 168 128 168 Q180 168 184 214 Z" fill="${shirt}" stroke="#2B2422" stroke-width="4"/>
    <circle cx="128" cy="126" r="46" fill="${skin}" stroke="#2B2422" stroke-width="4"/>
    ${kawaiiEyes(112, 144, 130, 6)}
    ${cheeks(98, 158, 144, 8)}
    ${smile(128, 148, 9)}`;
}

const roles = [
  // 01 宇航员
  cardWrap('#E6EEFF', '#C4D7FF', `
    <path d="M68 214 Q74 168 128 168 Q182 168 188 214 Z" fill="#F8FAFC" stroke="#334155" stroke-width="4"/>
    <rect x="110" y="182" width="36" height="22" rx="6" fill="#3B82F6"/>
    <circle cx="128" cy="118" r="56" fill="#FFFFFF" stroke="#334155" stroke-width="4"/>
    <rect x="84" y="88" width="88" height="58" rx="28" fill="#1E293B"/>
    <path d="M98 104 Q112 96 130 100" fill="none" stroke="#38BDF8" stroke-width="7" stroke-linecap="round" opacity="0.7"/>
    ${sparkle(56, 62, 9, '#FDE047')}
  `),
  // 02 厨师
  cardWrap('#FFF8EC', '#FFE6BF', `
    ${chibiHead('#FFE0C4', '#FFFFFF')}
    <path d="M84 90 Q72 62 100 58 Q112 34 144 48 Q182 42 178 86 Z" fill="#FFFFFF" stroke="#475569" stroke-width="4" stroke-linejoin="round"/>
    <rect x="84" y="82" width="88" height="16" rx="4" fill="#F8FAFC" stroke="#475569" stroke-width="3.5"/>
    <polygon points="116,184 140,184 128,196" fill="#EF4444"/>
  `),
  // 03 医生
  cardWrap('#E8FAFF', '#C4F0FF', `
    ${chibiHead('#FFE0C4', '#FFFFFF')}
    <path d="M98 174 Q98 202 128 202 Q158 202 158 174" fill="none" stroke="#334155" stroke-width="5"/>
    <circle cx="128" cy="202" r="8" fill="#64748B"/>
    <rect x="104" y="64" width="48" height="26" rx="6" fill="#FFFFFF" stroke="#0EA5E9" stroke-width="3.5"/>
    <path d="M128 70 V84 M121 77 H135" stroke="#EF4444" stroke-width="5" stroke-linecap="round"/>
  `),
  // 04 消防员
  cardWrap('#FFECE6', '#FFC8B5', `
    ${chibiHead('#FFE0C4', '#DC2626')}
    <path d="M72 114 Q74 58 128 56 Q182 58 184 114 Z" fill="#EF4444" stroke="#7F1D1D" stroke-width="4"/>
    <rect x="64" y="106" width="128" height="14" rx="7" fill="#B91C1C" stroke="#7F1D1D" stroke-width="3"/>
    <polygon points="128,68 140,86 128,100 116,86" fill="#FDE047" stroke="#A16207" stroke-width="2.5"/>
  `),
  // 05 程序员
  cardWrap('#EEF2FF', '#CFD9FF', `
    ${chibiHead('#FFE0C4', '#475569')}
    <rect x="94" y="118" width="28" height="22" rx="6" fill="none" stroke="#1E293B" stroke-width="4"/>
    <rect x="134" y="118" width="28" height="22" rx="6" fill="none" stroke="#1E293B" stroke-width="4"/>
    <line x1="122" y1="128" x2="134" y2="128" stroke="#1E293B" stroke-width="4"/>
    <rect x="78" y="176" width="100" height="44" rx="8" fill="#94A3B8" stroke="#1E293B" stroke-width="4"/>
    <circle cx="128" cy="198" r="7" fill="#FFFFFF"/>
  `),
  // 06 侦探
  cardWrap('#F7EFE4', '#E2D0B8', `
    ${chibiHead('#FFE0C4', '#92400E')}
    <path d="M74 102 Q128 56 182 102 Z" fill="#78350F" stroke="#451A03" stroke-width="4"/>
    <ellipse cx="128" cy="102" rx="62" ry="12" fill="#92400E" stroke="#451A03" stroke-width="4"/>
    <circle cx="176" cy="176" r="22" fill="#BAE6FD" stroke="#1E293B" stroke-width="5"/>
    <line x1="192" y1="192" x2="212" y2="214" stroke="#78350F" stroke-width="9" stroke-linecap="round"/>
  `),
  // 07 海盗
  cardWrap('#E8F1F8', '#C6D9EB', `
    ${chibiHead('#FFE0C4', '#1E293B')}
    <path d="M72 110 Q128 52 184 110 Z" fill="#1E293B" stroke="#0F172A" stroke-width="4"/>
    <circle cx="128" cy="82" r="10" fill="#FFFFFF"/>
    <line x1="88" y1="112" x2="162" y2="134" stroke="#0F172A" stroke-width="4"/>
    <circle cx="144" cy="130" r="12" fill="#0F172A"/>
  `),
  // 08 魔法师
  cardWrap('#F3ECFF', '#D6C2FF', `
    ${chibiHead('#FFE0C4', '#6D28D9')}
    <polygon points="128,32 76,104 180,104" fill="#5B21B6" stroke="#2E1065" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="128" cy="104" rx="66" ry="12" fill="#7C3AED" stroke="#2E1065" stroke-width="4"/>
    ${sparkle(128, 72, 10, '#FDE047')}
    ${sparkle(194, 86, 11, '#FDE047')}
    <line x1="184" y1="198" x2="200" y2="112" stroke="#78350F" stroke-width="6" stroke-linecap="round"/>
    <circle cx="202" cy="106" r="10" fill="#FDE047"/>
  `),
  // 09 画家
  cardWrap('#FFF2F6', '#FFD6E5', `
    ${chibiHead('#FFE0C4', '#EC4899')}
    <ellipse cx="122" cy="86" rx="52" ry="22" transform="rotate(-12 122 86)" fill="#EF4444" stroke="#7F1D1D" stroke-width="4"/>
    <circle cx="110" cy="64" r="7" fill="#EF4444" stroke="#7F1D1D" stroke-width="3"/>
    <ellipse cx="184" cy="186" rx="28" ry="20" fill="#F5DEB3" stroke="#78350F" stroke-width="3.5"/>
    <circle cx="172" cy="182" r="5" fill="#EF4444"/>
    <circle cx="184" cy="176" r="5" fill="#3B82F6"/>
    <circle cx="196" cy="184" r="5" fill="#FACC15"/>
  `),
  // 10 音乐家
  cardWrap('#FFF4E6', '#FFD9B3', `
    ${chibiHead('#FFE0C4', '#F59E0B')}
    <path d="M84 128 Q84 74 128 74 Q172 74 172 128" fill="none" stroke="#1E293B" stroke-width="8"/>
    <rect x="74" y="116" width="16" height="32" rx="8" fill="#EF4444"/>
    <rect x="166" y="116" width="16" height="32" rx="8" fill="#EF4444"/>
    <path d="M188 76 V112 M188 76 L208 68 V104" fill="none" stroke="#8B5CF6" stroke-width="5" stroke-linecap="round"/>
    <circle cx="182" cy="112" r="8" fill="#8B5CF6"/><circle cx="202" cy="104" r="8" fill="#8B5CF6"/>
  `),
  // 11 飞行员
  cardWrap('#E6F3FF', '#BFE0FF', `
    ${chibiHead('#FFE0C4', '#1E3A8A')}
    <path d="M76 96 L92 66 H164 L180 96 Z" fill="#1E3A8A" stroke="#0F172A" stroke-width="4" stroke-linejoin="round"/>
    <rect x="82" y="92" width="92" height="14" rx="4" fill="#0F172A"/>
    <circle cx="128" cy="80" r="8" fill="#FACC15"/>
    <polygon points="108,186 148,186 128,198" fill="#FACC15"/>
  `),
  // 12 科学家
  cardWrap('#EAFFF6', '#BFEFD9', `
    ${chibiHead('#FFE0C4', '#FFFFFF')}
    <path d="M86 106 Q128 72 170 106" fill="#64748B"/>
    <polygon points="178,156 190,156 206,204 162,204" fill="#A7F3D0" stroke="#065F46" stroke-width="4" stroke-linejoin="round"/>
    <path d="M170 184 H198 L204 202 H164 Z" fill="#10B981"/>
    <circle cx="180" cy="144" r="5" fill="#10B981"/>
    <circle cx="192" cy="134" r="4" fill="#34D399"/>
  `),
  // 13 老师
  cardWrap('#FFF9E8', '#FFE8B0', `
    ${chibiHead('#FFE0C4', '#16A34A')}
    <circle cx="112" cy="130" r="14" fill="none" stroke="#334155" stroke-width="3"/>
    <circle cx="144" cy="130" r="14" fill="none" stroke="#334155" stroke-width="3"/>
    <rect x="158" y="168" width="44" height="34" rx="4" fill="#14532D" stroke="#78350F" stroke-width="4"/>
    <line x1="168" y1="180" x2="192" y2="180" stroke="#FFFFFF" stroke-width="3"/>
    <line x1="168" y1="190" x2="186" y2="190" stroke="#FDE047" stroke-width="3"/>
  `),
  // 14 忍者
  cardWrap('#ECEFF4', '#CBD5E1', `
    <path d="M72 214 Q76 168 128 168 Q180 168 184 214 Z" fill="#1E293B" stroke="#0F172A" stroke-width="4"/>
    <circle cx="128" cy="126" r="46" fill="#1E293B" stroke="#0F172A" stroke-width="4"/>
    <rect x="86" y="114" width="84" height="28" rx="14" fill="#FFE0C4"/>
    ${kawaiiEyes(112, 144, 128, 6)}
    <rect x="80" y="92" width="96" height="14" rx="4" fill="#EF4444"/>
    <path d="M174 96 L204 88 L198 112 Z" fill="#EF4444"/>
  `),
  // 15 国王
  cardWrap('#FFF6DC', '#FFE18C', `
    ${chibiHead('#FFE0C4', '#DC2626')}
    <polygon points="82,94 82,50 108,72 128,44 148,72 174,50 174,94" fill="#FACC15" stroke="#A16207" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="128" cy="78" r="6" fill="#EF4444"/>
    <circle cx="102" cy="80" r="5" fill="#3B82F6"/>
    <circle cx="154" cy="80" r="5" fill="#3B82F6"/>
  `),
  // 16 机器人
  cardWrap('#E8F5FF', '#BFE3FF', `
    <line x1="128" y1="68" x2="128" y2="42" stroke="#334155" stroke-width="5"/>
    <circle cx="128" cy="38" r="10" fill="#F59E0B" stroke="#92400E" stroke-width="3"/>
    <rect x="74" y="172" width="108" height="44" rx="14" fill="#94A3B8" stroke="#334155" stroke-width="4"/>
    <rect x="72" y="72" width="112" height="92" rx="22" fill="#CBD5E1" stroke="#334155" stroke-width="4"/>
    <rect x="88" y="94" width="80" height="46" rx="12" fill="#0F172A"/>
    <circle cx="110" cy="117" r="9" fill="#38BDF8"/>
    <circle cx="146" cy="117" r="9" fill="#38BDF8"/>
    <line x1="112" y1="150" x2="144" y2="150" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
    <circle cx="128" cy="194" r="9" fill="#22C55E"/>
  `),
];

animals.forEach((svg, i) => writeSvg(`cards/animals/${String(i + 1).padStart(2, '0')}.svg`, svg));
foods.forEach((svg, i) => writeSvg(`cards/foods/${String(i + 1).padStart(2, '0')}.svg`, svg));
roles.forEach((svg, i) => writeSvg(`cards/roles/${String(i + 1).padStart(2, '0')}.svg`, svg));

// ==================== 3 COVERS (640x360) ====================
writeSvg('covers/lianliankan.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFE6D8"/>
      <stop offset="100%" stop-color="#FFD4E5"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#bg)"/>
  <circle cx="96" cy="70" r="80" fill="#FFFFFF" opacity="0.28"/>
  <circle cx="560" cy="300" r="100" fill="#FFFFFF" opacity="0.25"/>
  <!-- Board shadow -->
  <rect x="116" y="66" width="408" height="236" rx="28" fill="#E6C2AC" opacity="0.45"/>
  <rect x="108" y="56" width="424" height="236" rx="28" fill="#FFF7EE" stroke="#E8CDB4" stroke-width="6"/>
  <!-- Tile grid -->
  <g font-family="Apple Color Emoji, Segoe UI Emoji, sans-serif" font-size="48" text-anchor="middle" dominant-baseline="central">
    <rect x="138" y="84" width="80" height="80" rx="18" fill="#FFE0EB" stroke="#F59BB9" stroke-width="4"/>
    <text x="178" y="126">🍓</text>
    <rect x="234" y="84" width="80" height="80" rx="18" fill="#FFECD6" stroke="#F5C080" stroke-width="4"/>
    <text x="274" y="126">🍊</text>
    <rect x="330" y="84" width="80" height="80" rx="18" fill="#FFF8CE" stroke="#E8D264" stroke-width="4"/>
    <text x="370" y="126">🍋</text>
    <rect x="426" y="84" width="80" height="80" rx="18" fill="#E1F9EC" stroke="#85D8AD" stroke-width="4"/>
    <text x="466" y="126">🍉</text>

    <rect x="138" y="182" width="80" height="80" rx="18" fill="#EFE4FF" stroke="#C5A6F5" stroke-width="4"/>
    <text x="178" y="224">🍇</text>
    <rect x="234" y="182" width="80" height="80" rx="18" fill="#E6F7FF" stroke="#96D0F0" stroke-width="4"/>
    <text x="274" y="224">🍦</text>
    <rect x="330" y="182" width="80" height="80" rx="18" fill="#FFE9DE" stroke="#F2B89A" stroke-width="4"/>
    <text x="370" y="224">🍑</text>
    <rect x="426" y="182" width="80" height="80" rx="18" fill="#FFE0EB" stroke="#FF5A5F" stroke-width="5"/>
    <text x="466" y="224">🍓</text>
  </g>
  <!-- Glowing connection beam -->
  <polyline points="178,124 178,44 466,44 466,222" fill="none" stroke="#FF5A5F" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" opacity="0.28"/>
  <polyline points="178,124 178,44 466,44 466,222" fill="none" stroke="#FF5A5F" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <polyline points="178,124 178,44 466,44 466,222" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
  <circle cx="178" cy="124" r="11" fill="#FF5A5F" stroke="#FFFFFF" stroke-width="4"/>
  <circle cx="466" cy="222" r="11" fill="#FF5A5F" stroke="#FFFFFF" stroke-width="4"/>
  ${sparkle(320, 44, 16, '#FACC15')}
  ${sparkle(74, 184, 13, '#FFFFFF')}
  ${sparkle(566, 98, 14, '#FF5A5F')}
</svg>`);

writeSvg('covers/halligalli.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <radialGradient id="felt" cx="50%" cy="48%" r="65%">
      <stop offset="0%" stop-color="#22A86B"/>
      <stop offset="100%" stop-color="#116944"/>
    </radialGradient>
    <radialGradient id="gold" cx="40%" cy="32%" r="65%">
      <stop offset="0%" stop-color="#FFF5A8"/>
      <stop offset="45%" stop-color="#FACC15"/>
      <stop offset="100%" stop-color="#B45309"/>
    </radialGradient>
  </defs>
  <rect width="640" height="360" fill="url(#felt)"/>
  <ellipse cx="320" cy="186" rx="250" ry="132" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.16" stroke-dasharray="14 10"/>
  <!-- Fanned fruit cards -->
  <g transform="rotate(-18 158 188)">
    <rect x="98" y="108" width="112" height="156" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="4"/>
    <text x="154" y="160" font-size="36" text-anchor="middle">🍓</text>
    <text x="134" y="214" font-size="34" text-anchor="middle">🍓</text>
    <text x="174" y="214" font-size="34" text-anchor="middle">🍓</text>
  </g>
  <g transform="rotate(18 482 188)">
    <rect x="426" y="108" width="112" height="156" rx="16" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="4"/>
    <text x="482" y="164" font-size="40" text-anchor="middle">🍌</text>
    <text x="482" y="220" font-size="40" text-anchor="middle">🍌</text>
  </g>
  <!-- Energy rays -->
  <g stroke="#FDE047" stroke-width="6" stroke-linecap="round" opacity="0.8">
    <line x1="320" y1="68" x2="320" y2="34"/>
    <line x1="252" y1="86" x2="228" y2="58"/>
    <line x1="388" y1="86" x2="412" y2="58"/>
  </g>
  <!-- Bell base -->
  <ellipse cx="320" cy="248" rx="98" ry="22" fill="#0A3A25" opacity="0.5"/>
  <rect x="234" y="218" width="172" height="28" rx="14" fill="#1E293B" stroke="#0F172A" stroke-width="4"/>
  <!-- Bell dome -->
  <path d="M242 222 A78 78 0 0 1 398 222 Z" fill="url(#gold)" stroke="#92400E" stroke-width="5"/>
  <ellipse cx="292" cy="176" rx="18" ry="10" transform="rotate(-32 292 176)" fill="#FFFFFF" opacity="0.72"/>
  <rect x="304" y="122" width="32" height="20" rx="8" fill="#1E293B"/>
  <circle cx="320" cy="116" r="14" fill="#EF4444" stroke="#7F1D1D" stroke-width="3"/>
  ${sparkle(216, 134, 14, '#FFFFFF')}
  ${sparkle(424, 132, 16, '#FDE047')}
</svg>`);

writeSvg('covers/stuckonme.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#EEF2FF"/>
      <stop offset="100%" stop-color="#FFEAD5"/>
    </linearGradient>
    <linearGradient id="table" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#C98A55"/>
      <stop offset="100%" stop-color="#9A5B2C"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#wall)"/>
  <!-- Wooden round card table -->
  <ellipse cx="320" cy="272" rx="250" ry="74" fill="url(#table)" stroke="#6B3E1D" stroke-width="6"/>
  <ellipse cx="320" cy="264" rx="212" ry="56" fill="#2A7B5F" opacity="0.92"/>
  <!-- Small scattered cards on table -->
  <rect x="242" y="246" width="36" height="44" rx="6" transform="rotate(-12 260 268)" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="298" y="244" width="36" height="44" rx="6" transform="rotate(6 316 266)" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="358" y="248" width="36" height="44" rx="6" transform="rotate(-6 376 270)" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>

  <!-- Seat 1 (Left - Fox + Panda card) -->
  <g transform="translate(152, 166)">
    <rect x="-34" y="-114" width="68" height="72" rx="12" fill="#FFFFFF" stroke="#FF5A5F" stroke-width="4"/>
    <text x="0" y="-66" font-size="34" text-anchor="middle">🐼</text>
    <circle cx="0" cy="6" r="42" fill="#FFFFFF" stroke="#FF5A5F" stroke-width="4"/>
    <text x="0" y="22" font-size="44" text-anchor="middle">🦊</text>
  </g>
  <!-- Seat 2 (Center - Panda + Question card) -->
  <g transform="translate(320, 146)">
    <rect x="-38" y="-122" width="76" height="80" rx="14" fill="#FFF7CC" stroke="#F59E0B" stroke-width="4"/>
    <text x="0" y="-68" font-size="42" font-weight="900" fill="#D97706" text-anchor="middle">?</text>
    <circle cx="0" cy="8" r="46" fill="#FFFFFF" stroke="#2D8CFF" stroke-width="4"/>
    <text x="0" y="24" font-size="48" text-anchor="middle">🐼</text>
  </g>
  <!-- Seat 3 (Right - Frog + Pizza card) -->
  <g transform="translate(488, 166)">
    <rect x="-34" y="-114" width="68" height="72" rx="12" fill="#FFFFFF" stroke="#10B981" stroke-width="4"/>
    <text x="0" y="-66" font-size="34" text-anchor="middle">🍕</text>
    <circle cx="0" cy="6" r="42" fill="#FFFFFF" stroke="#10B981" stroke-width="4"/>
    <text x="0" y="22" font-size="44" text-anchor="middle">🐸</text>
  </g>
  ${sparkle(232, 62, 12, '#F59E0B')}
  ${sparkle(410, 56, 14, '#FF5A5F')}
</svg>`);

writeSvg('covers/drawguess.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <linearGradient id="dgbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF5D6"/>
      <stop offset="55%" stop-color="#FFE8F0"/>
      <stop offset="100%" stop-color="#E0F2FE"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#dgbg)"/>
  <circle cx="84" cy="296" r="78" fill="#FDE68A" opacity="0.45"/>
  <circle cx="566" cy="70" r="82" fill="#BAE6FD" opacity="0.5"/>
  <!-- Sketchbook canvas shadow + frame -->
  <rect x="134" y="54" width="374" height="252" rx="22" transform="rotate(-2 321 180)" fill="#CBD5E1" opacity="0.45"/>
  <rect x="128" y="46" width="374" height="252" rx="22" transform="rotate(-2 315 172)" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="5"/>
  <!-- Cute drawn cat doodle inside canvas -->
  <g transform="translate(290, 178) rotate(-2)" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-56 -38 L-64 -92 L-22 -64 Q0 -72 22 -64 L64 -92 L56 -38 Q78 24 0 56 Q-78 24 -56 -38 Z" fill="#FFF7ED" stroke="#334155" stroke-width="6"/>
    <circle cx="-24" cy="-14" r="7" fill="#334155" stroke="none"/>
    <circle cx="24" cy="-14" r="7" fill="#334155" stroke="none"/>
    <ellipse cx="-42" cy="4" rx="11" ry="6" fill="#FDA4AF" stroke="none" opacity="0.8"/>
    <ellipse cx="42" cy="4" rx="11" ry="6" fill="#FDA4AF" stroke="none" opacity="0.8"/>
    <path d="M-12 10 Q0 22 12 10" stroke="#334155" stroke-width="5"/>
    <path d="M-86 -2 H-54 M-84 14 H-54 M54 -2 H86 M54 14 H84" stroke="#64748B" stroke-width="4.5"/>
  </g>
  <!-- Thought / guess bubble -->
  <g transform="translate(462, 102)">
    <ellipse cx="0" cy="0" rx="52" ry="34" fill="#FFFFFF" stroke="#3B82F6" stroke-width="5"/>
    <circle cx="-40" cy="34" r="9" fill="#FFFFFF" stroke="#3B82F6" stroke-width="4"/>
    <text x="0" y="13" font-size="38" font-weight="900" fill="#3B82F6" text-anchor="middle">?</text>
  </g>
  <!-- Artist palette -->
  <g transform="translate(128, 258) rotate(-14)">
    <ellipse cx="0" cy="0" rx="68" ry="48" fill="#FDE68A" stroke="#92400E" stroke-width="5"/>
    <circle cx="-30" cy="-14" r="10" fill="#EF4444"/>
    <circle cx="-2" cy="-24" r="10" fill="#3B82F6"/>
    <circle cx="28" cy="-16" r="10" fill="#10B981"/>
    <circle cx="38" cy="12" r="10" fill="#A855F7"/>
    <circle cx="-22" cy="18" r="11" fill="#FFF5D6" stroke="#92400E" stroke-width="3.5"/>
  </g>
  <!-- Paintbrush -->
  <g transform="translate(486, 252) rotate(-42)">
    <rect x="-10" y="-92" width="20" height="122" rx="10" fill="#F97316" stroke="#7C2D12" stroke-width="4"/>
    <rect x="-12" y="24" width="24" height="22" rx="4" fill="#CBD5E1" stroke="#475569" stroke-width="4"/>
    <path d="M-12 46 Q0 92 12 46 Z" fill="#EC4899" stroke="#831843" stroke-width="4"/>
  </g>
  ${sparkle(96, 98, 14, '#F59E0B')}
  ${sparkle(548, 198, 12, '#FF5A5F')}
  ${sparkle(216, 40, 11, '#3B82F6')}
</svg>`);

console.log('Generated covers + 48 illustrated SVG cards in public/assets/');

/*
    Ekran görüntüsünün altına bilgi çubuğu ekler: durum rengi, komut, hedef, saat ve Sente Studio logosu.
    Çubuk görüntünün altına eklenir, sayfanın hiçbir yeri kapanmaz.
*/
const jimp = require('jimp');
const path = require('path');

const WIDTH = 1400, BAR = 56, PAD = 20;
const BLUE = 0x0068b8ff, GREEN = 0x15803dff, RED = 0xb3261eff, WHITE = 0xffffffff, LINE = 0xd8dee6ff;
const ASSETS = path.join(__dirname, '..', '..', 'assets');

let assets;     // yazı tipleri ve logo bir kez okunur
const loadAssets = () => assets || (assets = Promise.all([
    ...['badge', 'text', 'info', 'small'].map(name => jimp.loadFont(path.join(ASSETS, 'fonts', name + '.fnt'))),
    jimp.read(path.join(ASSETS, 'img', 'sente_studio.png'))
]).then(([badge, text, info, small, logo]) => ({badge, text, info, small, logo: logo.resize(jimp.AUTO, 32, jimp.RESIZE_BICUBIC)}))
    .catch(e => { assets = null; throw e; }));

// '[Failed] CLICK: //a' => {command: 'CLICK', target: '//a', failed: true}
const parse = (text) => {
    text = String(text === undefined || text === null ? '' : text).replace(/\s+/g, ' ').trim();
    if (text === 'TEST FINISHED SUCCESS') return {command: 'TEST PASSED', target: '', passed: true};
    if (text === 'TEST FAILED') return {command: 'TEST FAILED', target: '', failed: true, final: true};
    const failed = /^\[failed\]\s*/i.test(text);
    text = text.replace(/^\[failed\]\s*/i, '');
    const found = /^([A-Z][A-Z ]*[A-Z])(?:: ?(.*)| \((.*)\)|)$/.exec(text);
    if (!found) return {command: 'SCREENSHOT', target: text, failed};
    return {command: found[1], target: found[2] || found[3] || '', failed};
};

// Sığmayan metnin ortası kısaltılır: seçicinin başı da sonu da anlam taşır. Tam metin koşum logundadır.
const fit = (font, text, max) => {
    if (jimp.measureText(font, text) <= max) return text;
    let low = 0, high = text.length;
    const cut = n => text.slice(0, Math.ceil(n / 2)) + ' … ' + text.slice(text.length - Math.floor(n / 2));
    while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (jimp.measureText(font, cut(middle)) <= max) low = middle; else high = middle - 1;
    }
    return cut(low);
};

const roundedBox = (width, height, color, radius = 5) => {
    const {r, g, b} = jimp.intToRGBA(color);
    return new jimp(width, height, color).scan(0, 0, width, height, function (x, y, i) {
        const dx = Math.max(radius - x - 0.5, x + 0.5 - (width - radius), 0), dy = Math.max(radius - y - 0.5, y + 0.5 - (height - radius), 0);
        this.bitmap.data[i] = r; this.bitmap.data[i + 1] = g; this.bitmap.data[i + 2] = b;
        this.bitmap.data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, radius - Math.hypot(dx, dy) + 0.5)));
    });
};

const two = n => String(n).padStart(2, '0');
const day = d => `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`;
const clock = d => `${two(d.getHours())}:${two(d.getMinutes())}`;

/** png: ekran görüntüsü (Buffer), text: komut, name: test dosyası. Çubuklu jimp görüntüsünü döner. */
const addCaption = async (png, text, name = '', date = new Date()) => {
    const {badge, text: font, info, small, logo} = await loadAssets();
    const shot = (await jimp.read(png)).resize(WIDTH, jimp.AUTO);
    const {command, target, failed, passed, final} = parse(text);
    const color = failed ? RED : passed ? GREEN : BLUE;
    const top = shot.bitmap.height, middle = top + BAR / 2 + 1;
    const image = new jimp(WIDTH, top + BAR, WHITE);
    const print = (f, x, value) => image.print(f, x, Math.round(middle - f.common.lineHeight / 2), value);

    image.blit(shot, 0, 0).blit(new jimp(WIDTH, 1, LINE), 0, top).blit(new jimp(6, BAR, color), 0, top);

    const label = failed && !final ? command + ' FAILED' : command;
    const boxWidth = jimp.measureText(badge, label) + 24;
    image.composite(roundedBox(boxWidth, 30, color), PAD, middle - 15);
    print(badge, PAD + 12, label);

    let right = WIDTH - PAD - logo.bitmap.width;
    image.composite(logo, right, Math.round(middle - logo.bitmap.height / 2));
    image.blit(new jimp(1, 28, LINE), right -= 18, middle - 14);
    // Tarih üstte, saat altta, ikisi de sağa yaslı. Saniye daha küçüktür ve saatle aynı taban çizgisinde durur.
    right -= 18;
    const dayText = day(date), clockText = clock(date), seconds = ':' + two(date.getSeconds());
    const dayWidth = jimp.measureText(info, dayText), clockWidth = jimp.measureText(info, clockText), secondsWidth = jimp.measureText(small, seconds);
    const dayTop = top + 8, clockTop = dayTop + 19;
    image.print(info, right - dayWidth, dayTop, dayText)
        .print(info, right - secondsWidth - clockWidth, clockTop, clockText)
        .print(small, right - secondsWidth, clockTop + info.common.base - small.common.base, seconds);
    right -= Math.max(dayWidth, clockWidth + secondsWidth);

    const left = PAD + boxWidth + 16, value = target || String(name).replace(/^[\\/]+/, '');
    if (value) print(font, left, fit(font, value, right - 24 - left));
    return image;
};

module.exports = {addCaption, parse};

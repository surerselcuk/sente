const { readFileSync } = require('fs');
const path = require('path');
const JSZip = require('jszip');
const { log } = require('./logger');



// XML metnindeki özel karakterleri çözer (&amp; &lt; ...)
const decodeXml = (text) => text
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (m, code) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, '&');

// Hücre adresindeki kolon harflerini 0'dan başlayan indexe çevirir (A → 0, B → 1, AA → 26)
const columnIndex = (cellRef) => {
    let index = 0;
    for (const letter of cellRef.replace(/\d+/g, '')) index = index * 26 + (letter.charCodeAt(0) - 64);
    return index - 1;
};


/**
 * .xlsx dosyasının bir sayfasını okur. Her satır bir dizi olarak döner (ilk satır genelde başlıklar).
 * Boş hücreler '' olarak gelir. Tarih hücreleri (t="d") dosyadaki gibi ISO metin olarak döner.
 *
 * @param {string} filePath - Dosyanın tam yolu (ör. getDownloadFiles({ name: 'users.xlsx' }).fullPath)
 * @param {Object} [opt]
 * @param {number} [opt.sheet=1] - Sayfa numarası (1'den başlar)
 * @returns {Promise<string[][]>}
 */
const readXlsx = async (filePath, opt = {}) => {

    const zip = await JSZip.loadAsync(readFileSync(filePath));
    const sheetNo = opt.sheet || 1;

    const sharedStrings = [];
    const sharedFile = zip.file('xl/sharedStrings.xml');
    if (sharedFile) {
        for (const si of (await sharedFile.async('string')).match(/<si>[\s\S]*?<\/si>/g) || []) {
            sharedStrings.push(decodeXml((si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join('')));
        }
    }

    const sheetFile = zip.file(`xl/worksheets/sheet${sheetNo}.xml`);
    if (!sheetFile) throw new Error(`[readXlsx] ${sheetNo}. sayfa bulunamadı: ${filePath}`);
    const sheet = await sheetFile.async('string');

    const rows = [];
    for (const rowXml of sheet.match(/<row[^>]*>[\s\S]*?<\/row>/g) || []) {
        const row = [];
        for (const cell of rowXml.match(/<c [^>]*?(\/>|>[\s\S]*?<\/c>)/g) || []) {
            const ref = (cell.match(/ r="([A-Z]+\d+)"/) || [])[1];
            const type = (cell.match(/ t="([^"]+)"/) || [])[1];
            const rawValue = (cell.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
            const inlineText = (cell.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/) || [])[1];

            let value = '';
            if (type === 's') value = sharedStrings[Number(rawValue)] ?? '';
            else if (type === 'inlineStr') value = decodeXml(inlineText ?? '');
            else if (rawValue !== undefined) value = decodeXml(rawValue);

            const index = ref ? columnIndex(ref) : row.length;
            while (row.length < index) row.push('');
            row[index] = value;
        }
        rows.push(row);
    }

    log(`Excel okundu: ${path.basename(filePath)}, ${rows.length} satır`);
    return rows;
};



module.exports = { readXlsx };

/*
    COMPONENTS
    Yaygın UI kütüphanelerinin bileşenleri için hazır metotlar: PrimeNG (p-multiselect, p-dropdown, p-calendar, p-picklist),
    ngx-toastr bildirimleri, Monaco kod editörü ve daterangepicker.

    Varsayılan seçiciler kütüphanelerin standart class adlarına göredir (aşağıdaki `locators`). Uygulamanız farklı bir sürüm
    kullanıyorsa her metot opt.locators ile kısmen ya da tamamen ezilebilir:
        primeng.dropdown.select(xpath, 'Inactive', { locators: { option: `//li[@role='option'][@aria-label='<sente>']` } })

    Seçici içindeki <sente> yer tutucusu metot tarafından doldurulur (overrideRepo).
*/

const { log, wait_ } = require('../logger');
const { overrideRepo } = require('../core');
const { By, Key } = require('selenium-webdriver');
const { click } = require('./click');
const { write } = require('./write');
const { getText } = require('./get-text');
const { see, isVisible } = require('./locator');

const quiet = { isStepLogActive: false };



/* VARSAYILAN SEÇİCİLER
********************************************************************************************/
const locators = {

    // Açılır paneller <body> altına eklendiği için panel seçicileri sayfadaki alandan bağımsızdır.
    multiselect: {
        trigger                 : `//div[contains(@class,'p-multiselect-trigger')]`,      // <p-multiselect xpath> + trigger
        label                   : `//div[contains(@class,'p-multiselect-label')]`,        // <p-multiselect xpath> + label
        clear_icon              : `//*[contains(@class,'p-multiselect-clear-icon')]`,     // <p-multiselect xpath> + clear_icon
        filter_input            : `//div[contains(@class,'p-multiselect-panel')]//input[contains(@class,'p-multiselect-filter')]`,
        option                  : `//div[contains(@class,'p-multiselect-panel')]//li[@aria-label='<sente>']`,
        options                 : `//div[contains(@class,'p-multiselect-panel')]//li[contains(@class,'p-multiselect-item')]`,
        selected_options        : `//div[contains(@class,'p-multiselect-panel')]//li[contains(@class,'p-highlight')]`,
        select_all_checkbox     : `//div[contains(@class,'p-multiselect-panel')]//div[contains(@class,'p-multiselect-header')]//div[contains(@class,'p-checkbox-box')]`,
    },

    dropdown: {
        selected_label          : `//span[contains(@class,'p-dropdown-label')]`,          // <p-dropdown xpath> + selected_label
        option                  : `//li[contains(@class,'p-dropdown-item')][@aria-label='<sente>']`,
        option_by_text          : `//li[contains(@class,'p-dropdown-item')][normalize-space()='<sente>']`,
    },

    calendar: {
        trigger                 : `//button[contains(@class,'p-datepicker-trigger')]`,    // <p-calendar xpath> + trigger
        year_button             : `//div[contains(@class,'p-datepicker')]//button[contains(@class,'p-datepicker-year')]`,
        prev_button             : `//div[contains(@class,'p-datepicker')]//button[contains(@class,'p-datepicker-prev')]`,
        next_button             : `//div[contains(@class,'p-datepicker')]//button[contains(@class,'p-datepicker-next')]`,
        years                   : `//span[contains(@class,'p-yearpicker-year')]`,
        year                    : `//span[contains(@class,'p-yearpicker-year')][normalize-space()='<sente>']`,
        month                   : `(//span[contains(@class,'p-monthpicker-month')])[<sente>]`,      // ay numarası: dilden bağımsız
        day                     : `//div[contains(@class,'p-datepicker')]//td[not(contains(@class,'p-datepicker-other-month'))]/span[not(contains(@class,'p-disabled'))][normalize-space()='<sente>']`,
    },

    picklist: {
        source_items            : `//ul[contains(@class,'p-picklist-source')]/li`,
        target_items            : `//ul[contains(@class,'p-picklist-target')]/li`,
        source_item             : `//ul[contains(@class,'p-picklist-source')]/li[normalize-space()='<sente>']`,
        target_item             : `//ul[contains(@class,'p-picklist-target')]/li[normalize-space()='<sente>']`,
        move_to_target_button   : `//div[contains(@class,'p-picklist-transfer-buttons')]/button[.//anglerighticon]`,
        move_to_source_button   : `//div[contains(@class,'p-picklist-transfer-buttons')]/button[.//anglelefticon]`,
        move_up_button          : `//div[contains(@class,'p-picklist-target-controls')]/button[.//angleupicon]`,
    },

    toastr: {
        container               : `toast-container`,                                      // id
        message                 : `//div[@id='toast-container']//div[contains(@class,'toast-message')][contains(normalize-space(.),'<sente>')]`,
        error_message           : `//div[@id='toast-container']//div[contains(@class,'toast-error')]//div[contains(@class,'toast-message')]`,
        error_items             : `//div[@id='toast-container']//div[contains(@class,'toast-error')]//div[contains(@class,'toast-message')]//li`,
        close_button            : `//div[@id='toast-container']//button[contains(@class,'toast-close-button')]`,
    },

    monaco: {
        lines                   : `//div[contains(@class,'view-lines')]`,                 // <alan xpath> + lines
        textarea                : `//textarea`,                                           // <alan xpath> + textarea
    },

    daterangepicker: {
        range_item              : `(//div[contains(@class,'daterangepicker')]//div[@class='ranges']//li)[<sente>]`,
        apply_button            : `//div[contains(@class,'daterangepicker')]//button[contains(@class,'applyBtn')]`,
    },
};

const loc = (group, opt = {}) => ({ ...locators[group], ...(opt.locators || {}) });



/* PRIMENG
********************************************************************************************/
const primeng = { multiselect: {}, dropdown: {}, calendar: {}, picklist: {} };


/**
 * p-multiselect'te verilen seçenekleri işaretler ve paneli kapatır. Zaten seçili seçeneklere dokunulmaz
 * (tıklamak seçimi kaldırır), mevcut seçimler korunur.
 *
 * @param {string} multiselectXpath - p-multiselect elementinin xpath'i
 * @param {string|string[]} options - Seçeneklerin görünen adları
 * @param {Object} [opt] - { locators }
 * @returns {Promise<void>}
 */
primeng.multiselect.select = async (multiselectXpath, options, opt = {}) => {

    const l = loc('multiselect', opt);
    const trigger = multiselectXpath + l.trigger;
    if (!Array.isArray(options)) options = [options];

    await click(trigger, quiet);
    for (const option of options) {
        await write(l.filter_input, option, quiet);
        await wait_(0.5);
        const optionXpath = overrideRepo(l.option, [option]);
        const element = await driver.findElement(By.xpath(optionXpath));
        if (!(await element.getAttribute('class')).includes('p-highlight')) await click(optionXpath, quiet);
    }
    await click(trigger, quiet);
    await wait_(1);
    log(`Seçildi: ${options.join(', ')}`);
};


/**
 * p-multiselect'te önceki seçimleri x ikonu ile kaldırır ve sadece verilen değeri seçer (ör. tablo kolon filtresi).
 * Değer listede yoksa hiçbir şey seçmeden false döner.
 *
 * @param {string} multiselectXpath
 * @param {string} value
 * @param {Object} [opt] - { locators }
 * @returns {Promise<boolean>} Değer listede bulunduysa true
 */
primeng.multiselect.selectOnly = async (multiselectXpath, value, opt = {}) => {

    const l = loc('multiselect', opt);
    const trigger = multiselectXpath + l.trigger;
    const optionXpath = overrideRepo(l.option, [value]);

    const clearIcon = multiselectXpath + l.clear_icon;
    if (await isVisible(clearIcon)) { await click(clearIcon, quiet); await wait_(1); }

    await click(trigger, quiet);
    await write(l.filter_input, value, quiet);
    await wait_(1);
    const found = (await driver.findElements(By.xpath(optionXpath))).length > 0;
    if (found) await click(optionXpath, quiet);
    await click(trigger, quiet);
    await wait_(1);

    log(`Seçim: "${value}" ${found ? 'seçildi' : 'listede bulunamadı'}`);
    return found;
};


/**
 * p-multiselect'te panelin üstündeki kutu ile tüm seçenekleri seçer ve paneli kapatır.
 *
 * @param {string} multiselectXpath
 * @param {Object} [opt] - { locators }
 * @returns {Promise<number>} Seçilen seçenek sayısı
 */
primeng.multiselect.selectAll = async (multiselectXpath, opt = {}) => {

    const l = loc('multiselect', opt);
    const trigger = multiselectXpath + l.trigger;

    await click(trigger, quiet);
    await click(l.select_all_checkbox, quiet);
    await wait_(1);
    const total = (await driver.findElements(By.xpath(l.options))).length;
    const selected = (await driver.findElements(By.xpath(l.selected_options))).length;
    if (total === 0 || selected !== total) throw new Error(`[primeng.multiselect.selectAll] Tümü seçilemedi: ${selected}/${total}`);
    await click(trigger, quiet);
    await wait_(1);
    log(`Tüm seçenekler seçildi: ${selected}`);
    return selected;
};


/**
 * p-multiselect'te seçili değerlerin gösterildiği etiketi döner.
 *
 * @param {string} multiselectXpath
 * @param {Object} [opt] - { locators }
 * @returns {Promise<string>}
 */
primeng.multiselect.getLabel = async (multiselectXpath, opt = {}) => {
    return (await getText(multiselectXpath + loc('multiselect', opt).label, quiet)).trim();
};


/**
 * p-dropdown'da seçili değeri döner.
 *
 * @param {string} dropdownXpath
 * @param {Object} [opt] - { locators }
 * @returns {Promise<string>}
 */
primeng.dropdown.getValue = async (dropdownXpath, opt = {}) => {
    return (await getText(dropdownXpath + loc('dropdown', opt).selected_label, quiet)).trim();
};


/**
 * p-dropdown'dan seçenek seçer ve seçildiğini doğrular. Seçenek aria-label'a göre, bulunamazsa görünen metne göre aranır.
 *
 * @param {string} dropdownXpath
 * @param {string} option - Seçeneğin görünen adı
 * @param {Object} [opt] - { locators }
 * @returns {Promise<void>}
 */
primeng.dropdown.select = async (dropdownXpath, option, opt = {}) => {

    const l = loc('dropdown', opt);
    await click(dropdownXpath, quiet);
    await wait_(0.5);
    const byLabel = overrideRepo(l.option, [option]);
    const optionXpath = (await driver.findElements(By.xpath(byLabel))).length ? byLabel : overrideRepo(l.option_by_text, [option]);
    await click(optionXpath, quiet);

    const selected = await primeng.dropdown.getValue(dropdownXpath, opt);
    if (selected !== option) throw new Error(`[primeng.dropdown.select] "${option}" seçilemedi, seçili değer: "${selected}"`);
    log(`Seçildi: ${option}`);
};


/**
 * p-calendar'dan tarih seçer: yıl > ay > gün. Seçilemeyen (p-disabled, ör. geçmiş) tarihte hata fırlatır.
 *
 * @param {string} calendarXpath - p-calendar elementinin xpath'i
 * @param {string} date - 'YYYY/MM/DD'
 * @param {Object} [opt] - { locators }
 * @returns {Promise<void>}
 */
primeng.calendar.selectDate = async (calendarXpath, date, opt = {}) => {

    const l = loc('calendar', opt);
    const [year, month, day] = String(date).split('/').map(Number);
    if (!year || !month || !day) throw new Error(`[primeng.calendar.selectDate] Tarih formatı hatalı: "${date}". Beklenen: YYYY/MM/DD`);

    await click(calendarXpath + l.trigger, quiet);

    await click(l.year_button, quiet);
    const yearXpath = overrideRepo(l.year, [year]);
    for (let i = 0; i < 20 && !(await isVisible(yearXpath)); i++) {
        const firstYearOnScreen = Number(await getText(`(${l.years})[1]`, quiet));
        await click(year < firstYearOnScreen ? l.prev_button : l.next_button, quiet);
    }
    await click(yearXpath, quiet);

    await click(overrideRepo(l.month, [month]), quiet);
    const dayXpath = overrideRepo(l.day, [day]);
    if (!(await isVisible(dayXpath))) throw new Error(`[primeng.calendar.selectDate] "${date}" tarihi takvimde seçilemiyor (kapalı tarih olabilir).`);
    await click(dayXpath, quiet);
    log(`Takvimden seçildi: ${date}`);
};


/**
 * Açık p-picklist'in hedef listesini (sağ taraf) verilen öğeler ve sıra ile düzenler: istenmeyenler sola taşınır,
 * eksikler sağa eklenir, yukarı ok ile sıralanır. Kaydetmez.
 *
 * @param {string[]} items - Hedef listede olması istenen öğeler, istenen sırada
 * @param {Object} [opt] - { locators }
 * @returns {Promise<void>}
 */
primeng.picklist.arrange = async (items, opt = {}) => {

    const l = loc('picklist', opt);
    const getTarget = () => getText(l.target_items, { ...quiet, all: true });

    const selectOnly = async (listXpath, itemXpath) => {
        for (const item of await driver.findElements(By.xpath(listXpath))) {
            if ((await item.getAttribute('aria-selected')) === 'true') await item.click();
        }
        await click(itemXpath, quiet);
        if ((await driver.findElement(By.xpath(itemXpath)).getAttribute('aria-selected')) !== 'true') throw new Error(`[primeng.picklist.arrange] Öğe seçilemedi: ${itemXpath}`);
    };

    for (const item of await getTarget()) {
        if (items.includes(item)) continue;
        await selectOnly(l.target_items, overrideRepo(l.target_item, [item]));
        await click(l.move_to_source_button, quiet);
    }
    for (const item of items) {
        if ((await getTarget()).includes(item)) continue;
        await selectOnly(l.source_items, overrideRepo(l.source_item, [item]));
        await click(l.move_to_target_button, quiet);
    }
    for (let index = 0; index < items.length; index++) {
        let current = (await getTarget()).indexOf(items[index]);
        if (current === index) continue;
        await selectOnly(l.target_items, overrideRepo(l.target_item, [items[index]]));
        for (let guard = 0; current > index && guard < 50; guard++) {
            await click(l.move_up_button, quiet);
            current = (await getTarget()).indexOf(items[index]);
        }
    }

    const result = await getTarget();
    if (JSON.stringify(result) !== JSON.stringify(items)) throw new Error(`[primeng.picklist.arrange] Liste düzenlenemedi! Beklenen: ${JSON.stringify(items)}, Görülen: ${JSON.stringify(result)}`);
    log(`Picklist: ${result.join(', ')}`);
};



/* NGX-TOASTR
********************************************************************************************/
const toastr = {};


/**
 * Verilen metni içeren bildirimi bekler ve mesaj metnini döner. Bildirim kayarak girerken metni bir süre boş
 * gelebildiği için metin dolana kadar beklenir.
 *
 * @param {string} text - Beklenen mesaj ya da bir kısmı
 * @param {Object} [opt]
 * @param {number} [opt.timeout=20] - Saniye
 * @param {Object} [opt.locators]
 * @returns {Promise<string>}
 */
toastr.getMessage = async (text, opt = {}) => {

    const l = loc('toastr', opt);
    const timeout = opt.timeout || 20;
    const xpath = overrideRepo(l.message, [text]);
    for (let i = 0; i < timeout * 2; i++) {
        for (const element of await driver.findElements(By.xpath(xpath))) {
            const message = (await driver.executeScript('return arguments[0].textContent;', element) || '').trim();
            if (message) { log(`Bildirim: "${message}"`); return message; }
        }
        await wait_(0.5);
    }
    const visible = await driver.executeScript(`const t = document.getElementById(arguments[0]); return t ? t.textContent.trim() : '';`, l.container);
    throw new Error(`[toastr.getMessage] "${text}" bildirimi ${timeout} sn içinde görünmedi. Ekrandaki bildirim: "${visible || 'yok'}"`);
};


/**
 * Hata bildirimini (toast-error) okur: ilk satır başlık, liste öğeleri ayrı satırlar.
 *
 * @param {Object} [opt]
 * @param {number} [opt.timeout=10] - Saniye
 * @param {Object} [opt.locators]
 * @returns {Promise<{title: string, items: string[]}>}
 */
toastr.getError = async (opt = {}) => {

    const l = loc('toastr', opt);
    const fullText = await getText(l.error_message, { ...quiet, timeout: opt.timeout || 10 });
    const items = await getText(l.error_items, { ...quiet, all: true });
    const title = fullText.split('\n')[0].trim();
    log(`Hata bildirimi: ${title} ${items.map(i => `\n    - ${i}`).join('')}`);
    return { title, items };
};


/**
 * Açık tüm bildirimleri x butonuyla kapatır. Bildirim yoksa bir şey yapmaz.
 *
 * @param {Object} [opt] - { locators }
 * @returns {Promise<void>}
 */
toastr.closeAll = async (opt = {}) => {
    const buttons = await driver.findElements(By.xpath(loc('toastr', opt).close_button));
    for (const button of buttons) {
        try { await button.click(); } catch (e) { /* bildirim bu arada kapanmış olabilir */ }
    }
    if (buttons.length) await wait_(1);
};



/* MONACO EDITOR
********************************************************************************************/
const monaco = {};


/**
 * Monaco kod editörüne metin yazar; mevcut içerik silinir. Yazılan metin doğrulanır.
 *
 * @param {string} fieldXpath - Editörü içeren alanın xpath'i
 * @param {string} text
 * @param {Object} [opt] - { locators }
 * @returns {Promise<void>}
 */
monaco.type = async (fieldXpath, text, opt = {}) => {

    const l = loc('monaco', opt);
    const linesXpath = fieldXpath + l.lines;
    await click(linesXpath, quiet);
    const textarea = await driver.findElement(By.xpath(fieldXpath + l.textarea));
    await textarea.sendKeys(Key.chord(Key.CONTROL, 'a'), Key.DELETE);
    await textarea.sendKeys(text);
    await wait_(0.5);
    const typed = (await driver.executeScript('return arguments[0].innerText', await driver.findElement(By.xpath(linesXpath)))).replace(/\s+/g, ' ').trim();
    if (typed !== text.replace(/\s+/g, ' ').trim()) throw new Error(`[monaco.type] Editöre yazılan metin beklenenden farklı: "${typed}"`);
    log(`Editöre yazıldı: ${text}`);
};



/* DATERANGEPICKER
********************************************************************************************/
const daterangepicker = {};


/**
 * Tarih aralığı seçicide hazır aralıklardan birini sırasıyla seçer (metinler dile göre değiştiği için) ve onaylar.
 *
 * @param {string} toggleXpath - Seçiciyi açan alan/buton
 * @param {number} rangeIndex - Hazır aralığın sırası (1'den başlar)
 * @param {Object} [opt] - { locators }
 * @returns {Promise<string>} Seçilen aralığın metni
 */
daterangepicker.selectRange = async (toggleXpath, rangeIndex, opt = {}) => {

    const l = loc('daterangepicker', opt);
    await click(toggleXpath, quiet);
    await see(l.apply_button, { ...quiet, timeout: 10 });

    const range = overrideRepo(l.range_item, [rangeIndex]);
    const rangeText = (await getText(range, quiet)).trim();
    await click(range, quiet);
    // Bazı aralıklar seçilince panel hemen kapanıyor; açık kaldıysa onaylanır
    if (await isVisible(l.apply_button)) await click(l.apply_button, quiet);
    await wait_(1);
    log(`Tarih aralığı seçildi: ${rangeText}`);
    return rangeText;
};



module.exports = { primeng, toastr, monaco, daterangepicker, componentLocators: locators };

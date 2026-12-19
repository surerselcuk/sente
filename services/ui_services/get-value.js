const {log, now} = require('../logger');

const Promise = require('bluebird');
const {locator} = require('./locator')
const { By } = require('selenium-webdriver');
const core = require('./driver');

const colors = require('chalk');
const figures = require('figures');

module.exports = {};


const FORM_TAGS = ['input', 'textarea', 'select'];

/**
 * Bulunan element input/textarea/select değilse (ör. PrimeNG p-inputNumber, p-calendar sarmalayıcısı)
 * içindeki ilk input/textarea/select elementine iner. Yoksa elementin kendisini döner.
 */
const resolveFormElement = async (element) => {
    const tag = (await element.getTagName()).toLowerCase();
    if (FORM_TAGS.includes(tag)) return element;
    const inner = await element.findElements(By.xpath('.//input[not(@type="hidden")] | .//textarea | .//select'));
    return inner.length ? inner[0] : element;
}

/**
 * Form elementinin (input, textarea, select) güncel değerini (value property) döner.
 * getText() input değerini döndürmez: input'un metin node'u yoktur, değer value property'sindedir.
 * Locator bir sarmalayıcıyı gösteriyorsa (ör. PrimeNG p-inputNumber) içindeki input'un değeri okunur.
 *
 * @param {string} search - Locator (varsayılan xpath)
 * @param {Object} [opt]
 * @param {number} [opt.timeout=senteConfig.uiClassTimeout] - Saniye
 * @param {string} [opt.type='xpath']
 * @param {boolean} [opt.isStepLogActive=true]
 * @param {boolean} [opt.all=false] - true ise locator'a uyan TÜM elementlerin değerlerini dizi olarak döner.
 *                                    Hiç element yoksa boş dizi döner, beklemez.
 * @returns {Promise<string|string[]>}
 */
let getValue = async (search, opt = {}) => {

    if (opt.all === true) {
        if(!opt.type) opt.type = 'xpath'
        log.uiCommand('GET VALUE (ALL)', search)
        const values = [];
        for (const element of await driver.findElements(By[opt.type](search))) {
            values.push((await (await resolveFormElement(element)).getAttribute('value')) ?? '');
        }
        if(opt.isStepLogActive !== false) global.steps.push({description: colors.cyan.bold(`[GET VALUE]${figures.play} `) + search , status: 'Passed'})
        return values;
    }

    // set default
    if(!opt.timeout) opt.timeout = senteConfig.uiClassTimeout;
    if(!opt.type) opt.type = 'xpath'
    if (opt.isStepLogActive === undefined) opt.isStepLogActive = true;

    opt.search = search

    return new Promise (async (resolve,reject)=>{
        try {

            log.uiCommand('GET VALUE', opt.search)

            let element = await resolveFormElement(await locator(opt));
            let value = (await element.getAttribute('value')) ?? '';

            if(opt.isStepLogActive === true) global.steps.push({description: colors.cyan.bold(`[GET VALUE]${figures.play} `) + opt.search , status: 'Passed'})

            console.log('[' + now() + ']             ' + colors.green.bold(` ${figures.tick}  `) + 'Value: ' + colors.green.bold(value))

            resolve(value);

        }
        catch (e) {

            core.takeScreenshot('[Failed] GET VALUE: ' + opt.search).catch(e =>  log.warn(e,'takeScreenshot'))
            log.error(e,`GET VALUE [${opt.search}]`);
            if(opt.isStepLogActive === true) global.steps.push({description: colors.cyan.bold(`[GET VALUE]${figures.play} `) + opt.search , status: 'Failed'})
            reject(e);
        }
    }).timeout((opt.timeout+1)*1000,`[Timeout] [GET VALUE: ${opt.search}]`)

}

// getValue.id, getValue.css ... (getText ile aynı alt metotlar)
['xpath', 'className', 'css', 'id', 'name', 'linkText', 'partialLinkText', 'text', 'partialText', 'tagName'].forEach(type => {
    getValue[type] = (search, opt = {}) => getValue(search, { ...opt, type });
});


module.exports.getValue = getValue;


const {log,wait_,wait, now} = require('../logger');

const Promise = require('bluebird');
const {locator} = require('./locator')
const { By } = require('selenium-webdriver');
const core = require('./driver');

const colors = require('chalk');
const figures = require('figures');
const { stat } = require('fs');

module.exports = {};





/**
 * Elementin görünen metnini döner.
 *
 * @param {string} search - Locator (varsayılan xpath)
 * @param {Object} [opt]
 * @param {number} [opt.timeout=senteConfig.uiClassTimeout] - Saniye
 * @param {string} [opt.type='xpath']
 * @param {boolean} [opt.isStepLogActive=true]
 * @param {boolean} [opt.all=false] - true ise locator'a uyan TÜM elementlerin metinlerini (trim edilmiş) dizi olarak döner
 *                                    (ör. tablo kolon başlıkları). Hiç element yoksa boş dizi döner, beklemez.
 * @returns {Promise<string|string[]>}
 */
let getText = async (search, opt = {}) => {

    if (opt.all === true) {
        if(!opt.type) opt.type = 'xpath'
        log.uiCommand('GET TEXT (ALL)', search)
        const texts = [];
        for (const element of await driver.findElements(By[opt.type](search))) texts.push((await element.getText()).trim());
        if(opt.isStepLogActive !== false) global.steps.push({description: colors.cyan.bold(`[GET TEXT]${figures.play} `) + search , status: 'Passed'})
        return texts;
    }

    // set default
    if(!opt.timeout) opt.timeout = senteConfig.uiClassTimeout;
    if(!opt.type) opt.type = 'xpath'
    if (opt.isStepLogActive === undefined) opt.isStepLogActive = true;

    opt.search = search
    

    return new Promise (async (resolve,reject)=>{        
        try {

            log.uiCommand('GET TEXT', opt.search)
            
            let element = await locator(opt)
            let text = await element.getText();                    

            if(opt.isStepLogActive === true) global.steps.push({description: colors.cyan.bold(`[GET TEXT]${figures.play} `) + opt.search , status: 'Passed'})
            
            console.log('[' + now() + ']             ' + colors.green.bold(` ${figures.tick}  `) + 'Text: ' + colors.green.bold(text))
            

            resolve(text);

        }
        catch (e) {

            core.takeScreenshot('[Failed] GET TEXT: ' + opt.search).catch(e =>  log.warn(e,'takeScreenshot'))            
            log.error(e,`GET TEXT [${opt.search}]`);
            if(opt.isStepLogActive === true) global.steps.push({description: colors.cyan.bold(`[GET TEXT]${figures.play} `) + opt.search , status: 'Failed'})
            reject(e);
        }
    }).timeout((opt.timeout+1)*1000,`[Timeout] [GET TEXT: ${opt.search}]`)


}

getText.xpath = async (search, opt = {}) => {

    opt.type = 'xpath'
    const _ = await getText(search, opt);    
    return await Promise.resolve(_);


}

getText.className = async (search, opt = {}) => {

    opt.type = 'className'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}


getText.css = async (search, opt = {}) => {

    opt.type = 'css'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}

getText.id = async (search, opt = {}) => {

    opt.type = 'id'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}

getText.name = async (search, opt = {}) => {

    opt.type = 'name'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}

getText.linkText = async (search, opt = {}) => {

    opt.type = 'linkText'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}

getText.partialLinkText = async (search, opt = {}) => {

    opt.type = 'partialLinkText'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}

getText.text = async (search, opt = {}) => {

    opt.type = 'text'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}

getText.partialText = async (search, opt = {}) => {

    opt.type = 'partialText'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}

getText.tagName = async (search, opt = {}) => {

    opt.type = 'tagName'
    const _ = await getText(search, opt);
    return await Promise.resolve(_);


}






module.exports.getText = getText;




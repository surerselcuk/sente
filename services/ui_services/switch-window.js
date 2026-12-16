
const {log,wait_,wait} = require('../logger');
const core = require('./driver');
const Promise = require('bluebird');
const colors = require('chalk');
const figures = require('figures');



let switchToWindow = {};

let goWindow = async(orderNo) => {
    let window = [];

    await driver.getAllWindowHandles().then(async d => {
        if (orderNo === 'last') {
            await driver.switchTo().window(d[(d.length - 1)]);
            await window.push(d[orderNo]);
        } else {
            await driver.switchTo().window(d[orderNo]);
            await window.push(d[(d.length - 1)]);

        }
    });

    await driver.sleep(2000);
    await driver.getTitle().then(d => window.push(d));
    return window;
};

/**
 * Başka bir tarayıcı penceresine/sekmesine geçer.
 *
 * @param {Object} opt
 * @param {string}  [opt.winName]        - Geçilecek pencerenin başlığı (opt.last verilmediyse zorunlu)
 * @param {boolean} [opt.contains=false] - true ise başlık winName'i içeren pencereye geçer
 * @param {boolean} [opt.last=false]     - true ise en son açılan sekmeye geçer. Yeni sekme henüz açılmadıysa
 *                                         (son sekme şu anki sekmeyse) açılana kadar opt.timeout boyunca bekler.
 * @param {number}  [opt.timeout=senteConfig.uiClassTimeout] - Saniye
 * @param {boolean} [opt.isStepLogActive=true]
 * @returns {Promise<true>}
 */
switchToWindow.switchToWindow = async (opt = {}) => {

    if (opt.last === true) return switchToLastWindow(opt);

    if (!opt.winName || opt.winName.trim() === '') {
        throw new Error('switchToWindow: winName (ya da last: true) is required');
    }

    // set default
    if(!opt.timeout) opt.timeout = senteConfig.uiClassTimeout;
    if( opt.contains || opt.contains === 'true' ) opt.contains = true; else false;
    if (opt.isStepLogActive === undefined) opt.isStepLogActive = true;




    return new Promise (async (resolve,reject)=>{        
        try {


            log.uiCommand('SWITCH TO WINDOW', `Window Name: ${opt.winName}`)

            let i;
            let w = [];
            do {
                winName = "";
                w = [];


                await driver.getAllWindowHandles().then(d => w = d);

                for (i = 0; i < w.length; i++) {
                    await goWindow(i).then((d) => {
                        winName = d[1];
                    });
                    if (winName === opt.winName) i = 100;
                    if( (opt.contains === false && winName === opt.winName) || (opt.contains === true && winName.indexOf(opt.winName) > -1)) i = 100;
                }

            }
            while ((opt.contains === false && winName !== opt.winName) || (opt.contains === true && winName.indexOf(opt.winName) === -1));


            await wait_(1);
            await core.takeScreenshot(`SWITCH TO WINDOW (Window Name: ${opt.winName}})`).catch(e =>  log.warn(e,'takeScreenshot'))
            if(opt.isStepLogActive === true) global.steps.push({description: colors.cyan.bold(`[SWITCH TO WINDOW]${figures.play} `) + ` Window Name: ${opt.winName}`, status: 'Passed'})

            resolve(true);
        



        }
        catch (e) {
            core.takeScreenshot('[Failed] SCROLL').catch(e =>  log.warn(e,'takeScreenshot'))                
            log.error(e,`SCROLL ERROR`);
            if(opt.isStepLogActive === true) global.steps.push({description: colors.cyan.bold(`[SWITCH TO WINDOW]${figures.play} `) + ` Window Name: ${opt.winName}`, status: 'Failed'})

            reject(e);
        }
    }).timeout((opt.timeout+2)*1000,`[Timeout] [switchToWindow]`)


}



// En son açılan sekmeye geçer; yeni sekme açılmadıysa açılmasını bekler
let switchToLastWindow = async (opt) => {

    if(!opt.timeout) opt.timeout = senteConfig.uiClassTimeout;
    if (opt.isStepLogActive === undefined) opt.isStepLogActive = true;

    log.uiCommand('SWITCH TO WINDOW', 'Last opened window')

    const current = await driver.getWindowHandle();
    let handles = await driver.getAllWindowHandles();
    for (let i = 0; i < opt.timeout * 2 && handles[handles.length - 1] === current; i++) {
        await wait_(0.5);
        handles = await driver.getAllWindowHandles();
    }

    const step = colors.cyan.bold(`[SWITCH TO WINDOW]${figures.play} `) + ' Last opened window';
    if (handles[handles.length - 1] === current) {
        if(opt.isStepLogActive === true) global.steps.push({description: step, status: 'Failed'})
        throw new Error(`[switchToWindow] ${opt.timeout} sn içinde yeni sekme açılmadı.`);
    }

    await driver.switchTo().window(handles[handles.length - 1]);
    await core.takeScreenshot('SWITCH TO WINDOW (Last opened window)').catch(e =>  log.warn(e,'takeScreenshot'))
    if(opt.isStepLogActive === true) global.steps.push({description: step, status: 'Passed'})
    log(`Yeni sekmeye geçildi: ${await driver.getCurrentUrl()}`);
    return true;

};


module.exports = switchToWindow;

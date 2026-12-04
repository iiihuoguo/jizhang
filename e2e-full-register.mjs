import puppeteer from 'puppeteer-core';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  let browser;
  try {
    browser = await puppeteer.connect({
      browserURL: 'http://localhost:9222',
      defaultViewport: null,
    });
    console.log('[PASS] Connected to Chrome');
    
    const page = (await browser.pages())[0];
    await page.goto('about:blank');
    await sleep(500);
    
    // Use a fresh unique username
    const uniqueSuffix = Date.now();
    const username = `e2e_${uniqueSuffix}`;
    const email = `e2e_${uniqueSuffix}@test.com`;
    const password = '123456';
    
    console.log(`\n=== FULL REGISTER FLOW ===`);
    console.log(`Username: ${username}`);
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    
    // Navigate to register
    await page.goto('http://localhost:5173/register', { waitUntil: 'domcontentloaded' });
    await sleep(3000);
    console.log(`[1] Navigated to register: ${page.url()}`);
    
    // Fill form
    await page.evaluate((textVal, emailVal, pwVal) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const textInput = document.querySelector('input[type="text"]');
      const emailInput = document.querySelector('input[type="email"]');
      const pws = document.querySelectorAll('input[type="password"]');
      
      setter.call(textInput, textVal);
      textInput.dispatchEvent(new Event('input', { bubbles: true }));
      
      setter.call(emailInput, emailVal);
      emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      
      setter.call(pws[0], pwVal);
      pws[0].dispatchEvent(new Event('input', { bubbles: true }));
      
      setter.call(pws[1], pwVal);
      pws[1].dispatchEvent(new Event('input', { bubbles: true }));
    }, username, email, password);
    
    console.log('[2] Form filled');
    await page.screenshot({ path: 'e2e-full-01-filled.png' });
    
    // Submit
    await page.evaluate(() => {
      const btn = document.querySelector('button[type="submit"]');
      btn.click();
    });
    
    await sleep(5000);
    await page.screenshot({ path: 'e2e-full-02-result.png' });
    
    const afterUrl = page.url();
    const afterText = await page.evaluate(() => document.body.innerText.substring(0, 600));
    console.log(`[3] After submit URL: ${afterUrl}`);
    console.log(`[3] After submit text: ${afterText.substring(0, 300)}`);
    
    // Check result
    let regPassed = false;
    if (afterUrl.includes('/dashboard')) {
      console.log('[PASS] REGISTER SUCCESS - Redirected to dashboard (auto-login)');
      regPassed = true;
    } else if (afterUrl.includes('/login')) {
      console.log('[PASS] REGISTER SUCCESS - Redirected to login page');
      regPassed = true;
    } else if (afterText.includes('已存在')) {
      console.log('[FAIL] REGISTER FAILED - User already exists');
    } else {
      console.log('[INFO] Checking more carefully...');
      await sleep(3000);
      const retryUrl = page.url();
      if (retryUrl.includes('/dashboard') || retryUrl.includes('/login')) {
        console.log(`[PASS] REGISTER SUCCESS (delayed) - URL changed to: ${retryUrl}`);
        regPassed = true;
      }
    }
    
    // Now verify dashboard content (either from auto-login or manual login)
    let dashUrl = afterUrl;
    
    if (!dashUrl.includes('/dashboard') && !dashUrl.includes('/login')) {
      // Try login with the new user in case register worked but no redirect
      console.log('[INFO] Trying direct login...');
      await page.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' });
      await sleep(2000);
      
      await page.evaluate((u, p) => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const uInput = document.querySelector('input[type="text"], input:not([type])');
        const pInput = document.querySelector('input[type="password"]');
        setter.call(uInput, u);
        uInput.dispatchEvent(new Event('input', { bubbles: true }));
        setter.call(pInput, p);
        pInput.dispatchEvent(new Event('input', { bubbles: true }));
      }, username, password);
      
      await sleep(500);
      await page.evaluate(() => document.querySelector('button[type="submit"]').click());
      await sleep(4000);
      dashUrl = page.url();
    }
    
    // Final dashboard check
    await sleep(2000);
    const finalUrl = page.url();
    const dash = await page.evaluate(() => {
      const t = document.body.innerText;
      return {
        url: window.location.href,
        hasSidebar: !!document.querySelector('aside, [class*="sidebar" i]'),
        svgs: document.querySelectorAll('svg').length,
        text: t.substring(0, 1000),
        hasDashTitle: t.includes('仪表盘') || t.includes('Dashboard'),
        hasTotal: t.includes('总支出') || t.includes('Total'),
        hasMonthly: t.includes('本月'),
      };
    });
    
    console.log(`\n========== COMPLETE RESULTS ==========`);
    console.log(`Step 1 - Register:      ${regPassed ? 'PASS' : 'FAIL'}`);
    console.log(`Step 2 - Final URL:     ${finalUrl.includes('/dashboard') ? 'PASS' : 'FAIL'} (${finalUrl})`);
    console.log(`Step 3 - Dashboard UI:  ${dash.hasSidebar ? 'PASS' : 'FAIL'} (sidebar=${dash.hasSidebar}, svgs=${dash.svgs})`);
    console.log(`Step 4 - Content:       ${(dash.hasTotal || dash.hasMonthly) ? 'PASS' : 'FAIL'} (总支出=${dash.hasTotal}, 本月=${dash.hasMonthly})`);
    console.log(`\nPreview: ${dash.text.substring(0, 300)}`);
    
    const allPass = regPassed && finalUrl.includes('/dashboard') && dash.hasSidebar;
    console.log(`\nOVERALL: ${allPass ? 'ALL PASS' : 'SOME FAILED'}`);
    console.log(`======================================`);
    
    await page.screenshot({ path: 'e2e-full-03-final.png', fullPage: true });

  } catch (error) {
    console.error('ERROR:', error.message);
  }
})();

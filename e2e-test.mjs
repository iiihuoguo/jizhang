import puppeteer from 'puppeteer-core';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function setInputValue(page, selector, value) {
  await page.evaluate((sel, val) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`Element not found: ${sel}`);
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    nativeSetter.call(el, val);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, selector, value);
}

(async () => {
  let browser;
  try {
    browser = await puppeteer.connect({
      browserURL: 'http://localhost:9222',
      defaultViewport: null,
    });
    console.log('[PASS] Connected to Chrome');

    const pages = await browser.pages();
    const page = pages[0] || await browser.newPage();

    // ========== STEP 1: Register ==========
    console.log('\n=== STEP 1: Register ===');
    await page.goto('http://localhost:5173/register', { waitUntil: 'domcontentloaded' });
    await sleep(3000);
    console.log(`[INFO] URL: ${page.url()}`);
    
    // Get initial form info
    const formInfo = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input'));
      return {
        inputs: inputs.map(i => ({ type: i.type, placeholder: i.placeholder, className: i.className })),
        buttons: Array.from(document.querySelectorAll('button')).map(b => b.innerText.trim()),
      };
    });
    console.log(`[INFO] Inputs: ${JSON.stringify(formInfo.inputs)}`);
    
    // Fill form using evaluate (reliable for React)
    await setInputValue(page, 'input[type="text"]', 'endtoendtest');
    await sleep(300);
    await setInputValue(page, 'input[type="email"]', 'e2e@test.com');
    await sleep(300);
    
    // First password field
    const pwInputs = await page.$$('input[type="password"]');
    console.log(`[INFO] Found ${pwInputs.length} password inputs`);
    
    await page.evaluate(() => {
      const pws = document.querySelectorAll('input[type="password"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(pws[0], '123456');
      pws[0].dispatchEvent(new Event('input', { bubbles: true }));
      pws[0].dispatchEvent(new Event('change', { bubbles: true }));
      setter.call(pws[1], '123456');
      pws[1].dispatchEvent(new Event('input', { bubbles: true }));
      pws[1].dispatchEvent(new Event('change', { bubbles: true }));
    });
    
    console.log('[PASS] Form filled');
    await page.screenshot({ path: 'e2e-02-form.png' });
    
    // Verify values were set
    const values = await page.evaluate(() => {
      const inputs = document.querySelectorAll('input');
      return Array.from(inputs).map(i => i.value);
    });
    console.log(`[INFO] Input values: ${JSON.stringify(values)}`);

    // Click submit button
    await page.evaluate(() => {
      const btn = document.querySelector('button[type="submit"]');
      btn.click();
    });
    
    await sleep(5000);
    await page.screenshot({ path: 'e2e-03-result.png' });
    
    const afterRegUrl = page.url();
    const afterRegText = await page.evaluate(() => document.body.innerText.substring(0, 800));
    console.log(`[INFO] After register URL: ${afterRegUrl}`);
    console.log(`[INFO] Page text: ${afterRegText.substring(0, 300)}`);

    // ========== STEP 2: Check result & Login ==========
    let onDashboard = afterRegUrl.includes('/dashboard');
    
    if (onDashboard) {
      console.log('[PASS] Step 1+2: Registered and auto-landed on dashboard!');
    } else {
      // Check if user exists or other error
      if (afterRegText.includes('已存在') || afterRegText.includes('已被')) {
        console.log('[WARN] User already exists, going to login');
      } else if (afterRegUrl.includes('/login')) {
        console.log('[PASS] Redirected to login page');
      } else {
        console.log(`[WARN] Unexpected state. Trying login anyway...`);
      }
      
      // Navigate to login
      await page.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' });
      await sleep(3000);
      console.log(`[INFO] Login page URL: ${page.url()}`);
      
      // Fill login form
      await setInputValue(page, 'input[type="text"], input:not([type])', 'endtoendtest');
      await sleep(300);
      
      await page.evaluate(() => {
        const pw = document.querySelector('input[type="password"]');
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(pw, '123456');
        pw.dispatchEvent(new Event('input', { bubbles: true }));
      });
      
      console.log('[PASS] Login form filled');
      await page.screenshot({ path: 'e2e-05-login-filled.png' });
      
      // Submit login
      await page.evaluate(() => {
        const btn = document.querySelector('button[type="submit"]');
        if (btn) btn.click();
        else document.querySelector('form').submit();
      });
      
      await sleep(5000);
      await page.screenshot({ path: 'e2e-06-after-login.png' });
      
      const loginUrl = page.url();
      const loginText = await page.evaluate(() => document.body.innerText.substring(0, 500));
      console.log(`[INFO] After login URL: ${loginUrl}`);
      console.log(`[INFO] After login text: ${loginText.substring(0, 300)}`);
      
      onDashboard = loginUrl.includes('/dashboard');
    }

    // ========== STEP 3: Verify Dashboard ==========
    await sleep(2000);
    const finalUrl = page.url();
    console.log(`\n=== STEP 3: Dashboard Verification ===`);
    console.log(`[INFO] Final URL: ${finalUrl}`);
    
    const dashData = await page.evaluate(() => {
      const bodyText = document.body.innerText;
      return {
        url: window.location.href,
        hasTotalSpending: bodyText.includes('总消费') || bodyText.includes('Total'),
        hasMonthly: bodyText.includes('本月') || bodyText.includes('Monthly'),
        hasChart: !!document.querySelector('.recharts-wrapper, .recharts-surface'),
        svgCount: document.querySelectorAll('svg').length,
        textSample: bodyText.substring(0, 800),
        hasSidebar: !!document.querySelector('aside, [class*="sidebar" i]'),
      };
    });
    
    console.log(`[INFO] Content sample: ${dashData.textSample.substring(0, 400)}`);
    console.log(`[INFO] Checks: chart=${dashData.hasChart}, svgs=${dashData.svgCount}, sidebar=${dashData.hasSidebar}`);
    
    const results = {
      route: finalUrl.includes('/dashboard') || finalUrl.endsWith(':5173/'),
      expenseContent: dashData.hasTotalSpending || dashData.hasMonthly,
      charts: dashData.hasChart || dashData.svgCount > 3,
    };
    
    console.log(`\n========== RESULTS ==========`);
    console.log(`Route check: ${results.route ? 'PASS' : 'FAIL'} (${finalUrl})`);
    console.log(`Content check: ${results.expenseContent ? 'PASS' : 'FAIL'} (总消费/本月 keywords)`);
    console.log(`Charts check: ${results.charts ? 'PASS' : 'FAIL'} (recharts=${dashData.hasChart}, svgs=${dashData.svgCount})`);
    
    const allPass = Object.values(results).every(v => v);
    console.log(`\nOVERALL: ${allPass ? 'PASS' : 'FAIL'}`);
    console.log(`=============================`);
    
    await page.screenshot({ path: 'e2e-07-final.png', fullPage: true });

  } catch (error) {
    console.error('ERROR:', error.message);
    console.error(error.stack);
  }
})();

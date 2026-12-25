const { chromium } = require('playwright');
const fs = require('node:fs');
const role = process.argv[2];
const game = 'https://dibyajitgupta06.github.io/Arcade/pillow-fight.html';
(async () => {
  const browser = await chromium.launch({headless:true, ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}), args:['--no-sandbox']});
  try {
    const page = await browser.newPage();
    await page.goto(game, {waitUntil:'domcontentloaded', timeout:45000});
    if (role === 'host') {
      await page.locator('#create').click();
      await page.locator('#roomBox:not(.gone)').waitFor({state:'visible',timeout:60000});
      fs.writeFileSync('remote-room.txt', (await page.locator('#roomCode').innerText()).trim());
    } else if (role === 'guest') {
      await page.locator('#joinCode').fill(fs.readFileSync(process.argv[3], 'utf8').trim());
      await page.locator('#join').click();
    } else throw Error('Unknown role');
    await page.locator('#lobby').waitFor({state:'hidden',timeout:role==='host'?240000:80000});
    await page.waitForTimeout(1500);
    const result = {role, lobbyHidden:await page.locator('#lobby').isHidden(), title:await page.title()};
    if (!result.lobbyHidden) throw Error('Lobby still visible');
    fs.writeFileSync(`remote-${role}-result.json`,JSON.stringify(result));
    console.log(JSON.stringify(result));
    if (role === 'host') await page.waitForTimeout(5000);
  } finally { await browser.close(); }
})().catch(error => {console.error(error.message);process.exitCode=1;});

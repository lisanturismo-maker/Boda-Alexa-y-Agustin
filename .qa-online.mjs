export default async function run(page, ui) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("https://lisanturismo-maker.github.io/Boda-Alexa-y-Agustin/#p2");
  await page.waitForSelector(".slide--fotos.active");
  await page.waitForTimeout(1500);
  for (let i = 0; i < 8; i++) {
    const s = await page.evaluate(() => document.querySelector(".frame--center img").getAttribute("src"));
    if (s.indexOf("foto-6") !== -1) break;
    await page.waitForTimeout(5500);
  }
  const r = await page.evaluate(() => {
    const im = document.querySelector(".frame--center img");
    return { src: im.getAttribute("src"), ok: im.complete && im.naturalWidth > 0, caption: document.getElementById("carrusel-caption").textContent };
  });
  await page.screenshot({ path: ".qa-v6.png" });
  return r;
}

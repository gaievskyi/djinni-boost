import puppeteer from "puppeteer"
// @ts-ignore
import locateChrome from "locate-chrome"

const options = {
  userAgent:
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/78.0.3904.108 Safari/537.36",
  email: process.env.EMAIL!,
  password: process.env.PASSWORD!,
}

const selectors = {
  email: "#email",
  password: "#password",
  submit: ".js-send-btn",
  boost: ".btn.btn-primary.js-improve-search-rank",
}

const chromePath: string =
  (await new Promise((resolve) => locateChrome((arg: any) => resolve(arg)))) ||
  ""

const browser = await puppeteer.launch({
  // headless: false,
  executablePath: chromePath,
  ignoreDefaultArgs: ["--disable-extensions"],
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
})

const page = await browser.newPage()
await page.setViewport({ width: 1080, height: 1024 })
await page.setUserAgent(options.userAgent)
await page.goto("https://djinni.co/login?lang=en")
await page.type(selectors.email, options.email)
await page.type(selectors.password, options.password)
await page.click(selectors.submit)
await page.goto("https://djinni.co/my/profile/", {
  waitUntil: "networkidle0",
})
await page.waitForSelector("form")

function timeUntil(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) {
    return `${days} day${days > 1 ? "s" : ""}`
  } else if (hours > 0) {
    return `${hours} hour${hours > 1 ? "s" : ""}`
  } else if (minutes > 0) {
    return `${minutes} minute${minutes > 1 ? "s" : ""}`
  } else {
    return `${seconds} second${seconds !== 1 ? "s" : ""}`
  }
}

async function boost() {
  try {
    await page.$eval("#reactivateProfilePopup", (el) => {
      el.classList.add("show")
    })
    await page.$eval(".prompt-modal-action-btns", (el) => {
      // @ts-expect-error
      el.children[0]?.click()
    })
    await page.reload()
  } catch (e) {}
  const rawText = await page.evaluate(() => {
    const span = Array.from(document.querySelectorAll("span.toggle-help")).find(
      (el) =>
        el
          .getAttribute("data-original-title")
          ?.startsWith("Becomes available on")
    )
    return span?.getAttribute("data-original-title") || ""
  })
  const dateString = rawText.replace("Becomes available on ", "")
  const dateParts = dateString.split("-")
  const year = parseInt(dateParts[0])
  const month = parseInt(dateParts[1]) - 1
  const day = parseInt(dateParts[2])
  const date = new Date(year, month, day)
  console.log("The button will be available on", date)

  const currentTime = new Date()
  const timeUntilNextScript = date.getTime() - currentTime.getTime()

  if (timeUntilNextScript > 0) {
    console.log(`Scheduling next boost in ${timeUntil(timeUntilNextScript)}`)
    setTimeout(() => {
      page.reload()
      boost()
    }, timeUntilNextScript)
  }

  await browser.close()
}

boost()

/** Small pages made for this question. More than one, because some countries block some of them. */
const PAGES = ["https://captive.apple.com/hotspot-detect.html", "https://cp.cloudflare.com/generate_204", "https://www.google.com/generate_204"];

/** Does the phone reach the internet at all? True as soon as one page answers. */
export function internetWorks(timeout = 5000) {
  return new Promise((resolve) => {
    let left = PAGES.length;
    const timer = setTimeout(() => resolve(false), timeout);
    const done = (answer) => { clearTimeout(timer); resolve(answer); };
    PAGES.forEach((page) => fetch(page, { method: "HEAD", cache: "no-store", mode: "no-cors" })
      .then(() => done(true), () => { left -= 1; if (left === 0) done(false); }));
  });
}

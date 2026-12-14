# Kyrgyz Vesti - News of Kyrgyzstan and Central Asia

Kyrgyz Vesti is a responsive news website styled like a TV news channel. It shows the latest headlines about Kyrgyzstan and the other Central Asian countries and links to the original media websites.

The project is built with plain HTML, CSS and JavaScript (no frameworks) and uses the free NewsData.io API to load news. If NewsData is not available (and the reason is not the request limit), it switches to the free GDELT DOC 2.0 API.

## Project Links

**Live Website: <https://aminoka-play.github.io/KyrgyzVesti/>
**GitHub Repository: <https://github.com/aminoka-play/KyrgyzVesti.git>
**Figma Design: <https://www.figma.com/design/TckbObflpfBXou4rDIltJ3/%D0%9A%D1%8B%D1%80%D0%B3%D1%8B%D0%B7-%D0%BD%D0%BE%D0%B2%D0%BE%D1%81%D1%82%D1%8C?node-id=0-1&t=KXc1u8J4N5YYj31I-1>
**Presentation: <https://canva.link/bjc2qdj44v7unm5>

## Features

- **Breaking news ticker:** a running line with the latest headlines.
- **Lead story:** the main news item with a large picture.
- **Country tabs:** Kyrgyzstan, Kazakhstan, Uzbekistan, Tajikistan, Turkmenistan, and **All Central Asia**, which simply combines the news of these five countries into one feed.
- **Categories:** Politics, Economy, Sport, Incidents, Culture.
- **Period filter:** 24 hours or 2 days (the free API gives only about 48 hours of news).
- **Local media only:** a checkbox (off by default). When it is on, only websites registered in the selected country are shown; when it is off, news that mention the country from any Central Asian website are shown.
- **Sources panel:** shows which websites published the most news and filters by one of them.
- **Read later:** save articles in the browser (localStorage).
- **Search:** find news by a word or phrase in the headline.
- **Night mode:** light and dark theme, remembered between visits.
- **Interface languages:** Russian and Kyrgyz (top bar). Headlines stay in Russian, see "Request limits and languages".
- **Image placeholder:** if a picture does not load, the first letter of the source is shown instead.
- **User feedback:** loading text, empty results, a "stale data" note and error messages with a retry button.
- **Responsive design:** computer, tablet and phone.

## Technologies Used

- **HTML5** - page structure.
- **CSS3** - layout, colors and responsive design (Grid, Flexbox, media queries).
- **JavaScript** - requests (fetch, async/await, AbortController with a 20 second timeout), filters and interactive features.
- **NewsData.io API** - main news data (free API key).
- **GDELT DOC 2.0 API** - backup news data (no key).
- **localStorage** - 30-minute cache, saved articles, theme and interface language.
- **Google Fonts** - Oswald, PT Serif and PT Sans.
- **GitHub Pages** - hosting.

## Installation and Launch

### 1. Get a free API key

1. Open https://newsdata.io and click **Sign up** (free plan, no card needed).
2. Confirm your email and open the **API Key** page in the dashboard.
3. Copy the key.

### 2. Put the key into the code

Open `script.js` and paste the key on the first lines:

```javascript
const NEWSDATA_KEY = "your_key_here";
```

Without a key the site can only use the backup GDELT API, which is slower and sometimes unavailable from a browser.

### 3. Run the website

```bash
git clone https://github.com/<your-login>/KyrgyzVesti.git
cd KyrgyzVesti
```

Open `index.html` in your browser, or use Live Server in VS Code, or run:

```bash
python -m http.server 8000
```

Then open http://localhost:8000

If no news appear, press F12, open the Console tab and read the red message. The same reason is also shown on the page under the news list.

## API Integration

**Main API: NewsData.io**

- API URL: https://newsdata.io/api/1/latest
- API key: required (free plan: 30 requests per 15 minutes, 200 per day, 10 news per request, news of the last ~48 hours).
- Method: HTTP GET, data format: JSON.

```javascript
const params = new URLSearchParams({
  apikey: NEWSDATA_KEY,
  language: "ru",                          // Russian news only
  q: "Кыргызстан OR Kyrgyzstan OR Бишкек OR Bishkek",   // keywords of the selected country
  country: "kg,kz,uz,tj,tm",               // only Central Asian media
});
const response = await fetch("https://newsdata.io/api/1/latest?" + params);
const json = await response.json();
// json.results -> list of news with title, link, image_url, source_name, pubDate, country
```

### How the news are divided

| Filter on the site | How it works | Request to the API? |
|---|---|---|
| Country tab | Keywords of the country in `q` (for example Kyrgyzstan, Bishkek) | Yes (once, then cached) |
| **All Central Asia** | Loads the five countries one by one (1 page each) and merges them into one feed. It has no query of its own | Yes (5 requests, then cached) |
| Local media only | `country=` is set to the selected country, so only its media are returned | Yes |
| Media from other countries | Every article has a `country` field (the country of the website). Articles from outside Central Asia (for example Russia or Ukraine) are dropped in the browser | No |
| Category | The `category` field of NewsData (GDELT: words in the headline) | No |
| Period | The publication date | No |
| Search | Text in the headline | No |
| Source | The website name | No |

A country tab works by topic (the country is mentioned), the "Local media only" checkbox works by source (the website belongs to the country). Because of this, a Kazakh website can appear on the Kyrgyzstan tab if it writes about Kyrgyzstan.

**Backup API: GDELT DOC 2.0**

- API URL: https://api.gdeltproject.org/api/v2/doc/doc
- API key: not required. Limit: one request every 5 seconds (the code waits between requests).
- It is used only when NewsData returns nothing for a reason other than the request limit.

## Request limits and languages

- The free NewsData.io key allows **30 requests per 15 minutes**. One country costs up to 3 requests (3 pages x 10 news); "All Central Asia" costs 5 requests.
- The site calls the API **only when you change the country or the "Local media only" checkbox**. Category, period, search and source filter the already loaded news in the browser.
- Loaded news are cached in `localStorage` for **30 minutes**, separately for each country. When the limit is reached, the site shows the old cached news with a note instead of an error.
- Interface languages: Russian and Kyrgyz. Translating headlines into Kyrgyz needs a paid translation API, so headlines stay in Russian and the site says so when Kyrgyz is selected.
- The free plan has only about 48 hours of news, so some countries (especially Turkmenistan and Tajikistan) may have few Russian-language articles.

## Project Structure

```text
KyrgyzVesti/
├── .github/workflows/static.yml   # GitHub Pages deployment
├── index.html                     # Website structure
├── style.css                      # Styles and responsive design
├── script.js                      # JavaScript functionality
├── logokg.png                     # Logo
└── README.md                      # Project documentation
```

## Design

The site is styled like a TV news channel: white background, red `#D6212A` and yellow `#FFC800` accents (the colors of the Kyrgyz flag), text `#16120F`, cards `#F0F0F0`, night mode background `#121212`. Fonts: Oswald (headings), PT Serif (article titles), PT Sans (text). There are two Figma layouts: desktop and mobile.

## Deployment

1. Push the project to GitHub (branch `main`).
2. Open Settings > Pages.
3. Select "GitHub Actions" as the source. The workflow in `.github/workflows` publishes the site.

## Author

**Amina Anarbaeva**, group SCA-25B, College of Ala-Too International University

## Credits

- **NewsData.io** and **GDELT Project** - news data.
- **Google Fonts** - Oswald, PT Serif, PT Sans.
- The page layout is inspired by news websites: a ticker, a lead story and a "latest news" list.

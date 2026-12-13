# Kyrgyz Vesti - News of Kyrgyzstan and Central Asia

Kyrgyz Vesti is a responsive news website styled like a TV news channel. It shows the latest headlines about Kyrgyzstan and the other Central Asian countries and links to the original media websites.

The project is built with HTML, CSS and JavaScript and uses the free NewsData.io API to load news. If NewsData is not available, it automatically switches to the free GDELT DOC 2.0 API.

## Project Links

- **Live Website:** https://<your-login>.github.io/KyrgyzVesti/
- **GitHub Repository:** <https://github.com/aminoka-play/KyrgyzVesti.git>
- **Figma Design:** <https://www.figma.com/design/TckbObflpfBXou4rDIltJ3/%D0%9A%D1%8B%D1%80%D0%B3%D1%8B%D0%B7-%D0%BD%D0%BE%D0%B2%D0%BE%D1%81%D1%82%D1%8C?node-id=0-1&t=KXc1u8J4N5YYj31I-1>
- **Presentation:** <https://canva.link/bjc2qdj44v7unm5>

## Features

- **Breaking news ticker:** a running line with the latest headlines.
- **Lead story:** the main news item with a large picture.
- **Country tabs:** Kyrgyzstan, Kazakhstan, Uzbekistan, Tajikistan, Turkmenistan or all of Central Asia.
- **Categories:** Politics, Economy, Sport, Incidents, Culture.
- **Period filter:** 24 hours, 3 days or a week.
- **Language:** Russian or English news.
- **Local media only:** a checkbox (on by default). When it is on, only websites from the selected country are shown; when it is off, news about the country from any website is shown.
- **Sources panel:** shows which websites published the most news and filters by one of them.
- **Read later:** save articles in the browser (LocalStorage).
- **Search:** find news by a word or phrase.
- **Night mode:** light and dark theme.
- **Responsive design:** computer, tablet and phone.
- **User feedback:** loading text, empty results and error messages with a retry button.

## Technologies Used

- **HTML5** - page structure.
- **CSS3** - layout, colors and responsive design.
- **JavaScript** - requests, filters and interactive features.
- **NewsData.io API** - main news data (free API key).
- **GDELT DOC 2.0 API** - backup news data (no key).
- **Fetch API** - loading data.
- **LocalStorage / SessionStorage** - saved articles, theme and a 5-minute cache.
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

Without a key the site still works through the backup GDELT API, but GDELT is slower and sometimes unavailable.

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
- API key: required (free plan: 200 requests per day, 10 news per request).
- Method: HTTP GET, data format: JSON.

```javascript
const params = new URLSearchParams({ apikey: NEWSDATA_KEY, language: "ru", country: "kg" });
const response = await fetch("https://newsdata.io/api/1/latest?" + params);
const json = await response.json();
// json.results -> list of news with title, link, image_url, source_name, pubDate
```

| Filter on the site | NewsData parameter |
|---|---|
| Country tab | `country=kg` (or `kz`, `uz`, `tj`, `tm`) |
| Category | `category=politics`, `business`, `sports`, `crime`, `entertainment` |
| Language | `language=ru` or `en` |
| Search | `q=word` |

The free plan shows news of the last 48 hours, with a delay of about 12 hours.

**Backup API: GDELT DOC 2.0**

- API URL: https://api.gdeltproject.org/api/v2/doc/doc
- API key: not required. Limit: one request every 5 seconds (the code waits between requests).
- Answers are cached for 5 minutes to save requests.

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


## Request limits and languages

- The free NewsData.io key allows **30 requests per 15 minutes**. Each country load costs up to 3 requests (3 pages x 10 news).
- The site calls the API **only when you change the country or the "Local media only" checkbox**. Category, period and search filter the already loaded news in the browser. Loaded news are cached in `localStorage` for 30 minutes.
- News are requested in Russian and by country keywords, so the feed is about the chosen country.
- Interface languages: Russian and Kyrgyz (top bar). Translating headlines into Kyrgyz needs a paid translation API, so headlines stay in Russian and the site says so when Kyrgyz is selected.

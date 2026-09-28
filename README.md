# Pamasahe • Diesel N Steel Fare Companion

A fast, offline-capable PWA fare companion with a light Philippine transit-information design and a restrained “Modern Kalsada” identity. Pamasahe is the product identity; Wolf and the GREY community are credited as its creators.

---

## Features

- **👀 All Fares Cheat Sheet**: Shows many boarding-to-drop-off fares simultaneously for zero-click conductor reference.
- **📍 From a Stop**: Select the current boarding stop and immediately see every valid downstream fare.
- **⚡ Quick Lookup**: Shared boarding/drop-off selection with instant regular, discounted, and 1–5 passenger totals.
- **🔍 Fast Stop Picker**: Searchable route-order list on desktop and a compact bottom sheet on mobile.
- **⇅ Direction-Aware Stops**: Only destinations ahead in the selected route direction are offered.
- **📊 Interactive Fare Matrix**: Selecting a valid cell updates the shared stops and exposes a contextual quick-fare result.
- **🚌 Flexible Trip Logbook**: My Trips supports both full-route driving runs and direction-valid custom stops.
- **📱 Mobile-First Companion Panel**: Designed for 360px–430px widths and split-screen gameplay use.
- **📴 100% Offline PWA**: Installable to home screen with offline caching via Service Worker.

---

## Authoritative Routes Encoded (Current as of Sept 28)

1. **Bulakan → Malolos**
2. **Malolos → Bulakan**
3. **Bulakan → Balagtas**
4. **Balagtas → Bulakan**
5. **Bulakan → Guiguinto**
6. **Guiguinto → Bulakan**

---

## Styling architecture

- Tailwind CSS 4.3.3 with CSS-first theme tokens in `src/input.css`
- Generated production stylesheet in `css/styles.css`
- Centralized product, status, discount, and route colors
- Mobile companion mode below 640px, tablet layout from 640px, and wide desktop layout up to 1800px
- Small custom CSS primitives remain for the transit line, sticky fare matrix, print rules, and status animations

Install and build after changing styles:

```bash
npm install
npm run build
```

For continuous CSS compilation while editing:

```bash
npm run dev:css
```

## How to Run Locally

The built app remains framework-free and can be served by any static server. Node is only needed when rebuilding Tailwind CSS or running validation.

### Option 1: Python HTTP Server (Built-in)
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

### Option 2: Node.js (npx serve)
```bash
npx serve .
```

### Option 3: Direct File Opening
Double-click `index.html` to open it in Chrome, Edge, Safari, or Firefox.

---

## How to Deploy to Netlify

### Option 1: Netlify Drag & Drop (Fastest, No Terminal Required)
1. Go to [https://app.netlify.com/drop](https://app.netlify.com/drop)
2. Drag and drop the `pamasahe` folder onto the page.
3. Your site is live instantly with an SSL certificate and PWA support!

### Option 2: Netlify CLI
```bash
npm install -g netlify-cli
netlify deploy --prod --dir=.
```

### Option 3: Git Repository
Push this folder to a GitHub repository, connect the repository in Netlify, and set:
- **Build command**: `npm run build`
- **Publish directory**: `.`

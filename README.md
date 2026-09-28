# Pamasahe • Diesel N Steel Fare Companion

A fast, offline-capable PWA fare companion with a light Philippine transit-information design. Pamasahe is the product identity; Wolf and the GREY community are credited as its creators.

---

## Features

- **⚡ Fast, 1–3 Tap Calculations**: Instant updates with no "Calculate" button required.
- **📱 Mobile-First Companion Panel**: Designed for 360px–430px widths and landscape split-screen companion mode (e.g. playing Roblox while checking fares).
- **🔢 1–5 Passenger Keypad**: Large, comfortable touch buttons (`[ 1 ] [ 2 ] [ 3 ] [ 4 ] [ 5 ]`) for immediate multiplication.
- **🏷️ Dual Fare System**: One-tap toggle between **Regular** and **Student / Senior / PWD** (20% discount).
- **⇅ Intelligent Direction & Stop Swap**: Seamlessly toggle between paired directions (`Bulakan → Malolos` ⇄ `Malolos → Bulakan`).
- **🔍 Fast Location Bottom Sheet**: Thumb-friendly bottom drawer with instant search filtering for origins and destinations.
- **⚡ Quick Fare Mode**: Enter a known base fare (`₱12` to `₱26`) for instantaneous passenger multiplication.
- **📊 Interactive Fare Matrix**: Full recreated HTML/CSS tables with sticky headers and distinct Regular vs Discounted colors.
- **⭐ Favorites & 🕒 Recent Calculations**: Save top routes to Quick Pins and restore recent calculations with a single tap.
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

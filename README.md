<div align="center">

# ✨ ScreenCraft

### Transform raw screenshots into stunning promotional visuals — in seconds.

<br />

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-12-E91E63?style=flat-square&logo=framer&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

<br />

**ScreenCraft** is a free, open-source SaaS-style web app that helps you turn plain screenshots into beautiful, share-ready promotional images. No design skills needed.

<br />

</div>

---

## 🚀 Features

### 📸 Image Upload
- **Drag & drop** or click to upload PNG, JPG, WEBP
- **Ctrl+V** to paste directly from clipboard — take a screenshot and paste it instantly

### 🪟 Window Frames
- **macOS** title bar with red/yellow/green traffic lights
- **Windows** title bar with minimize/maximize/close buttons
- **Browser** frame with a realistic URL bar (customizable URL)
- **None** — no frame at all
- Adjustable **border radius** and **drop shadow**
- **3D perspective** with adjustable angle
- **Inset shadow** for a subtle depth effect
- **Image scale** control (50%–100%)
- **Alignment** options (top / center / bottom)

### 🎨 Background (Canvas)
- **Solid colors** — 12 presets + custom color picker
- **Gradients** — 12 modern presets + custom from/to colors + angle control
- **Padding** — adjust spacing between the frame and canvas edge (16–128px)

### 🔲 Background Patterns
- 6 pattern styles: **Dots**, **Grid**, **Lines**, **Cross**, **Diagonal**, or None
- Adjustable **opacity** & **size**

### 📐 Social Media Size Presets
One-click canvas sizing for popular platforms:

| Platform | Size |
|---|---|
| Twitter / X | 1600 × 900 |
| LinkedIn | 1200 × 627 |
| Instagram | 1080 × 1080 |
| Product Hunt | 1270 × 760 |
| OG Image | 1200 × 630 |
| Dribbble | 1600 × 1200 |
| YouTube | 1280 × 720 |

### ✏️ Text Overlay
- Add a **title** and **subtitle** above or below the screenshot
- Choose from **10 Google Fonts** (Inter, Poppins, Montserrat, Playfair Display…)
- Adjustable **font size** and **color**

### 💧 Watermark
- Add custom text watermark (e.g., your brand name or URL)
- **5 positions**: top-left, top-right, center, bottom-left, bottom-right
- Adjustable **opacity**, **font size**, and **color**

### 📤 Export
- **Download** as high-quality **PNG** or **JPEG**
- **Copy to clipboard** — paste directly into Slack, Notion, Twitter, etc.
- Export scale: **1x**, **2x**, or **3x** for retina-quality output

### 🎯 UX
- Elegant **dark mode** interface
- Real-time preview as you adjust settings
- Animated sidebar with collapsible sections (Framer Motion)
- Keyboard shortcut: **Ctrl+V** to paste screenshot

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| **React 19** | UI framework |
| **TypeScript** | Type safety |
| **Vite 7** | Build tool & dev server |
| **Tailwind CSS 4** | Utility-first styling |
| **Framer Motion** | Animations |
| **Zustand** | Lightweight state management |
| **html-to-image** | Export to PNG/JPEG |
| **Lucide React** | Icon library |
| **Google Fonts** | Typography |

---

## 📦 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9

### Installation

```bash
# Clone the repository
git clone https://github.com/Alexandreschoukroun/ImageConverter.git
cd ImageConverter

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be running at **http://localhost:5173**

### Build for Production

```bash
npm run build
```

Output will be in the `dist/` folder, ready to deploy anywhere (Vercel, Netlify, Cloudflare Pages, etc.).

---

## 📁 Project Structure

```
src/
├── components/
│   ├── ImageUpload.tsx      # Drag & drop + clipboard paste
│   ├── WindowFrame.tsx      # macOS / Windows / Browser frames
│   ├── Preview.tsx          # Live canvas preview
│   ├── Sidebar.tsx          # All controls & export actions
│   ├── PatternOverlay.tsx   # SVG background patterns
│   └── WatermarkOverlay.tsx # Text watermark layer
├── store.ts                 # Zustand global state
├── types.ts                 # TypeScript types & presets
├── App.tsx                  # Main layout
├── main.tsx                 # Entry point
└── index.css                # Tailwind CSS config & theme
```

---

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with ❤️ by [Alexandre Schoukroun](https://github.com/Alexandreschoukroun)

</div>

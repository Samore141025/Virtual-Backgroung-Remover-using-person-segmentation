# Virtual Background Studio Pro

Virtual Background Studio Pro is a high-performance, browser-based real-time video processing application. It utilizes MediaPipe's neural networks to provide professional-grade background removal, blurring, and AR feature overlays directly in your browser.

## ✨ Features

- **Real-time AI Segmentation**: High-precision background removal.
- **HQ Background Blur**: Smooth Gaussian blurring for a professional depth-of-field effect.
- **Custom Environments**: Upload your own backgrounds or choose from professional presets.
- **Neural Overlays**: Single-click toggles for Face Mesh, Hand Tracking, and Pose Estimation.
- **Session Control**: Take high-quality (HQ) snapshots or record your stream in `.webm` format.
- **Responsive Design**: Centralized, professional UI with Glassmorphism aesthetics.
- **Zero Latency**: Process runs locally in the browser using WASM-accelerated MediaPipe solutions.

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Edge, or Firefox).
- A working webcam.
- Python 3.x (to run the local development server).

### Installation & Launch

1. **Clone the repository**:
   ```bash
   git clone https://github.com/samore141025/virtual-background-studio.git
   cd virtual-background-studio
   ```

2. **Run the local server**:
   ```bash
   python server.py
   ```
   *The application will automatically open in your default browser at `http://localhost:8000`.*

3. **Allow Camera Access**: When prompted, grant the browser permission to access your webcam.

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3 (Modern Utility-first architecture), Vanilla JavaScript.
- **AI/ML**: [MediaPipe](https://google.github.io/mediapipe/) (Selfie Segmentation, Face Mesh, Hands, Pose).
- **Processing**: HTML5 Canvas API with globalCompositeOperation masking.
- **Backend**: Minimal Python Static Server for development.

## 📦 Deployment

Since this is a client-side application, you can deploy it to any static hosting provider:
- GitHub Pages
- Vercel
- Netlify

Simply upload the `index.html`, `styles.css`, `app.js`, and the `assets/` directory.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

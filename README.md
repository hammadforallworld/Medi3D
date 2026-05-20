# Medi3D: The Bio-Digital Explorer

An interactive, premium 3D WebGL anatomy explorer designed for the medical field. Switch between animated models of a Beating Heart, a Genomic DNA Double Helix, and a Synaptic Neural Brain Network. Features reactive glassmorphic UI dashboards, real-time medical oscilloscopes, and procedural sound synthesis.

---

## How to Run the Project Locally

To run the application on your computer:

1. **Install Node.js:** Make sure you have [Node.js](https://nodejs.org/) installed (version 18 or above recommended).
2. **Open Terminal:** Navigate to the project root directory (`c:\Users\USER\Desktop\DEMO`).
3. **Install Dependencies:** Run the following command to download all required packages (Three.js and Vite):
   ```bash
   npm install
   ```
4. **Start Development Server:** Run the dev server script:
   ```bash
   npm run dev
   ```
5. **Open Browser:** Open the URL provided in the terminal (usually `http://localhost:5173/`).

---

## How to Deploy the Project to GitHub Pages

There are two primary methods to deploy this Vite application to GitHub Pages.

### Method A: Automated Deployment via GitHub Actions (Recommended)

This method builds and deploys your site automatically every time you push code updates to GitHub.

1. **Initialize Git & Push Code:**
   Create a repository on GitHub (e.g., `medi3d-explorer`), and run the following in your local project folder terminal:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO_NAME.git
   git push -u origin main
   ```
2. **Enable GitHub Actions Deployment:**
   - Go to your repository page on GitHub.
   - Click on the **Settings** tab.
   - Select **Pages** from the left sidebar.
   - Under **Build and deployment** -> **Source**, change the dropdown option from "Deploy from a branch" to **GitHub Actions**.
3. **Verify Deployment:**
   - Go to the **Actions** tab on GitHub to monitor the deploy progress.
   - Once completed, your page will be live at `https://YOUR_GITHUB_USERNAME.github.io/YOUR_REPO_NAME/`.

---

### Method B: Manual Deployment via `gh-pages` Branch

If you prefer to compile and deploy the site using terminal commands:

1. **Install gh-pages Package:**
   Run the following command in your terminal to install the deployment utility:
   ```bash
   npm install -D gh-pages
   ```
2. **Deploy to GitHub:**
   Run the deploy script:
   ```bash
   npm run deploy
   ```
   This command will automatically run `npm run build` to generate the output files in the `dist` folder, create a new branch named `gh-pages` on your repository, and upload the build outputs.
3. **Verify Settings on GitHub:**
   - Go to your repository page on GitHub.
   - Click on the **Settings** tab -> **Pages** sub-tab.
   - Under **Build and deployment**, ensure the **Source** is set to "Deploy from a branch", the branch is set to `gh-pages`, and the folder is `/ (root)`.

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"

// Dark mode is disabled: always render in light mode, ignoring OS preference
// and any theme saved by earlier versions of the app.
document.documentElement.classList.remove("dark")
document.documentElement.classList.add("light")
try {
  localStorage.removeItem("theme")
  localStorage.removeItem("admin_theme")
} catch {
  // ignore quota/security errors
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)

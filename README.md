<p align="center">
  <img src="./docs/hero-banner.png" alt="Darwinian Calculator — Adaptive Genetic UI" width="800" />
</p>

<h1 align="center">🧬 Calculadora Darwiniana</h1>

<p align="center">
  <strong>Una calculadora que evoluciona para adaptarse a ti.</strong><br/>
  Interfaz impulsada por algoritmos genéticos con glassmorfismo avanzado y micro-animaciones orgánicas.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5" />
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

<p align="center">
  <a href="#-demo-en-vivo">Demo en vivo</a> •
  <a href="#-concepto">Concepto</a> •
  <a href="#%EF%B8%8F-arquitectura">Arquitectura</a> •
  <a href="#-cómo-funciona">Cómo funciona</a> •
  <a href="#-despliegue">Despliegue</a> •
  <a href="#-desarrollo-local">Desarrollo local</a>
</p>

---

## 🌐 Demo en Vivo

> **[▶ darwinian-calc.vercel.app](https://darwinian-calc.vercel.app)** _(actualiza la URL tras desplegar)_

---

## 💡 Concepto

¿Qué pasaría si una calculadora pudiera **aprender de ti**?

La Calculadora Darwiniana aplica **algoritmos genéticos** a la interfaz de usuario. Cada botón es un "cromosoma" con genes que definen su tamaño, posición y apariencia. A medida que usas la calculadora, el sistema:

1. **Mide** la frecuencia de uso y velocidad de reacción de cada botón
2. **Evalúa** el _fitness_ de cada cromosoma con una función de aptitud
3. **Muta** el layout cada 5 interacciones — los botones más usados crecen y migran al centro
4. **Persiste** el "ADN" de la interfaz en `localStorage` para que la evolución continúe entre sesiones

El resultado es una interfaz que **literalmente se adapta a tu forma de usar la calculadora**.

---

## 🎯 Características

| Feature                       | Detalle                                                                   |
| ----------------------------- | ------------------------------------------------------------------------- |
| 🧬 **Algoritmo Genético**     | Función de aptitud: `f = (clicks × 0.7) + (1/tiempo_reacción × 0.3)`      |
| 🔬 **Panel DNA**              | Visualización en tiempo real de cromosomas, fitness bars y gene tags      |
| 📈 **Sparkline de Linaje**    | Gráfico Canvas del fitness máx/promedio a lo largo de generaciones        |
| 👑 **Banner Campeón**         | Destaca el botón con mayor fitness en cada generación                     |
| 🪟 **Glassmorfismo Avanzado** | Multi-capa: blur dinámico, border gradients, noise texture SVG            |
| ✨ **Micro-animaciones**      | Glow ring cónico, evolution flash, mutation shake, proximity illumination |
| 💾 **Persistencia**           | ADN + historial de linaje guardados en `localStorage`                     |
| 📱 **Responsive**             | `clamp()` typography, `transform: scale()` para layout evolutivo en móvil |
| ♿ **Accesible**              | `prefers-reduced-motion` respetado, `aria-label` en todos los botones     |
| ⚡ **Performance**            | rAF-throttled proximity, touch detection, reduced particles en móvil      |

---

## 🏗️ Arquitectura

```
TheDarwinianCalc/
├── index.html                    # Entry point — semantic HTML5
│
├── css/
│   ├── abstracts/
│   │   └── _variables.css        # Design tokens (rem/clamp), touch overrides
│   ├── animations/
│   │   └── _evolution.css        # @keyframes, fitness indicators, a11y guards
│   └── styles.css                # Components, layout, surfaces (@imports partials)
│
├── js/
│   ├── config.js                 # Constants: fitness weights, evolution interval
│   ├── calculator.js             # Pure math logic (add, subtract, evaluate)
│   ├── engine.js                 # Genetic algorithm: fitness, mutation, collision
│   ├── storage.js                # localStorage: DNA state + lineage history
│   ├── ui.js                     # DOM rendering, animations, proximity, particles
│   └── main.js                   # App orchestrator: events → engine → UI → storage
│
├── docs/
│   └── hero-banner.png           # README hero image
│
└── vercel.json                   # Vercel static deployment config
```

### Flujo de datos

```mermaid
flowchart LR
    User([👤 Usuario]) -->|click/keyboard| Main
    Main -->|update genes| Engine
    Engine -->|mutated chromosomes| UI
    UI -->|render DOM| Browser([🌐 Browser])
    Main -->|save state| Storage
    Storage -->|localStorage| Disk[(💾 Disk)]
    Main -->|load state| Storage
    Engine -->|snapshot| Storage
    UI -->|lineage sparkline| DNAPanel[📊 DNA Panel]
```

---

## 🧪 Cómo Funciona

### Función de Aptitud (Fitness)

```javascript
fitness = (clicks × 0.7) + (1 / avg_reaction_ms × 1000 × 0.3)
```

- **70%** basado en frecuencia de uso (clicks)
- **30%** basado en velocidad de reacción (tiempo entre hover y click)

### Ciclo Evolutivo

Cada **5 interacciones**, el engine ejecuta:

1. **Recálculo de fitness** para todos los cromosomas
2. **Mutación visual** — `scale`, `fontSize`, `padding` proporcionales al fitness
3. **Atracción gravitacional** — botones de alto fitness migran al centro
4. **Malla elástica** — springs que evitan layouts caóticos
5. **Resolución de colisiones** — separación iterativa de solapamientos
6. **Clamping** — posiciones dentro de los límites del contenedor

### Persistencia del ADN

```javascript
// Se guarda en localStorage bajo dos claves:
"darwinian_calc_dna_v2"; // Estado actual (cromosomas, generación)
"darwinian_calc_history_v1"; // Historial de linaje (últimas 30 generaciones)
```

---

## 🚀 Despliegue

### Vercel (Recomendado)

El proyecto ya incluye un `vercel.json` optimizado. Solo necesitas:

```bash
# Opción 1: CLI
npm i -g vercel
vercel --prod

# Opción 2: Git Integration
# 1. Push a GitHub/GitLab
# 2. Importa el repo en vercel.com/new
# 3. Framework Preset: "Other"
# 4. Build Command: (dejar vacío — es estático)
# 5. Output Directory: ./
# 6. Deploy ✅
```

#### ¿Qué hace `vercel.json`?

| Configuración                     | Propósito                                    |
| --------------------------------- | -------------------------------------------- |
| `@vercel/static`                  | Sirve archivos estáticos sin build           |
| `Cache-Control: immutable`        | Cache agresivo de 1 año para assets (JS/CSS) |
| `X-Content-Type-Options: nosniff` | Seguridad: previene MIME sniffing            |
| `X-Frame-Options: DENY`           | Seguridad: previene embedding en iframes     |
| `Content-Type` headers            | Asegura MIME types correctos para ES modules |

### Otras plataformas

| Plataforma           | Comando                                                        |
| -------------------- | -------------------------------------------------------------- |
| **Netlify**          | Drag & drop la carpeta raíz, o `netlify deploy --prod --dir .` |
| **GitHub Pages**     | Settings → Pages → Source: `main` / `root`                     |
| **Cloudflare Pages** | Build command: _(vacío)_, Output: `/`                          |

---

## 💻 Desarrollo Local

```bash
# Clonar
git clone https://github.com/PrograMario12/TheDarwinianCalc.git
cd TheDarwinianCalc

# Servir con cualquier servidor estático
npx -y http-server . -p 8090 --cors -c-1

# Abrir en el navegador
open http://localhost:8090
```

> **Nota:** Se requiere un servidor HTTP debido a los ES6 modules (`type="module"`). No funcionará abriendo `index.html` directamente como `file://`.

---

## 📐 Performance

### Desktop

| Métrica                       | Valor            |
| ----------------------------- | ---------------- |
| Backdrop-filter layers        | 5 × `blur(20px)` |
| Animaciones infinitas activas | 4                |
| Partículas por evolución      | 35               |
| Proximity illumination        | rAF-throttled    |

### Mobile (touch)

| Métrica                       | Valor                      |
| ----------------------------- | -------------------------- |
| Backdrop-filter layers        | 5 × `blur(8px)`            |
| Animaciones infinitas activas | **0** (todas desactivadas) |
| Partículas por evolución      | **12**                     |
| Proximity illumination        | **Desactivada**            |
| Noise texture                 | **Oculta**                 |

---

## 🛠 Stack Tecnológico

- **HTML5** — Semántico, accesible, SEO-ready
- **CSS3** — Custom properties, `clamp()`, `@media (hover: none)`, glassmorphism
- **JavaScript Vanilla** — ES6+ modules, zero dependencies
- **Canvas API** — Partículas evolutivas y sparkline de linaje
- **SVG** — Fitness gradient rings, noise texture overlay
- **localStorage** — Persistencia de ADN e historial

**Sin frameworks. Sin bundlers. Sin dependencias.** Solo el navegador y la evolución natural.

---

## 📄 Licencia

MIT © [PrograMario12](https://github.com/PrograMario12)

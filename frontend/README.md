# React + Vite

## WasteRoute local development

WasteRoute is a responsive web app for phone, tablet, and desktop browsers.
The web app manifest enables installation from browsers that support it; iOS
users can use Safari's **Add to Home Screen** option. Live collection updates
and other server-backed features require an internet connection.

The household segregation quest includes the original category quiz and
Bin Catcher, a timed falling-waste game with four bins. Bin Catcher answers
are recorded with the regular game session and reward flow.

The display settings font-size control adjusts text sizing and is saved in
browser storage on the current device. It does not change the layout zoom.

The API defaults to port `8000` on the same host as the frontend. Set
`VITE_API_BASE_URL` when the Laravel API is hosted elsewhere, for example:

```env
VITE_API_BASE_URL=https://api.example.org/api/v1
```

Collector GPS sharing uses the browser's location permission and requires
HTTPS outside `localhost`. A collector starts sharing from an assigned route;
households in that barangay and MENRO see recent updates on the map. Sharing
stops when the collector stops it or completes the collection. OpenStreetMap
tiles are used for maps.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

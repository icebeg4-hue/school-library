// The web app is served by the same origin as its API (local `npm start`,
// Vercel, or any self-hosted deployment), so relative requests are correct.
// Only the packaged Android app (Capacitor) loads its HTML from a local web
// server that has no API, so it needs the deployed backend.
(function () {
  const protocol = window.location.protocol;
  const nativeShell = protocol === "capacitor:" || protocol === "file:" ||
    Boolean(window.Capacitor?.isNativePlatform?.());
  window.SCHOOL_LIBRARY_API_BASE_URL = nativeShell ? "https://school-library-eta.vercel.app" : "";
})();

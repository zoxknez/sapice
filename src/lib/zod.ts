import {z} from "zod";

// The site's CSP forbids eval. Without `jitless`, Zod probes `new Function("")` on first parse; the
// throw is caught, but the browser still reports a `securitypolicyviolation` on every page load.
z.config({jitless: true});

export {z};

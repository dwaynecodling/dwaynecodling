import {Middleware} from "./internal_scripts/Middlewares";
import {PostRepository} from "./repository/PostRepository";
const home = require("./controllers/mainController");

const express = require("express");
const helmet = require("helmet");
const app = express();

app.set('views', require("path").resolve(__dirname,"views") );
app.set('view engine', 'ejs');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://static.cloudflareinsights.com", "https://www.googletagmanager.com", "https://tagmanager.google.com", "https://www.clarity.ms", "https://scripts.clarity.ms", "https://www.instagram.com", "https://code.jquery.com", "https://www.google.com", "https://www.gstatic.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://www.googletagmanager.com", "https://tagmanager.google.com", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https:"],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
      connectSrc: ["'self'", "https://cloudflareinsights.com", "https://www.googletagmanager.com", "https://www.google-analytics.com", "https://*.google-analytics.com", "https://*.clarity.ms", "https://c.bing.com", "https://www.google.com"],
      frameSrc: ["https://www.instagram.com", "https://www.youtube-nocookie.com", "https://www.google.com"],
    },
  },
  permissionsPolicy: false,
  // Other sites see only dwaynecodling.com, never the full page address
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

app.use(express.json());                                    // to support JSON-encoded bodies
app.use(express.urlencoded({ extended: true }));    // to support URL-encoded bodies
// Express's file-type list predates AVIF; without this, .avif images are sent as "unknown file"
express.static.mime.define({ 'image/avif': ['avif'] });
app.use('/assets', express.static(__dirname + "/assets", { maxAge: '1y' }));    // makes assets folder directly accessible

// Compute CSS versions and load critical CSS for inlining
// Critical CSS is inlined for faster initial render; non-critical loads async
const fs = require("fs");
const path = require("path");

try {
    // Critical CSS version and content
    const criticalPath = path.resolve(__dirname, "assets/css/style.critical.min.css");
    const criticalStat = fs.statSync(criticalPath);
    app.locals.cssVersionCritical = criticalStat.mtimeMs.toString(36);
    app.locals.criticalCss = fs.readFileSync(criticalPath, 'utf8');

    // Non-critical CSS version
    const nonCriticalPath = path.resolve(__dirname, "assets/css/style.non-critical.min.css");
    const nonCriticalStat = fs.statSync(nonCriticalPath);
    app.locals.cssVersionNonCritical = nonCriticalStat.mtimeMs.toString(36);
} catch {
    app.locals.cssVersionCritical = Date.now().toString(36);
    app.locals.cssVersionNonCritical = Date.now().toString(36);
    app.locals.criticalCss = "/* CSS failed to load */";
}


// Newest post for the footer on every page
app.use(async function (req, res, next) {
    try { res.locals.footerLatest = (await PostRepository.getRecentPosts(1))[0] || null; }
    catch { res.locals.footerLatest = null; }
    next();
});

app.use("/", home);

app.use(Middleware.CheckForImageRequest({
    listenIn: ["/assets"],
    autoSave: true
}));

app.use(Middleware.NotFoundHandler);
app.use(Middleware.InternalErrorHandler);

const PORT = process.env.PORT || 3000;
let server = app.listen(PORT, () => {
    console.log("Ready");
});

module.exports = server;